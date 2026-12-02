// NOVA DRIFT — keyboard and mouse input, read once per frame.
// Arrow keys or A/D steer, Space (or mouse hold / click) fires, Enter starts,
// R restarts instantly, M mutes, P pauses. Touch is not required: this is a
// desktop keyboard-and-mouse arcade game.
export const KEY_LEFT = 'left';
export const KEY_RIGHT = 'right';
export const KEY_FIRE = 'fire';
export const KEY_START = 'start';
export const KEY_RESTART = 'restart';
export const KEY_MUTE = 'mute';
export const KEY_PAUSE = 'pause';

const KEYMAP = {
  ArrowLeft: KEY_LEFT,
  KeyA: KEY_LEFT,
  ArrowRight: KEY_RIGHT,
  KeyD: KEY_RIGHT,
  Space: KEY_FIRE,
  Enter: KEY_START,
  KeyR: KEY_RESTART,
  KeyM: KEY_MUTE,
  KeyP: KEY_PAUSE,
};

/** A fresh input state; attach it to the window and read it from the loop. */
export function createInput() {
  const held = new Set();
  const pressed = new Set();
  let mouseX = null;
  let mouseDown = false;
  return {
    held,
    pressed,
    get mouseX() {
      return mouseX;
    },
    get mouseDown() {
      return mouseDown;
    },
    attach(target) {
      target.addEventListener('keydown', (event) => {
        const action = KEYMAP[event.code];
        if (action === undefined) return;
        event.preventDefault();
        if (!event.repeat) pressed.add(action);
        held.add(action);
      });
      target.addEventListener('keyup', (event) => {
        const action = KEYMAP[event.code];
        if (action !== undefined) held.delete(action);
      });
      target.addEventListener('blur', () => held.clear());
    },
    attachMouse(canvas) {
      canvas.addEventListener('mousemove', (event) => {
        const rect = canvas.getBoundingClientRect();
        mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      });
      canvas.addEventListener('mousedown', (event) => {
        event.preventDefault();
        mouseDown = true;
        pressed.add(KEY_FIRE);
      });
      canvas.addEventListener('mouseup', () => {
        mouseDown = false;
      });
      canvas.addEventListener('mouseleave', () => {
        mouseDown = false;
      });
    },
    /** Steer direction this frame: -1 left, 0 still, +1 right. */
    steer() {
      if (mouseX !== null && Math.abs(mouseX - this.shipX) > 4) {
        return mouseX > this.shipX ? 1 : -1;
      }
      const left = held.has(KEY_LEFT) ? 1 : 0;
      const right = held.has(KEY_RIGHT) ? 1 : 0;
      return right - left;
    },
    firing() {
      return held.has(KEY_FIRE) || mouseDown;
    },
    /** True once for each physical key press; consumed at the end of a frame. */
    wasPressed(action) {
      return pressed.has(action);
    },
    endFrame() {
      pressed.clear();
    },
    shipX: 0,
  };
}
