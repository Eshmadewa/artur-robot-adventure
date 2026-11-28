import { InputState } from './input-state.js';

export function bindControls() {
  const input = new InputState();
  const buttons = [...document.querySelectorAll('[data-action]')];
  const keyActions = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
  const pointers = new Map();
  const lastPointerAt = new WeakMap();
  let enabled = true;

  const refresh = () => buttons.forEach(button => {
    button.classList.toggle('is-held', input.held[button.dataset.action].size > 0);
  });

  const releasePointer = event => {
    const held = pointers.get(event.pointerId);
    if (!held) return;
    pointers.delete(event.pointerId);
    lastPointerAt.set(held.button, performance.now());
    input.release(held.action, `pointer:${event.pointerId}`);
    try {
      if (held.button.hasPointerCapture(event.pointerId)) held.button.releasePointerCapture(event.pointerId);
    } catch { /* The browser may already have cancelled the pointer. */ }
    refresh();
  };
  // Capture at window level also covers releases outside the original control.
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(type, releasePointer, true);
  const endTouches = event => {
    if (event.touches.length) return;
    for (const [pointerId, held] of pointers) if (held.type === 'touch') releasePointer({ pointerId });
  };
  window.addEventListener('touchend', endTouches, { passive: true });
  window.addEventListener('touchcancel', endTouches, { passive: true });

  for (const button of buttons) {
    const action = button.dataset.action;
    button.addEventListener('pointerdown', event => {
      if (!enabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      lastPointerAt.set(button, performance.now());
      releasePointer(event);
      pointers.set(event.pointerId, { button, action, type: event.pointerType });
      input.press(action, `pointer:${event.pointerId}`, performance.now());
      try { button.setPointerCapture(event.pointerId); } catch { /* Global release handlers remain active. */ }
      refresh();
    });
    // Assistive activation has no pointer event. A short pulse also supports keyboard-focused buttons.
    button.addEventListener('click', event => {
      if (!enabled || event.detail !== 0 || event.pointerType || event.sourceCapabilities?.firesTouchEvents || performance.now() - (lastPointerAt.get(button) ?? -Infinity) < 500) return;
      input.press(action, 'accessible-click', performance.now());
      refresh();
      setTimeout(() => { input.release(action, 'accessible-click'); refresh(); }, 180);
    });
    button.addEventListener('contextmenu', event => event.preventDefault());
  }

  window.addEventListener('keydown', event => {
    const action = keyActions[event.code];
    if (!enabled || !action || event.target.closest('dialog')) return;
    event.preventDefault();
    input.press(action, `key:${event.code}`, performance.now());
    refresh();
  });
  window.addEventListener('keyup', event => {
    const action = keyActions[event.code];
    if (!action) return;
    input.release(action, `key:${event.code}`);
    refresh();
  });

  const clear = () => {
    for (const pointerId of pointers.keys()) releasePointer({ pointerId });
    input.clear(); refresh();
  };
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  window.addEventListener('pagehide', clear);
  window.addEventListener('orientationchange', clear);
  return { input, clear, setEnabled(value) { enabled = value; clear(); } };
}
