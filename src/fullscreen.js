const shell = document.getElementById('game-shell');
const button = document.getElementById('fullscreen');
const status = document.getElementById('fullscreen-status');
let pending = false;
let hintTimer;

const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const sync = () => {
  const label = active() ? 'Выйти из полноэкранного режима' : 'На весь экран';
  button.setAttribute('aria-pressed', String(active()));
  button.setAttribute('aria-label', label);
  button.title = label;
  // The existing Phaser resize observer keeps the camera and controls proportional.
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
};
const hint = message => {
  clearTimeout(hintTimer);
  status.textContent = message;
  status.hidden = false;
  hintTimer = setTimeout(() => { status.hidden = true; }, 4500);
};

button.addEventListener('click', async () => {
  if (pending) return;
  const standard = typeof shell.requestFullscreen === 'function';
  const enter = standard ? shell.requestFullscreen : shell.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const allowed = standard ? document.fullscreenEnabled !== false : document.webkitFullscreenEnabled !== false;
  if (!active() && (!enter || !exit || !allowed)) {
    hint('Этот браузер не поддерживает полноэкранный режим. Можно добавить игру на главный экран телефона.');
    return;
  }
  pending = true;
  try {
    if (active()) await exit.call(document);
    else await enter.call(shell, ...(standard ? [{ navigationUI: 'hide' }] : []));
    status.hidden = true;
  } catch {
    hint('Браузер не разрешил полноэкранный режим. Попробуйте открыть игру в отдельной вкладке.');
  } finally {
    pending = false;
    sync();
  }
});
document.addEventListener('fullscreenchange', sync);
document.addEventListener('webkitfullscreenchange', sync);
sync();
