// Keyboard and mouse input: thrust and steering keys, the scan/dock key, pause and
// confirm, plus click-to-target — a click on the starfield sets a waypoint, a click
// on a world targets it, and clicks on the station panel press its buttons.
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
  const held = new Set();
  const pressed = new Set();
  let click = null;
  let mouse = { x: 0, y: 0 };

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(codeOf(event));
    pressed.add(codeOf(event));
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(codeOf(event))) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(codeOf(event)));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    click = { x: mouse.x, y: mouse.y };
    pressed.add('MouseClick');
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  function has(...codes) {
    for (const code of codes) if (held.has(code)) return true;
    return false;
  }

  return {
    /** -1, 0 or 1: which way the ship is turning this frame. */
    turn() {
      const left = has('ArrowLeft', 'KeyA') ? -1 : 0;
      const right = has('ArrowRight', 'KeyD') ? 1 : 0;
      return left + right;
    },
    /** True while the thrust key is held. */
    thrusting() {
      return has('ArrowUp', 'KeyW');
    },
    /** True while the brake key is held. */
    braking() {
      return has('ArrowDown', 'KeyS');
    },
    /** True while the scan key is held. */
    scanning() {
      return has('KeyE');
    },
    /** One-shot actions pressed since the last call (confirm, pause, scan...). */
    takeActions() {
      let actions = 0;
      for (const code of pressed) {
        if (KEY_ACTIONS[code] !== undefined) actions |= KEY_ACTIONS[code];
      }
      if (pressed.has('MouseClick')) actions |= ACTION_CONFIRM;
      // Digit keys are left for takeDigits to consume.
      for (const code of [...pressed]) {
        if (!code.startsWith('Digit')) pressed.delete(code);
      }
      return actions;
    },
    /** The number keys 1-4 pressed since the last call (station upgrades). */
    takeDigits() {
      const digits = [];
      for (const code of ['Digit1', 'Digit2', 'Digit3', 'Digit4']) {
        if (pressed.has(code)) {
          digits.push(code.slice(-1));
          pressed.delete(code);
        }
      }
      return digits;
    },
    /** The last click's screen position, if any, since the last call. */
    takeClick() {
      const found = click;
      click = null;
      return found;
    },
    mouse() {
      return mouse;
    },
  };
}
