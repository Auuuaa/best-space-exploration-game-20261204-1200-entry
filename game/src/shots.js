// The screenshot scenes behind ?shot=start|flight|scan|victory. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, guided
// by the autopilot, so the frame is what a real expedition looks like — and the
// same seed always stages the same frame.
import { STEP } from './config.js';
import { autopilot, nearestNode } from './autopilot.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { EVENT_WIN } from './world.js';

const TITLE_SECONDS = 6;
const TICK = STEP;

/** Run the world forward with the autopilot chasing a list of goals in order. */
function playGoals(world, goals, maxSeconds) {
  const steps = Math.floor(maxSeconds / TICK);
  let goalIndex = 0;
  for (let index = 0; index < steps; index += 1) {
    if (goalIndex >= goals.length) return true;
    // Low on fuel and far from a fill-up: detour to Mirell and scoop first.
    if (world.state.ship.fuel < 35 && goals[goalIndex].kind !== 'scoop') {
      const { pad } = autopilot(world, { kind: 'scoop' });
      const events = world.step(TICK, pad, false);
      if (world.state.lost) return false;
      if (events & EVENT_WIN) return true;
      continue;
    }
    const goal = goals[goalIndex];
    const { pad, done } = autopilot(world, goal);
    if (done) {
      goalIndex += 1;
      continue;
    }
    const events = world.step(TICK, pad, false);
    if (world.state.lost) return false;
    if (events & EVENT_WIN) return true;
  }
  return goalIndex >= goals.length;
}

/** The flight scene's pilot: scan Veyra, mine a crystal, then head for Thalassa. */
function flightPlan(world) {
  const veyra = world.state.system.worlds[0];
  const thalassa = world.state.system.worlds[1];
  const node = nearestNode(world);
  const goals = [{ kind: 'scan', body: veyra }];
  if (node !== null) goals.push({ kind: 'mine', node });
  goals.push({ kind: 'scan', body: thalassa });
  return goals;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name stages the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'flight' && name !== 'scan' && name !== 'victory') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) world.step(STEP, { turn: 0, thrust: false, brake: false, scan: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'flight') {
    // The cap cuts the run short on purpose: the frame catches the ship
    // mid-flight toward Thalassa, log already telling the story.
    playGoals(world, flightPlan(world), 45);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'scan') {
    // Scan Orinth, the jungle world, so the frame shows the scan ring mid-sweep
    // and a fresh discovery in the log.
    const orinth = world.state.system.worlds[5];
    playGoals(world, [{ kind: 'scan', body: orinth }], 300);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // Victory: chart every world in orbit order, then fly home and dock.
  const goals = world.state.system.worlds.map((body) => ({ kind: 'scan', body }));
  goals.push({ kind: 'dock', station: world.state.system.station });
  playGoals(world, goals, 900);
  if (world.state.won) return { screen: SCREEN_WIN, best: world.state.score };
  return { screen: SCREEN_OVER, best: world.state.score };
}
