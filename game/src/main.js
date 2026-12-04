// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, paused, mission complete and expedition
// lost.
//
// ?seed=N fixes the star system. ?shot=start|flight|scan|victory (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { mulberry32 } from './random.js';
import { createWorld, EVENT_BUY, EVENT_DENIED, EVENT_DOCK, EVENT_HIT, EVENT_LOSE, EVENT_MINE, EVENT_PICKUP, EVENT_SCAN, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_REFUEL, ACTION_REPAIR, ACTION_SCAN, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const LONGEST_FRAME = 0.25;

const query = new URLSearchParams(window.location.search);
const sceneName = query.get('shot');
const seedText = Number.parseInt(query.get('seed') ?? '', 10);
const seed = Number.isInteger(seedText) ? seedText : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(mulberry32(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function storeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function stageScene(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.shipApi, world.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function playGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = loadBest();
  let bank = 0;
  let prev = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    bank = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Chart all seven worlds, then return to Haven Station.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      storeBest(best);
    }
    announce(won
      ? `Mission complete. Score ${world.state.score}. Best ${best}.`
      : `Expedition lost. Score ${world.state.score}. Best ${best}.`);
  }

  /** Sounds for what just happened in the world. */
  function soundFor(events) {
    if (events & EVENT_SCAN) audio.scanDone();
    if (events & EVENT_MINE) audio.mine();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_DOCK) audio.dock();
    if (events & EVENT_BUY) audio.buy();
    if (events & EVENT_DENIED) audio.denied();
    if (events & EVENT_WIN) audio.win();
    if (events & EVENT_LOSE) audio.lose();
  }

  /** Handle a click; returns true when the click was consumed (a station button). */
  function handleClick(tap) {
    if (tap === null) return false;
    const spot = renderer.toLogical(tap.x, tap.y);
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) {
      startGame();
      return false;
    }
    if (screen !== SCREEN_PLAY) return false;
    if (world.state.docked) {
      for (const button of renderer.stationButtons()) {
        if (spot.x >= button.x && spot.x <= button.x + button.w && spot.y >= button.y && spot.y <= button.y + button.h) {
          const events = world.buyUpgrade(button.key === '1' ? 'engine' : button.key === '2' ? 'tank' : button.key === '3' ? 'scanner' : 'plating');
          soundFor(events);
          return true;
        }
      }
      return false;
    }
    // Click a world or anomaly to target it; click empty space for a waypoint.
    const state = world.state;
    let picked = null;
    let closest = 48;
    const targets = [...state.system.worlds, ...state.system.anomalies, state.system.station];
    for (const body of targets) {
      const sx = (body.x - state.camera.x) + 640;
      const sy = (body.y - state.camera.y) + 360;
      const d = Math.hypot(spot.x - sx, spot.y - sy);
      if (d < closest) { closest = d; picked = body; }
    }
    if (picked !== null) {
      state.target = picked;
      state.waypoint = null;
      announce(`Target: ${picked.name}.`);
    } else {
      state.waypoint = { x: state.camera.x + (spot.x - 640), y: state.camera.y + (spot.y - 360) };
      state.target = null;
    }
    return false;
  }

  function handleActions() {
    const actions = input.takeActions();
    const digits = input.takeDigits();
    const tap = input.takeClick();
    if (actions & (ACTION_CONFIRM | ACTION_SCAN | ACTION_PAUSE | ACTION_REFUEL | ACTION_REPAIR)) audio.unlock();
    let tapUsed = false;
    if (tap !== null) {
      audio.unlock();
      tapUsed = handleClick(tap);
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) {
      if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (world.state.docked) {
      for (const digit of digits) {
        const id = digit === '1' ? 'engine' : digit === '2' ? 'tank' : digit === '3' ? 'scanner' : 'plating';
        soundFor(world.buyUpgrade(id));
      }
      if (actions & ACTION_REPAIR) soundFor(world.repair());
      if (actions & ACTION_REFUEL) soundFor(world.refuel());
      if ((actions & ACTION_CONFIRM) && !tapUsed) {
        world.undock();
        audio.dock();
        announce('Undocked. The Reach is waiting.');
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      // Space while flying is a brake tap, not a pause: nothing to do here.
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { turn: 0, thrust: false, brake: false, scan: false }, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const pad = {
      turn: input.turn(),
      thrust: input.thrusting(),
      brake: input.braking(),
      scan: input.scanning(),
    };
    const events = world.step(STEP, pad, false);
    soundFor(events);
    if (events & EVENT_SCAN) announce(`Charted. ${world.state.worldsCharted} of 7 worlds.`);
    else if (events & EVENT_HIT) announce(`Hull hit — ${Math.ceil(world.state.ship.hull)} hull left.`);
    else if (events & EVENT_DOCK) announce('Docked at Haven Station.');
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_LOSE) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    bank += Math.min((now - prev) / 1000, LONGEST_FRAME);
    prev = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (bank >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        bank -= STEP;
      }
    } else {
      bank = 0;
    }
    renderer.draw(world.state, screen, best, world.shipApi, world.state.elapsed);
  }

  // Leaving the tab pauses a running game rather than letting the ship drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starward. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (sceneName) stageScene(sceneName);
else playGame();
