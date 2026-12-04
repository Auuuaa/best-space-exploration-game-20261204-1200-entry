// The expedition's rules and state: scanning worlds and anomalies, mining crystal
// nodes, docking at Haven Station, refuelling, upgrades, asteroid collisions, the
// mission's win and loss, the score and the expedition log. No drawing in here —
// render.js reads this state and paints it.
import {
  DOCK_RANGE, DOCK_SPEED, MINE, MISSION, REPAIR_AMOUNT, REPAIR_COST, SALVAGE_ORE,
  SCOOP_RANGE, SCOOP_RATE, SHIP, UPGRADES,
} from './config.js';
import { createShip } from './ship.js';
import { createSystem } from './system.js';

export const EVENT_SCAN = 1;
export const EVENT_MINE = 2;
export const EVENT_HIT = 4;
export const EVENT_DOCK = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSE = 32;
export const EVENT_PICKUP = 64;
export const EVENT_BUY = 128;
export const EVENT_DENIED = 256;

const LOG_MAX = 5;
const STRANDED_SECONDS = 6;
const PARTICLE_MAX = 220;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const system = createSystem(random);
  const shipApi = createShip();
  const ship = shipApi.ship;
  const particles = [];
  const state = {
    ship, system,
    score: 0, data: 0, ore: 0,
    worldsCharted: 0, anomaliesCharted: 0,
    elapsed: 0, strandedTimer: 0,
    scanTarget: null, scanProgress: 0,
    mineTarget: null, mineProgress: 0,
    docked: false, won: false, lost: false, loseReason: '',
    banner: '', bannerTimer: 0,
    log: [],
    particles,
    waypoint: null, target: null,
    shake: 0,
  };

  function log(text) {
    state.log.push(text);
    if (state.log.length > LOG_MAX) state.log.shift();
  }

  function burst(x, y, count, color, speed) {
    for (let index = 0; index < count; index += 1) {
      if (particles.length >= PARTICLE_MAX) return;
      const angle = random() * Math.PI * 2;
      const power = speed * (0.3 + random() * 0.7);
      particles.push({
        x, y, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power,
        life: 0.5 + random() * 0.5, max: 1, color, size: 1.5 + random() * 2.5,
      });
    }
  }

  function reset() {
    system.step(0);
    // Start parked beside Haven Station, nose pointing away from the star.
    const station = system.station;
    const angle = Math.atan2(station.y, station.x);
    shipApi.reset(station.x + Math.cos(angle) * 90, station.y + Math.sin(angle) * 90);
    ship.angle = angle + Math.PI / 2;
    state.score = 0;
    state.data = 0;
    state.ore = 0;
    state.worldsCharted = 0;
    state.anomaliesCharted = 0;
    state.elapsed = 0;
    state.strandedTimer = 0;
    state.scanTarget = null;
    state.scanProgress = 0;
    state.mineTarget = null;
    state.mineProgress = 0;
    state.docked = false;
    state.won = false;
    state.lost = false;
    state.loseReason = '';
    state.banner = '';
    state.bannerTimer = 0;
    state.log = [];
    state.particles.length = 0;
    state.waypoint = null;
    state.target = null;
    state.shake = 0;
    for (const world of system.worlds) world.charted = false;
    for (const anomaly of system.anomalies) anomaly.charted = false;
    for (const node of system.nodes) node.taken = false;
    for (const item of system.salvage) item.taken = false;
    log('Expedition launched from Haven Station.');
    log('Mission: chart all 7 worlds, then come home.');
  }

  function nearestScannable() {
    let best = null;
    let bestDist = Infinity;
    const range = shipApi.scanRange();
    for (const world of system.worlds) {
      if (world.charted) continue;
      const d = distance(ship.x, ship.y, world.x, world.y) - world.size;
      if (d < range && d < bestDist) { best = { kind: 'world', body: world }; bestDist = d; }
    }
    for (const anomaly of system.anomalies) {
      if (anomaly.charted) continue;
      const d = distance(ship.x, ship.y, anomaly.x, anomaly.y);
      if (d < range && d < bestDist) { best = { kind: 'anomaly', body: anomaly }; bestDist = d; }
    }
    return best;
  }

  function nearestNode() {
    let best = null;
    let bestDist = Infinity;
    for (const node of system.nodes) {
      if (node.taken) continue;
      const d = distance(ship.x, ship.y, node.x, node.y);
      if (d < MINE.range && d < bestDist) { best = node; bestDist = d; }
    }
    return best;
  }

  function completeScan(target) {
    const body = target.body;
    body.charted = true;
    state.data += body.data;
    state.score += body.data * MISSION.dataScore;
    if (target.kind === 'world') {
      state.worldsCharted += 1;
      state.score += MISSION.planetScore;
      log(`Charted ${body.name} — ${body.blurb}`);
      state.banner = `${body.name.toUpperCase()} CHARTED  +${body.data} DATA`;
    } else {
      state.anomaliesCharted += 1;
      state.score += MISSION.anomalyScore;
      log(`Anomaly logged — ${body.blurb}`);
      state.banner = `DISCOVERY: ${body.title.toUpperCase()}  +${body.data} DATA`;
    }
    state.bannerTimer = 3.2;
    burst(body.x, body.y, 26, '#6ee7ff', 120);
  }

  function tryDock() {
    const station = system.station;
    if (distance(ship.x, ship.y, station.x, station.y) < DOCK_RANGE && shipApi.speed() < DOCK_SPEED) {
      state.docked = true;
      ship.vx = 0;
      ship.vy = 0;
      log('Docked at Haven Station.');
      return EVENT_DOCK;
    }
    return 0;
  }

  function buyUpgrade(id) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def || ship.upgrades[id]) return EVENT_DENIED;
    if (state.ore < def.cost) return EVENT_DENIED;
    state.ore -= def.cost;
    ship.upgrades[id] = true;
    if (id === 'tank') ship.fuel = shipApi.maxFuel();
    if (id === 'plating') ship.hull = shipApi.maxHull();
    log(`${def.name} installed at Haven Station.`);
    return EVENT_BUY;
  }

  function repair() {
    if (state.ore < REPAIR_COST || ship.hull >= shipApi.maxHull()) return EVENT_DENIED;
    state.ore -= REPAIR_COST;
    shipApi.repair(REPAIR_AMOUNT);
    log(`Hull patched (+${REPAIR_AMOUNT}).`);
    return EVENT_BUY;
  }

  function refuel() {
    if (ship.fuel >= shipApi.maxFuel()) return EVENT_DENIED;
    shipApi.refuel(shipApi.maxFuel());
    log('Tanks filled at Haven Station.');
    return EVENT_BUY;
  }

  function checkWin() {
    if (state.worldsCharted < MISSION.worlds) return 0;
    if (!state.docked) return 0;
    state.won = true;
    const timeBonus = Math.max(0, Math.round((MISSION.timeBonusSeconds - state.elapsed) * 1));
    const hullBonus = Math.round(ship.hull * 2);
    state.score += timeBonus + hullBonus;
    state.timeBonus = timeBonus;
    state.hullBonus = hullBonus;
    log('Survey complete — the Reach is charted. Mission accomplished.');
    return EVENT_WIN;
  }

  function lose(reason) {
    state.lost = true;
    state.loseReason = reason;
    log(reason);
    return EVENT_LOSE;
  }

  /**
   * One fixed step. `pad` is { turn, thrust, brake, scan } from input or the autopilot.
   * `harmless` runs the backdrop only (title screen): orbits turn, nothing scores.
   * Returns bit flags of what happened, so the caller can play sounds and announce.
   */
  function step(dt, pad, harmless) {
    let events = 0;
    state.elapsed += dt;
    system.step(dt);
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const p = particles[index];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(index, 1);
    }

    if (harmless) {
      shipApi.step(dt, 0, false, false);
      return 0;
    }
    if (state.won || state.lost) return 0;

    if (state.docked) {
      // Parked: the ship sits still; the player buys, repairs and refuels.
      return 0;
    }

    shipApi.step(dt, pad.turn, pad.thrust, pad.brake);
    if (ship.thrusting) {
      const back = ship.angle + Math.PI;
      particles.push({
        x: ship.x + Math.cos(back) * 14, y: ship.y + Math.sin(back) * 14,
        vx: Math.cos(back) * 90 + (random() - 0.5) * 30,
        vy: Math.sin(back) * 90 + (random() - 0.5) * 30,
        life: 0.35, max: 0.35, color: '#ffb347', size: 2.5,
      });
      if (particles.length > PARTICLE_MAX) particles.splice(0, particles.length - PARTICLE_MAX);
    }

    // Scooping hydrogen at the gas giant refills the tanks.
    const mirell = system.worlds[3];
    if (distance(ship.x, ship.y, mirell.x, mirell.y) - mirell.size < SCOOP_RANGE && ship.fuel < shipApi.maxFuel()) {
      shipApi.refuel(SCOOP_RATE * dt);
      if (random() < dt * 8) {
        particles.push({
          x: ship.x + (random() - 0.5) * 20, y: ship.y + (random() - 0.5) * 20,
          vx: 0, vy: 0, life: 0.4, max: 0.4, color: '#f0b070', size: 2,
        });
      }
    }

    // Scanning: hold the key inside range. The target sticks once chosen, and the
    // progress decays slowly if you drift out of range instead of resetting, so a
    // moving world does not make a scan impossible.
    const scannable = nearestScannable();
    if (pad.scan) {
      if (state.scanTarget === null && scannable !== null) state.scanTarget = scannable.body;
      const target = state.scanTarget;
      if (target !== null && !target.charted) {
        const d = distance(ship.x, ship.y, target.x, target.y) - (target.size ?? 0);
        if (d < shipApi.scanRange()) {
          state.scanProgress += dt / shipApi.scanSeconds();
          if (random() < dt * 6) burst(ship.x, ship.y, 1, '#6ee7ff', 40);
          if (state.scanProgress >= 1) {
            const kind = system.worlds.includes(target) ? 'world' : 'anomaly';
            completeScan({ kind, body: target });
            state.scanTarget = null;
            state.scanProgress = 0;
            events |= EVENT_SCAN;
          }
        } else {
          state.scanProgress = Math.max(0, state.scanProgress - dt * 0.3);
        }
      } else if (target !== null && target.charted) {
        state.scanTarget = null;
        state.scanProgress = 0;
      }
    } else {
      state.scanTarget = null;
      state.scanProgress = 0;
    }

    // Mining crystal nodes in the belts: same sticky target, slow decay.
    if (pad.scan) {
      if (state.mineTarget === null) state.mineTarget = nearestNode();
      const node = state.mineTarget;
      if (node !== null && !node.taken) {
        const d = distance(ship.x, ship.y, node.x, node.y);
        if (d < MINE.range) {
          state.mineProgress += dt / MINE.seconds;
          if (state.mineProgress >= 1) {
            node.taken = true;
            state.ore += MINE.ore;
            state.score += MINE.ore * MISSION.oreScore;
            log(`Mined ${MINE.ore} ore from a crystal node.`);
            burst(node.x, node.y, 14, '#ffc857', 90);
            state.mineTarget = null;
            state.mineProgress = 0;
            events |= EVENT_MINE;
          }
        } else {
          state.mineProgress = Math.max(0, state.mineProgress - dt * 0.3);
        }
      } else if (node !== null && node.taken) {
        state.mineTarget = null;
        state.mineProgress = 0;
      }
    } else {
      state.mineTarget = null;
      state.mineProgress = 0;
    }

    // Drifting salvage: fly through it to collect it.
    for (const item of system.salvage) {
      if (item.taken) continue;
      if (distance(ship.x, ship.y, item.x, item.y) < 34) {
        item.taken = true;
        state.ore += SALVAGE_ORE;
        state.score += SALVAGE_ORE * MISSION.oreScore;
        log(`Salvage recovered (+${SALVAGE_ORE} ore).`);
        burst(item.x, item.y, 10, '#ffc857', 70);
        events |= EVENT_PICKUP;
      }
    }

    // Asteroid impacts: hull damage, a knockback and a shake.
    for (const rock of system.rocks) {
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.radius + SHIP.radius) {
        const destroyed = shipApi.damage(9);
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(push) * 130;
        ship.vy += Math.sin(push) * 130;
        state.shake = 0.9;
        burst(ship.x, ship.y, 18, '#ff6b6b', 140);
        events |= EVENT_HIT;
        if (destroyed) {
          events |= lose('Hull breached — the Wayfarer is lost among the rocks.');
        }
        break;
      }
    }

    // Docking: hold E while slow and close to Haven Station.
    if (pad.scan && !state.docked && distance(ship.x, ship.y, system.station.x, system.station.y) < DOCK_RANGE && shipApi.speed() < DOCK_SPEED) {
      events |= tryDock();
      if (state.docked) {
        const winEvent = checkWin();
        events |= winEvent;
      }
    }

    // Stranded: out of fuel, drifting, nowhere to go.
    if (ship.fuel <= 0 && !state.docked) {
      state.strandedTimer += dt;
      if (state.strandedTimer > STRANDED_SECONDS) {
        events |= lose('Out of fuel, adrift in the dark — the expedition ends here.');
      }
    } else {
      state.strandedTimer = 0;
    }

    return events;
  }

  reset();
  return {
    state, system, shipApi, reset, step,
    buyUpgrade, repair, refuel, checkWin, log,
    undock() {
      if (!state.docked) return;
      state.docked = false;
      const station = system.station;
      const angle = Math.atan2(station.y, station.x);
      ship.x = station.x + Math.cos(angle) * (DOCK_RANGE + 30);
      ship.y = station.y + Math.sin(angle) * (DOCK_RANGE + 30);
      ship.vx = Math.cos(angle) * 40;
      ship.vy = Math.sin(angle) * 40;
      log('Undocked — the Reach is waiting.');
    },
  };
}
