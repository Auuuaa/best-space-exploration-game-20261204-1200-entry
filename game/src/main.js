// STARWARD — entry point. Boots the canvas, runs the fixed-timestep
// loop (1/60 s per step, over-long frames dropped, never chased) and
// handles the ?shot= staging scenes used for screenshots.

import { GAME } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame, updateGame } from './system.js';
import { render } from './render.js';
import {
  createStagingInput,
  autopilotStep,
  setupFlightScene,
  setupScanScene,
  setupVictoryScene,
} from './autopilot.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam ? (parseInt(seedParam, 10) >>> 0) || 1 : (Math.random() * 0xffffffff) >>> 0;
const shot = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();
const game = createGame(seed);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const STATUS_TEXT = {
  title: 'Starward, tekan Space atau klik untuk meluncur',
  play: 'sedang bermain, petakan ketujuh dunia lalu kembali ke Haven Station',
  paused: 'Paused',
  victory: 'Mission complete — all seven worlds charted',
  lost: 'Expedition lost',
};

let lastStatus = '';
function syncStatus() {
  const text = STATUS_TEXT[game.screen] || STATUS_TEXT.play;
  if (text !== lastStatus) {
    statusEl.textContent = text;
    lastStatus = text;
  }
}

let lastTime = performance.now();
let accumulator = 0;
let elapsed = 0;

function frame(now) {
  const frameDt = Math.min((now - lastTime) / 1000, GAME.maxFrame);
  lastTime = now;
  accumulator += frameDt;
  let steps = 0;
  while (accumulator >= GAME.step && steps < 5) {
    updateGame(game, input, audio, GAME.step);
    accumulator -= GAME.step;
    steps += 1;
  }
  if (steps === 5) accumulator = 0;
  elapsed += frameDt;
  render(ctx, game, canvas.width, canvas.height, elapsed);
  syncStatus();
  input.endFrame();
  requestAnimationFrame(frame);
}

function renderTwice() {
  render(ctx, game, canvas.width, canvas.height, elapsed + 0.5);
  render(ctx, game, canvas.width, canvas.height, elapsed + 1.0);
  syncStatus();
}

// Staging scenes render real gameplay, then flag readiness.
function runStaging() {
  const shim = createStagingInput(input);
  if (shot === 'start') {
    game.screen = 'title';
  } else if (shot === 'flight') {
    setupFlightScene(game);
    for (let i = 0; i < 150; i++) {
      autopilotStep(game, shim, 'flight');
      updateGame(game, shim, audio, GAME.step);
    }
  } else if (shot === 'scan') {
    setupScanScene(game);
    for (let i = 0; i < 170; i++) {
      autopilotStep(game, shim, 'scan');
      updateGame(game, shim, audio, GAME.step);
    }
  } else if (shot === 'victory') {
    setupVictoryScene(game);
  }
  renderTwice();
  window.__shotReady = true;
}

if (shot) {
  runStaging();
} else {
  requestAnimationFrame(frame);
}

window.__starward = { game, seed };
