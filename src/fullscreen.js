const shell = document.getElementById('game-shell');
const button = document.getElementById('fullscreen');
const nativeActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
let pending = false;
let targetNative = false;
let wasNative = false;
let nativeBlocked = false;
let requestTimer;
let attempt = 0;

function api() {
  const standard = typeof shell.requestFullscreen === 'function';
  return {
    enter: standard ? shell.requestFullscreen : shell.webkitRequestFullscreen || shell.webkitRequestFullScreen,
    exit: document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen,
    allowed: (standard ? document.fullscreenEnabled : document.webkitFullscreenEnabled) !== false
  };
}
function resizeViewport() {
  const viewport = window.visualViewport;
  const native = nativeActive();
  shell.style.setProperty('--game-visible-width', Math.round(native ? innerWidth : viewport?.width || innerWidth) + 'px');
  shell.style.setProperty('--game-visible-height', Math.round(native ? innerHeight : viewport?.height || innerHeight) + 'px');
  shell.style.setProperty('--game-visible-top', Math.round(native ? 0 : viewport?.offsetTop || 0) + 'px');
  shell.style.setProperty('--game-visible-left', Math.round(native ? 0 : viewport?.offsetLeft || 0) + 'px');
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}
function finishRequest() { clearTimeout(requestTimer); pending = false; }
function sync() {
  const native = nativeActive();
  if (native) shell.classList.add('immersive');
  else if (wasNative) shell.classList.remove('immersive');
  wasNative = native;
  if (pending && native === targetNative) finishRequest();
  const support = api();
  const canRequest = typeof support.enter === 'function' && support.allowed && !nativeBlocked;
  const viewportMode = shell.classList.contains('immersive');
  button.setAttribute('aria-pressed', String(native || (!canRequest && viewportMode)));
  button.setAttribute('aria-busy', String(pending));
  button.setAttribute('aria-label', native ? 'Выйти из полноэкранного режима' : canRequest ? 'На весь экран' : viewportMode ? 'Свернуть игровое поле' : 'Развернуть игровое поле');
  button.title = button.getAttribute('aria-label');
  shell.dataset.screenMode = native ? 'native' : viewportMode ? 'viewport' : 'window';
  resizeViewport();
}
function useViewport() {
  finishRequest();
  nativeBlocked = true;
  shell.classList.add('immersive');
  sync();
}
button.addEventListener('click', () => {
  if (pending) return;
  const support = api();
  const entering = !nativeActive();
  if (entering && (typeof support.enter !== 'function' || !support.allowed || nativeBlocked)) {
    shell.classList.toggle('immersive');
    sync();
    return;
  }
  if (!entering && typeof support.exit !== 'function') { finishRequest(); sync(); return; }
  const requestId = ++attempt;
  pending = true;
  targetNative = entering;
  button.setAttribute('aria-busy', 'true');
  requestTimer = setTimeout(() => {
    if (requestId !== attempt) return;
    if (nativeActive() !== entering) useViewport();
    else { finishRequest(); sync(); }
  }, 1800);
  try {
    // Preserve the user gesture and support WebKit methods that return void.
    const request = entering ? support.enter.call(shell) : support.exit.call(document);
    if (request?.then) request.then(() => { if (requestId === attempt) sync(); }, () => { if (requestId === attempt) useViewport(); });
    else sync();
  } catch { useViewport(); }
});
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, sync);
for (const type of ['fullscreenerror', 'webkitfullscreenerror']) document.addEventListener(type, () => { if (pending) useViewport(); });
// As in Olivia: the child starts playing directly in the expanded browser area.
document.getElementById('play').addEventListener('click', () => { shell.classList.add('immersive'); sync(); });
window.visualViewport?.addEventListener('resize', resizeViewport);
window.visualViewport?.addEventListener('scroll', resizeViewport);
window.addEventListener('orientationchange', resizeViewport);
sync();
