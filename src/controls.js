import { InputState } from './input-state.js';

export function bindControls() {
  const input = new InputState();
  const buttons = [...document.querySelectorAll('[data-action]')];
  const keyActions = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
  let enabled = true;

  const refresh = () => buttons.forEach(button => {
    button.classList.toggle('is-held', input.held[button.dataset.action].size > 0);
  });

  for (const button of buttons) {
    const action = button.dataset.action;
    button.addEventListener('pointerdown', event => {
      if (!enabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      input.press(action, `pointer:${event.pointerId}`, performance.now());
      refresh();
    });
    const release = event => {
      input.release(action, `pointer:${event.pointerId}`);
      refresh();
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    // Assistive activation has no pointer event. A short pulse also supports keyboard-focused buttons.
    button.addEventListener('click', event => {
      if (!enabled || event.detail !== 0) return;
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

  const clear = () => { input.clear(); refresh(); };
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return { input, clear, setEnabled(value) { enabled = value; clear(); } };
}
