// Golden Hook Lagoon — input: keyboard and mouse, read every frame. Actions are edges
// (pressed this frame), direction and the reel hold are levels held across frames.

export const ACTION_CAST = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_SHOP = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas, onAim) {
  let actions = 0;
  let direction = 0;
  let reel = false;
  let mouseX = 640;
  const keys = new Set();

  function press(action) {
    actions |= action;
  }

  function keyDirection() {
    let value = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) value -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) value += 1;
    return value;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      press(ACTION_CAST | ACTION_CONFIRM);
      reel = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') press(ACTION_PAUSE);
    if (event.code === 'KeyB') press(ACTION_SHOP);
    if (event.code === 'KeyM') press(ACTION_MUTE);
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight' || event.code === 'KeyA' || event.code === 'KeyD') {
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'Space' || event.code === 'Enter') reel = false;
  });

  window.addEventListener('blur', () => {
    keys.clear();
    reel = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    onAim(mouseX);
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    onAim(mouseX);
    press(ACTION_CAST | ACTION_CONFIRM);
    reel = true;
  });

  window.addEventListener('mouseup', () => {
    reel = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** The aim direction held this frame: -1, 0 or 1, from the arrow keys. */
    direction() {
      return keyDirection();
    },
    /** Whether the reel is held down right now (Space or mouse button). */
    reelHeld() {
      return reel;
    },
    /** The actions pressed since the last take, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
