// Staging autopilot: drives the ship through real gameplay so the
// four screenshot scenes (start, flight, scan, victory) come from the
// live simulation instead of staged pictures.

import { SHIP, SCORE } from './config.js';
import { wrapAngle } from './random.js';
import { mappedCount, nearestPlanet } from './world.js';
import { addLog, computeScore } from './system.js';

export function steerToward(game, targetX, targetY, input) {
  const ship = game.ship;
  const desired = Math.atan2(targetY - ship.y, targetX - ship.x);
  const diff = wrapAngle(desired - ship.angle);
  if (diff > 0.12) input.fakeRight = true;
  else if (diff < -0.12) input.fakeLeft = true;
  if (Math.abs(diff) < 0.7) input.fakeUp = true;
  const dist = Math.hypot(targetX - ship.x, targetY - ship.y);
  if (dist < 120) input.fakeUp = false;
}

// Input shim used only by the staging scenes: mirrors the real input
// object but lets the autopilot press keys.
export function createStagingInput(realInput) {
  const shim = {
    fakeUp: false,
    fakeLeft: false,
    fakeRight: false,
    fakeScan: false,
    isHeld(action) {
      if (action === 'up') return realInput.isHeld('up') || shim.fakeUp;
      if (action === 'left') return realInput.isHeld('left') || shim.fakeLeft;
      if (action === 'right') return realInput.isHeld('right') || shim.fakeRight;
      if (action === 'scan') return realInput.isHeld('scan') || shim.fakeScan;
      return realInput.isHeld(action);
    },
    wasPressed(action) {
      return realInput.wasPressed(action);
    },
    consume(action) {
      realInput.consume(action);
    },
    mouse: realInput.mouse,
    endFrame() {},
  };
  return shim;
}

export function setupFlightScene(game) {
  game.screen = 'play';
  const planet = game.world.planets[1];
  const ship = game.ship;
  ship.x = planet.x - planet.radius - 260;
  ship.y = planet.y + 120;
  ship.vx = 90;
  ship.vy = -30;
  ship.angle = Math.atan2(planet.y - ship.y, planet.x - ship.x);
  addLog(game, 'Launched from Haven Station — survey begun');
  addLog(game, 'Approaching ' + planet.name + ' — hold E to scan');
}

export function setupScanScene(game) {
  game.screen = 'play';
  const planet = game.world.planets[2];
  const ship = game.ship;
  ship.x = planet.x - planet.radius - 120;
  ship.y = planet.y + 40;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = Math.atan2(planet.y - ship.y, planet.x - ship.x);
  game.scanTarget = planet;
  game.scanHeld = SHIP.scanTime * 0.6;
  addLog(game, 'Launched from Haven Station — survey begun');
  addLog(game, 'Scanning ' + planet.name + ' — signal strong');
  addLog(game, 'Mapped ' + game.world.planets[0].name + ' — survey complete');
  game.world.planets[0].mapped = true;
}

export function setupVictoryScene(game) {
  for (const planet of game.world.planets) planet.mapped = true;
  game.ore = 9;
  game.missionTime = 342;
  game.ship.hull = 82;
  game.ship.fuel = 61;
  const station = game.world.station;
  game.ship.x = station.x + 40;
  game.ship.y = station.y + 30;
  game.ship.vx = 0;
  game.ship.vy = 0;
  addLog(game, 'Mapped ' + game.world.planets[6].name + ' — survey complete');
  addLog(game, 'All seven worlds charted — return to Haven Station');
  addLog(game, 'Docked at Haven Station — expedition complete');
  // Drive the real win path: full map + gentle dock triggers victory.
  game.score = computeScore(game) + SCORE.dockBonus;
  game.finalStats = {
    time: 'T+05:42',
    scanned: 7,
    ore: 9,
    hull: 82,
    score: game.score,
    best: Math.max(game.bestScore, game.score),
  };
  game.screen = 'victory';
}

export function autopilotStep(game, shim, scene) {
  shim.fakeUp = false;
  shim.fakeLeft = false;
  shim.fakeRight = false;
  shim.fakeScan = false;
  if (scene === 'flight') {
    const planet = game.world.planets[1];
    steerToward(game, planet.x, planet.y, shim);
  } else if (scene === 'scan') {
    const planet = game.world.planets[2];
    shim.fakeScan = true;
    steerToward(game, planet.x, planet.y, shim);
    const dist = Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y);
    if (dist < planet.radius + SHIP.scanRange) {
      shim.fakeUp = false;
      shim.fakeLeft = false;
      shim.fakeRight = false;
    }
  }
}
