// Keyboard and pointer input: the thrust and steering keys, the scan/dock key,
// pause and confirm, plus click-to-target — a click on open space sets a
// waypoint, a click on a world targets it, and clicks on the station panel
// press its buttons.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_REPAIR = 8;
export const ACTION_REFUEL = 16;
export const ACTION_UNDOCK = 32;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_SCAN,
  KeyR: ACTION_REPAIR,
  KeyF: ACTION_REFUEL,
};

export function createInput(canvas) {
  const down = new Set();
  const fresh = new Set();
  let tap = null;
  let pointer = { x: 0, y: 0 };

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    down.add(codeOf(event));
    fresh.add(codeOf(event));
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(codeOf(event))) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => down.delete(codeOf(event)));
  window.addEventListener('blur', () => down.clear());
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    tap = { x: pointer.x, y: pointer.y };
    fresh.add('MouseClick');
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  function anyHeld(...codes) {
    for (const code of codes) if (down.has(code)) return true;
    return false;
  }

  return {
    /** -1, 0 or 1: which way the ship turns this frame. */
    turn() {
      const left = anyHeld('ArrowLeft', 'KeyA') ? -1 : 0;
      const right = anyHeld('ArrowRight', 'KeyD') ? 1 : 0;
      return left + right;
    },
    /** True while a thrust key is held. */
    thrusting() {
      return anyHeld('ArrowUp', 'KeyW');
    },
    /** True while a brake key is held. */
    braking() {
      return anyHeld('ArrowDown', 'KeyS');
    },
    /** True while the scan key is held. */
    scanning() {
      return anyHeld('KeyE');
    },
    /** One-shot actions pressed since the last call (confirm, pause, scan...). */
    takeActions() {
      let actions = 0;
      for (const code of fresh) {
        if (KEY_ACTIONS[code] !== undefined) actions |= KEY_ACTIONS[code];
      }
      if (fresh.has('MouseClick')) actions |= ACTION_CONFIRM;
      // Number keys stay behind for takeDigits to collect.
      for (const code of [...fresh]) {
        if (!code.startsWith('Digit')) fresh.delete(code);
      }
      return actions;
    },
    /** The number keys 1-4 pressed since the last call (station upgrades). */
    takeDigits() {
      const digits = [];
      for (const code of ['Digit1', 'Digit2', 'Digit3', 'Digit4']) {
        if (fresh.has(code)) {
          digits.push(code.slice(-1));
          fresh.delete(code);
        }
      }
      return digits;
    },
    /** The last click's screen position, if any, since the last call. */
    takeClick() {
      const found = tap;
      tap = null;
      return found;
    },
    mouse() {
      return pointer;
    },
  };
}
