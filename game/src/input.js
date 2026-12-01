// Keyboard and mouse input. Arrows/WASD steer, Space (or holding the mouse button) fires,
// Enter confirms, P pauses, M mutes. The mouse also steers: moving the pointer over the
// canvas pulls the ship toward it.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_FIRE = 'fire';

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_FIRE,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: null, y: null, down: false, active: false };
  let scaleX = 1;
  let scaleY = 1;

  function keyName(event) {
    return event.code === 'Space' ? 'Space' : event.code;
  }

  function onKeyDown(event) {
    const name = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(name) || name.startsWith('Arrow')) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(name);
    held.add(name);
  }

  function onKeyUp(event) {
    held.delete(keyName(event));
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * scaleX;
    mouse.y = (event.clientY - rect.top) * scaleY;
    mouse.active = true;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    pressed.add('MouseFire');
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onBlur() {
    held.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    /** Tell input how the canvas maps to the logical field, for mouse steering. */
    setScale(sx, sy) {
      scaleX = sx;
      scaleY = sy;
    },

    /** -1, 0 or 1 on each axis from the keys held this frame. */
    steer() {
      let x = 0;
      let y = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
      return { x, y };
    },

    mouseTarget() {
      return mouse.active ? { x: mouse.x, y: mouse.y } : null;
    },

    firing() {
      return held.has('Space') || mouse.down;
    },

    /** Actions pressed since the last read (Enter, P, M, and the first Space/mouse press). */
    takeActions() {
      const actions = [];
      for (const name of pressed) {
        if (KEY_ACTIONS[name] !== undefined) actions.push(KEY_ACTIONS[name]);
        if (name === 'MouseFire') actions.push(ACTION_FIRE);
      }
      pressed.clear();
      return actions;
    },
  };
}
