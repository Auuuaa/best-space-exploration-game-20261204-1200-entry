// The autopilot: the same steering any player could do, used to stage the screenshot
// scenes by playing the real rules forward. It flies to a point, brakes to arrive,
// holds the scan key over a world, or docks at the station.
import { DOCK_RANGE, DOCK_SPEED, MINE, SCOOP_RANGE, SHIP } from './config.js';

function angleDiff(a, b) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/** A body's velocity from its orbit: tangential, 16 units a second at any radius. */
function bodyVelocity(body) {
  const tangential = (body.speed ?? 0) * (body.orbit ?? 0);
  return { x: -Math.sin(body.angle) * tangential, y: Math.cos(body.angle) * tangential };
}

/**
 * Where a moving body will be when the ship gets there: aim at the future
 * position, not the current one, or the ship ends up chasing it around the star
 * forever instead of intercepting it.
 */
function leadPoint(body, ship) {
  const dist = Math.hypot(body.x - ship.x, body.y - ship.y);
  const lead = Math.min(6, dist / 180);
  const v = bodyVelocity(body);
  return { x: body.x + v.x * lead, y: body.y + v.y * lead };
}

/** The rock being dodged right now, and which side it is being passed on. */
let dodgeRock = null;
let dodgeSide = 0;

/**
 * Nudge an aim point sideways around the nearest rock in the ship's way, so a
 * straight flight through a belt weaves between the rocks instead of through
 * them. The side is picked once per rock and kept until the rock is behind the
 * ship, so the ship never flip-flops between two ways around the same rock.
 */
function avoidRocks(world, tx, ty) {
  const { ship, system } = world.state;
  const speed = Math.hypot(ship.vx, ship.vy);
  const toTarget = Math.hypot(tx - ship.x, ty - ship.y);
  const dirX = speed > 20 ? ship.vx / speed : (tx - ship.x) / Math.max(1, toTarget);
  const dirY = speed > 20 ? ship.vy / speed : (ty - ship.y) / Math.max(1, toTarget);
  const perpX = -dirY;
  const perpY = dirX;
  if (dodgeRock !== null) {
    const rx = dodgeRock.x - ship.x;
    const ry = dodgeRock.y - ship.y;
    const ahead = rx * dirX + ry * dirY;
    const lateral = rx * perpX + ry * perpY;
    if (ahead < -30 || Math.abs(lateral) > dodgeRock.radius + 90 || ahead > 320) {
      dodgeRock = null;
      dodgeSide = 0;
    } else {
      return { x: tx + perpX * dodgeSide * (dodgeRock.radius + 80), y: ty + perpY * dodgeSide * (dodgeRock.radius + 80) };
    }
  }
  let worst = null;
  let worstAhead = Infinity;
  for (const rock of system.rocks) {
    const rx = rock.x - ship.x;
    const ry = rock.y - ship.y;
    const ahead = rx * dirX + ry * dirY;
    if (ahead < 10 || ahead > 200) continue;
    const lateral = rx * perpX + ry * perpY;
    if (Math.abs(lateral) > rock.radius + 45) continue;
    if (ahead < worstAhead) { worstAhead = ahead; worst = rock; }
  }
  if (worst === null) return { x: tx, y: ty };
  const rx = worst.x - ship.x;
  const ry = worst.y - ship.y;
  const lateral = rx * perpX + ry * perpY;
  dodgeRock = worst;
  dodgeSide = lateral >= 0 ? -1 : 1;
  return { x: tx + perpX * dodgeSide * (worst.radius + 80), y: ty + perpY * dodgeSide * (worst.radius + 80) };
}

/** Steer toward (tx, ty) and arrive slow: returns { turn, thrust, brake, scan }. */
export function steerTo(world, tx, ty, arriveSpeed) {
  const ship = world.state.ship;
  const aim = avoidRocks(world, tx, ty);
  tx = aim.x;
  ty = aim.y;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const want = Math.atan2(dy, dx);
  const diff = angleDiff(ship.angle, want);
  const turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  // How fast we may still be going at this distance without overshooting.
  const allowed = Math.max(arriveSpeed, Math.min(300, dist * 0.55));
  let thrust = false;
  let brake = false;
  if (speed > allowed + 20) {
    // Too fast: brake, unless the target is far behind us (then just turn).
    brake = Math.abs(diff) < 1.2;
  } else if (Math.abs(diff) < 0.7 && dist > 30) {
    thrust = true;
  }
  return { turn, thrust, brake, scan: false };
}

/**
 * One pilot step for a goal. Goals:
 *  - { kind: 'point', x, y } — fly there and stop.
 *  - { kind: 'scan', body } — fly into scan range of a world or anomaly and scan it.
 *  - { kind: 'mine', node } — fly to a crystal node and mine it.
 *  - { kind: 'dock', station } — fly to the station, slow down and hold E to dock.
 * Returns the pad for this step, and `done` is true when the goal is finished.
 */
export function autopilot(world, goal) {
  const { ship, system } = world.state;
  const shipApi = world.shipApi;
  const pad = { turn: 0, thrust: false, brake: false, scan: false };
  if (goal.kind === 'point') {
    const speed = Math.hypot(ship.vx, ship.vy);
    const dist = Math.hypot(goal.x - ship.x, goal.y - ship.y);
    if (dist < 40 && speed < 25) return { pad, done: true };
    return { pad: steerTo(world, goal.x, goal.y, 20), done: false };
  }
  if (goal.kind === 'scan') {
    const body = goal.body;
    const range = shipApi.scanRange();
    const dist = Math.hypot(body.x - ship.x, body.y - ship.y) - (body.size ?? 0);
    if (body.charted) return { pad, done: true };
    if (dist < range * 0.75) {
      // Hold station on the moving world while the scan runs.
      const lead = leadPoint(body, ship);
      const keep = steerTo(world, lead.x, lead.y, 18);
      keep.scan = true;
      return { pad: keep, done: false };
    }
    const lead = leadPoint(body, ship);
    const aim = steerTo(world, lead.x, lead.y, 40);
    return { pad: aim, done: false };
  }
  if (goal.kind === 'mine') {
    const node = goal.node;
    if (node.taken) return { pad, done: true };
    const dist = Math.hypot(node.x - ship.x, node.y - ship.y);
    if (dist < MINE.range * 0.7) {
      const lead = leadPoint(node, ship);
      const keep = steerTo(world, lead.x, lead.y, 18);
      keep.scan = true;
      return { pad: keep, done: false };
    }
    const lead = leadPoint(node, ship);
    return { pad: steerTo(world, lead.x, lead.y, 30), done: false };
  }
  if (goal.kind === 'dock') {
    const station = system.station;
    const dist = Math.hypot(station.x - ship.x, station.y - ship.y);
    if (world.state.docked || world.state.won) return { pad, done: true };
    if (dist < DOCK_RANGE - 15) {
      const lead = leadPoint(station, ship);
      const keep = steerTo(world, lead.x, lead.y, 10);
      keep.scan = Math.hypot(ship.vx, ship.vy) < DOCK_SPEED - 15;
      return { pad: keep, done: false };
    }
    const lead = leadPoint(station, ship);
    return { pad: steerTo(world, lead.x, lead.y, 40), done: false };
  }
  if (goal.kind === 'scoop') {
    // Loiter in Mirell's scoop zone until the tanks are nearly full.
    const mirell = system.worlds[3];
    if (ship.fuel > shipApi.maxFuel() * 0.9) return { pad, done: true };
    const dist = Math.hypot(mirell.x - ship.x, mirell.y - ship.y) - mirell.size;
    if (dist < SCOOP_RANGE * 0.6) {
      // Hold station: nudge back toward the giant when drifting out.
      const lead = leadPoint(mirell, ship);
      return { pad: steerTo(world, lead.x, lead.y, 12), done: false };
    }
    const lead = leadPoint(mirell, ship);
    return { pad: steerTo(world, lead.x, lead.y, 40), done: false };
  }
  return { pad, done: true };
}

/** The nearest crystal node to the ship that is still there. */
export function nearestNode(world) {
  const { ship, system } = world.state;
  let best = null;
  let bestDist = Infinity;
  for (const node of system.nodes) {
    if (node.taken) continue;
    const d = Math.hypot(node.x - ship.x, node.y - ship.y);
    if (d < bestDist) { best = node; bestDist = d; }
  }
  return best;
}
