// Ember Clash — input.js
// Keyboard + mouse input for two players sharing one keyboard.
// Tracks held keys and one-frame "pressed" edges, and mouse clicks.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  guard: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  guard: 'ArrowDown',
  jab: 'KeyK',
  heavy: 'KeyL',
  special: 'Semicolon',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    clicks.push({ x, y });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  function readPlayer(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      leftPressed: pressed.has(map.left),
      rightPressed: pressed.has(map.right),
      jump: pressed.has(map.jump),
      guard: held.has(map.guard),
      jab: pressed.has(map.jab),
      heavy: pressed.has(map.heavy),
      special: pressed.has(map.special),
    };
  }

  return {
    // Snapshot of both players' controls for this frame.
    poll() {
      const p1 = readPlayer(P1_KEYS);
      const p2 = readPlayer(P2_KEYS);
      return { p1, p2 };
    },
    // Any key pressed this frame (for menus).
    anyPressed() {
      return pressed.size > 0;
    },
    isPressed(code) {
      return pressed.has(code);
    },
    isHeld(code) {
      return held.has(code);
    },
    // Clicks since the last frame, in canvas coordinates.
    takeClicks() {
      const out = clicks.splice(0, clicks.length);
      return out;
    },
    // Clear one-frame edges. Call once at the end of each frame.
    endFrame() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
