// Keyboard and mouse, turned into one small bundle of controls.
// The bee orbits with A/D or the arrow keys; the mouse steers it toward
// the angle it points at; holding Space, the mouse button or a touch
// fires stings. P or Escape pauses, M mutes, R restarts from game over,
// Enter or Space confirms on the title and game-over screens.
import { HIVE } from './tuning.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

export function createInput(canvas) {
  const keys = new Set();
  let mouseAngle = null;
  let mouseDown = false;
  let touchDown = false;
  let queued = 0;

  function angleFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    return Math.atan2(y - HIVE.y, x - HIVE.x);
  }

  function onKeyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (event.key === ' ' || event.key === 'Enter') queued |= ACTION_CONFIRM;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') queued |= ACTION_PAUSE;
    if (event.key === 'm' || event.key === 'M') queued |= ACTION_MUTE;
    if (event.key === 'r' || event.key === 'R') queued |= ACTION_RESTART;
  }

  function onKeyUp(event) {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }

  function onMouseMove(event) {
    mouseAngle = angleFromEvent(event);
  }

  function onMouseDown(event) {
    event.preventDefault();
    mouseDown = true;
    mouseAngle = angleFromEvent(event);
    queued |= ACTION_CONFIRM;
  }

  function onMouseUp() {
    mouseDown = false;
  }

  function onTouchStart(event) {
    event.preventDefault();
    touchDown = true;
    if (event.touches.length > 0) mouseAngle = angleFromEvent(event.touches[0]);
    queued |= ACTION_CONFIRM;
  }

  function onTouchEnd(event) {
    event.preventDefault();
    touchDown = false;
  }

  function onBlur() {
    keys.clear();
    mouseDown = false;
    touchDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd, { passive: false });

  return {
    takeActions() {
      const out = queued;
      queued = 0;
      return out;
    },
    orbitDirection() {
      const left = keys.has('a') || keys.has('A') || keys.has('ArrowLeft');
      const right = keys.has('d') || keys.has('D') || keys.has('ArrowRight');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    aimAngle() {
      return mouseAngle;
    },
    firing() {
      return keys.has(' ') || mouseDown || touchDown;
    },
  };
}
