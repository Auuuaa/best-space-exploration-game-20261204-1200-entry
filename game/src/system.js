// Game state machine: title, play, paused, victory and lost screens,
// plus scanning, mining, docking, the discovery log and the score.
// The renderer reads this state; the loop in main.js drives it.

import { GAME, SHIP, SCORE } from './config.js';
import { buildWorld, mappedCount, nearestPlanet } from './world.js';
import { createShip, updateShip, collideAsteroids, collidePlanets } from './ship.js';
import { createEffects, addScanRing, addBeam, addSparks, updateEffects } from './shots.js';
import { formatClock } from './random.js';

const BEST_KEY = 'starward-best-score';

export function createGame(seed) {
  const world = buildWorld(seed);
  return {
    seed,
    world,
    ship: createShip(),
    effects: createEffects(),
    screen: 'title',
    missionTime: 0,
    ore: 0,
    score: 0,
    log: [],
    scanTarget: null,
    scanHeld: 0,
    message: '',
    messageTimer: 0,
    bestScore: Number(window.localStorage.getItem(BEST_KEY) || 0),
    stats: { scanned: 0, mined: 0, hits: 0 },
    finalStats: null,
  };
}

export function addLog(game, text) {
  game.log.unshift({ time: formatClock(game.missionTime), text });
  if (game.log.length > 8) game.log.length = 8;
}

export function flashMessage(game, text) {
  game.message = text;
  game.messageTimer = 3;
}

export function computeScore(game) {
  const mapped = mappedCount(game.world);
  const timeBonus = Math.max(0, SCORE.timeBonusMax - Math.floor(game.missionTime) * 2);
  const hullBonus = Math.floor(game.ship.hull) * SCORE.hullBonusPerPoint;
  return mapped * SCORE.perPlanet + game.ore * SCORE.perOre + timeBonus + hullBonus;
}

function finishVictory(game) {
  game.score = computeScore(game) + SCORE.dockBonus;
  if (game.score > game.bestScore) {
    game.bestScore = game.score;
    window.localStorage.setItem(BEST_KEY, String(game.bestScore));
  }
  game.finalStats = {
    time: formatClock(game.missionTime),
    scanned: mappedCount(game.world),
    ore: game.ore,
    hull: Math.floor(game.ship.hull),
    score: game.score,
    best: game.bestScore,
  };
  game.screen = 'victory';
}

function finishLost(game, reason) {
  game.score = computeScore(game);
  game.finalStats = {
    time: formatClock(game.missionTime),
    scanned: mappedCount(game.world),
    ore: game.ore,
    hull: Math.floor(game.ship.hull),
    score: game.score,
    best: game.bestScore,
    reason,
  };
  game.screen = 'lost';
}

function tryScan(game, input, dt, audio) {
  const ship = game.ship;
  const { planet, gap } = nearestPlanet(game.world, ship.x, ship.y);
  if (!planet || planet.mapped || gap > SHIP.scanRange) {
    game.scanTarget = null;
    game.scanHeld = 0;
    return;
  }
  game.scanTarget = planet;
  if (input.isHeld('scan')) {
    game.scanHeld += dt;
    addScanRing(game.effects, planet.x, planet.y, '#7ee0ff');
    if (Math.random() < dt * 6) audio.scanTick();
    if (game.scanHeld >= SHIP.scanTime) {
      planet.mapped = true;
      planet.scanProgress = 1;
      game.stats.scanned += 1;
      game.score = computeScore(game);
      addLog(game, 'Mapped ' + planet.name + ' — survey complete');
      flashMessage(game, planet.name + ' mapped! ' + mappedCount(game.world) + ' of 7 worlds charted');
      audio.scanDone();
      addSparks(game.effects, planet.x, planet.y, 18, '#7ee0ff');
      game.scanTarget = null;
      game.scanHeld = 0;
    }
  } else {
    game.scanHeld = Math.max(0, game.scanHeld - dt * 2);
  }
}

function tryMine(game, input, audio) {
  const ship = game.ship;
  if (!input.wasPressed('mine')) return;
  let best = null;
  let bestDist = Infinity;
  for (const ore of game.world.ores) {
    if (ore.mined) continue;
    const d = Math.hypot(ore.x - ship.x, ore.y - ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = ore;
    }
  }
  if (best && bestDist < SHIP.mineRange) {
    best.mined = true;
    game.ore += best.amount;
    game.stats.mined += 1;
    game.score = computeScore(game);
    addBeam(game.effects, ship.x, ship.y, best.x, best.y);
    addSparks(game.effects, best.x, best.y, 12, '#ffd166');
    addLog(game, 'Mined ' + best.amount + ' ore near ' + nearestPlanet(game.world, best.x, best.y).planet.name);
    flashMessage(game, '+' + best.amount + ' ore recovered');
    audio.pickup();
  }
}

function tryDock(game, audio) {
  const ship = game.ship;
  const station = game.world.station;
  const d = Math.hypot(ship.x - station.x, ship.y - station.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (d < SHIP.dockRange && speed < 90) {
    if (ship.fuel < SHIP.fuelMax - 1) {
      ship.fuel = SHIP.fuelMax;
      addLog(game, 'Docked at Haven Station — tanks refilled');
      flashMessage(game, 'Docked — fuel refilled');
      audio.dock();
    } else if (mappedCount(game.world) >= GAME.planetsToMap) {
      finishVictory(game);
      audio.dock();
    }
  }
}

export function updateGame(game, input, audio, dt) {
  if (game.screen === 'title') {
    if (input.wasPressed('start') || input.mouse.clicked) {
      game.screen = 'play';
      audio.unlock();
      addLog(game, 'Launched from Haven Station — survey begun');
    }
    return;
  }

  if (game.screen === 'paused') {
    if (input.wasPressed('pause') || input.wasPressed('start')) game.screen = 'play';
    return;
  }

  if (game.screen === 'victory' || game.screen === 'lost') {
    if (input.wasPressed('start')) {
      const fresh = createGame(game.seed);
      Object.assign(game, fresh);
      game.screen = 'title';
    }
    return;
  }

  // screen === 'play'
  if (input.wasPressed('pause')) {
    game.screen = 'paused';
    return;
  }

  game.missionTime += dt;
  if (game.messageTimer > 0) game.messageTimer -= dt;

  updateShip(game.ship, input, dt);
  collideAsteroids(game.ship, game.world.asteroids, (rock, dmg) => {
    game.stats.hits += 1;
    addSparks(game.effects, game.ship.x, game.ship.y, 14, '#ff9d6b');
    addLog(game, 'Hull impact — asteroid strike, -' + Math.round(dmg) + ' hull');
    flashMessage(game, 'Hull breach! -' + Math.round(dmg) + ' hull');
    audio.alarm();
  });
  collidePlanets(game.ship, game.world.planets, (planet, dmg) => {
    game.stats.hits += 1;
    addSparks(game.effects, game.ship.x, game.ship.y, 14, '#ff9d6b');
    addLog(game, 'Grazed ' + planet.name + ' — -' + Math.round(dmg) + ' hull');
    audio.alarm();
  });

  for (const rock of game.world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
  }

  tryScan(game, input, dt, audio);
  tryMine(game, input, audio);
  tryDock(game, audio);

  if (game.ship.thrusting && Math.random() < dt * 8) audio.thrust();
  updateEffects(game.effects, dt);

  if (game.ship.hull <= 0) {
    finishLost(game, 'Hull destroyed in the Kepler Reach');
  } else if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 8) {
    const nearStation = Math.hypot(game.ship.x - game.world.station.x, game.ship.y - game.world.station.y);
    if (nearStation > SHIP.dockRange) finishLost(game, 'Fuel exhausted, adrift among the stars');
  }
}
