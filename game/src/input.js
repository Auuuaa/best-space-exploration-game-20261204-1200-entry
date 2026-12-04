// Keyboard and mouse input. Tracks held keys, edge-triggered presses
// and the mouse position so the ship and menus can react to both.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  function actionOf(code) {
    for (const [action, codes] of Object.entries(KEYS)) {
      if (codes.includes(code)) return action;
    }
    return null;
  }

  function onKeyDown(event) {
    const action = actionOf(event.code);
    if (action) {
      event.preventDefault();
      if (!event.repeat) pressed.add(action);
      held.add(action);
    }
  }

  function onKeyUp(event) {
    const action = actionOf(event.code);
    if (action) held.delete(action);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    isHeld(action) {
      return held.has(action);
    },
    wasPressed(action) {
      return pressed.has(action);
    },
    consume(action) {
      pressed.delete(action);
    },
    mouse,
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
