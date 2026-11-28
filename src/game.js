import { bindControls } from './controls.js';
import { createCityScene } from './city-scene.js';
import { createFactoryScene } from './factory-scene.js';
import { createReactorScene } from './reactor-scene.js';
import { createParadeScene } from './parade-scene.js';
import { createHero } from './hero.js';
import { art } from './city-world.js';

const $ = id => document.getElementById(id);
const control = bindControls();
const music = $('level-music');
music.volume = 0.32;
let activeScene;
let game;
let started = false;
let manualPause = false;
let hiddenPause = document.hidden;
let arrival = false;
let failed = false;
let toastTimer;
let currentLevel = 'City';
const cityIntroTitle = document.querySelector('#intro h1').innerHTML;
const cityIntroText = document.querySelector('#intro p').innerHTML;
const nextLevelButton = document.createElement('button');
nextLevelButton.id = 'next-level';
nextLevelButton.className = 'primary-button';
nextLevelButton.textContent = 'НА ФАБРИКУ →';
nextLevelButton.hidden = true;
nextLevelButton.style.display = 'block';
nextLevelButton.style.margin = '0 auto 20px';
$('replay').before(nextLevelButton);
const victoryOverlay = document.createElement('div');
victoryOverlay.id = 'victory-overlay';
victoryOverlay.className = 'screen-overlay';
victoryOverlay.hidden = true;
victoryOverlay.setAttribute('role', 'dialog');
victoryOverlay.setAttribute('aria-label', 'Артур спас Робогород');
victoryOverlay.innerHTML = '<div class="menu-card"><span class="eyebrow">БОЛЬШОЕ РОБОПРИКЛЮЧЕНИЕ</span><h2>МОЛОДЕЦ, АРТУР!</h2><p style="color:#ffdc74;font-weight:bold">ТЫ СПАС РОБОГОРОД!</p><button id="play-again" class="primary-button">ИГРАТЬ СНОВА</button></div>';
$('game-shell').append(victoryOverlay);

function setLevelUI(level) {
  currentLevel = level;
  const factory = level === 'Factory';
  const reactor = level === 'Reactor';
  const title = reactor ? 'Пробуждение Мегаробота' : factory ? 'Фабрика весёлых роботов' : 'Город потерянных шестерёнок';
  document.title = `Артур · ${title}`;
  $('game-shell').setAttribute('aria-label', `Артур. ${title}`);
  const picture = reactor ? './assets/reactor/hall.webp' : factory ? './assets/factory/factory.webp' : './assets/city/city.webp';
  document.querySelectorAll('#backdrop img').forEach(image => { image.src = picture; });
  const counter = document.querySelector('.gear-counter');
  counter.setAttribute('aria-label', reactor ? 'Собрано энергетических батарей' : factory ? 'Собрано батареек' : 'Собрано шестерёнок');
  counter.querySelector('img').src = reactor ? './assets/reactor/cyan.png' : factory ? './assets/factory/battery.png' : './assets/city/gear.png';
  counter.querySelector('img').alt = reactor ? 'Энергетические батареи' : factory ? 'Батарейки' : 'Шестерёнки';
  document.querySelector('#intro h1').innerHTML = reactor ? 'Пробуждение<br /><em>Мегаробота</em>' : factory ? 'Фабрика<br /><em>весёлых роботов</em>' : cityIntroTitle;
  document.querySelector('#intro p').innerHTML = reactor ? 'Найди 3 энергетические батареи<br />и пробуди доброго Мегаробота!' : factory ? 'Найди 5 энергетических батареек<br />и помоги жёлтому роботу запустить лифт!' : cityIntroText;
  const source = reactor ? './assets/audio/artur_level3_megarobot_heroic_new.mp3' : factory ? './assets/audio/artur_level2_factory_new.mp3' : './assets/audio/artur_level1_robocity_new.mp3';
  if (music.getAttribute('src') !== source) { music.pause(); music.src = source; music.load(); }
}

const services = {
  control,
  get failed() { return failed; },
  get paused() { return manualPause || hiddenPause || !started || arrival || failed; },
  error(message) {
    failed = true;
    $('loading').hidden = true;
    $('intro').hidden = true;
    $('error-message').textContent = message;
    $('error-overlay').hidden = false;
    syncPause();
  },
  ready(scene) {
    activeScene = scene;
    setLevelUI(scene.scene.key);
    victoryOverlay.hidden = true;
    document.querySelector('.controls').hidden = false;
    document.querySelector('.hud-left').style.visibility = '';
    $('loading').hidden = true;
    $('intro').hidden = started;
    $('game').querySelector('canvas')?.setAttribute('aria-label', `${currentLevel === 'Reactor' ? 'Пробуждение Мегаробота' : currentLevel === 'Factory' ? 'Фабрика весёлых роботов' : 'Город потерянных шестерёнок'}. Стрелки — движение, пробел — прыжок.`);
    syncPause();
  },
  hud(progress) {
    $('gear-count').innerHTML = `${progress.count} <small>/ ${currentLevel === 'Reactor' ? 3 : 5}</small>`;
    $('hearts').setAttribute('aria-label', `Сердечки: ${progress.hearts} из 3`);
    [...$('hearts').children].forEach((heart, index) => heart.classList.toggle('empty', index >= progress.hearts));
  },
  toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200);
  },
  parallax(x, zoom) { $('backdrop').style.transform = `translateX(${-Math.max(0, x) * zoom * 0.16}px)`; },
  arrived(scene) {
    activeScene = scene;
    arrival = true;
    const factory = scene.scene.key === 'ReactorArrival';
    currentLevel = factory ? 'Factory' : 'City';
    document.querySelector('#arrival .eyebrow').textContent = factory ? 'ФАБРИКА ВЕСЁЛЫХ РОБОТОВ' : 'ГОРОД ПОТЕРЯННЫХ ШЕСТЕРЁНОК';
    document.querySelector('#arrival p').innerHTML = factory ? 'Все батарейки найдены.<br />Ты запустил фабрику!' : 'Все шестерёнки найдены.<br />Ты открыл фабрику!';
    document.querySelector('#arrival .next-destination strong').textContent = factory ? 'Пробуждение Мегаробота' : 'Фабрика весёлых роботов';
    nextLevelButton.textContent = factory ? 'К МЕГАРОБОТУ →' : 'НА ФАБРИКУ →';
    nextLevelButton.hidden = false;
    $('arrival').hidden = false;
    $('toast').hidden = true;
    $('pause').disabled = true;
    syncPause();
    $('replay').focus();
  },
  finalStart(scene) {
    activeScene = scene;
    control.clear();
    control.setEnabled(false);
    $('toast').hidden = true;
    document.querySelector('.controls').hidden = true;
    document.querySelector('.hud-left').style.visibility = 'hidden';
    document.querySelectorAll('#backdrop img').forEach(image => { image.src = './assets/city/city.webp'; });
    $('game').querySelector('canvas')?.setAttribute('aria-label', 'Праздничный парад. Артур едет в машинке по ожившему Робогороду.');
    syncPause();
  },
  victory(scene) {
    activeScene = scene;
    arrival = true;
    manualPause = false;
    $('toast').hidden = true;
    $('pause').disabled = true;
    victoryOverlay.hidden = false;
    syncPause();
    $('play-again').focus();
  }
};

function playMusic() {
  if (started && !services.paused && !music.muted) music.play().catch(() => {});
}

function syncPause() {
  control.setEnabled(!services.paused);
  if (activeScene?.physics) {
    activeScene.physics[services.paused ? 'pause' : 'resume']();
    activeScene.tweens[services.paused ? 'pauseAll' : 'resumeAll']();
    activeScene.time.paused = services.paused;
    activeScene.player?.anims[services.paused ? 'pause' : 'resume']();
  }
  $('pause-overlay').hidden = !manualPause;
  $('pause').setAttribute('aria-label', manualPause ? 'Продолжить игру' : 'Пауза');
  if (services.paused) music.pause();
  else playMusic();
}

$('play').addEventListener('click', () => { started = true; $('intro').hidden = true; syncPause(); });
$('pause').addEventListener('click', () => {
  if (!started || arrival) return;
  manualPause = !manualPause;
  syncPause();
  if (manualPause) $('resume').focus();
});
$('resume').addEventListener('click', () => { manualPause = false; syncPause(); $('pause').focus(); });
$('reload').addEventListener('click', () => location.reload());
$('music-toggle').addEventListener('click', () => {
  music.muted = !music.muted;
  $('music-toggle').textContent = `Музыка: ${music.muted ? 'выключена' : 'включена'}`;
});

function restart() {
  if (!game) return;
  manualPause = false;
  arrival = false;
  started = true;
  $('arrival').hidden = true;
  $('pause-overlay').hidden = true;
  $('pause').disabled = false;
  $('toast').hidden = true;
  victoryOverlay.hidden = true;
  music.currentTime = 0;
  control.clear();
  game.scene.stop('FactoryArrival');
  game.scene.stop('ReactorArrival');
  game.scene.stop('Factory');
  game.scene.stop('City');
  game.scene.stop('Reactor');
  game.scene.stop('Parade');
  game.scene.start(currentLevel);
}
$('restart').addEventListener('click', restart);
$('replay').addEventListener('click', restart);
$('play-again').addEventListener('click', () => { currentLevel = 'City'; restart(); });
nextLevelButton.addEventListener('click', () => {
  const target = currentLevel === 'Factory' ? 'Reactor' : 'Factory';
  arrival = false;
  manualPause = false;
  started = true;
  $('arrival').hidden = true;
  $('pause').disabled = false;
  $('loading').hidden = false;
  document.querySelector('#loading p').textContent = target === 'Reactor' ? 'Открываем зал Мегаробота…' : 'Запускаем фабрику…';
  control.clear();
  game.scene.stop('FactoryArrival');
  game.scene.stop('ReactorArrival');
  game.scene.start(target);
});
window.addEventListener('keydown', event => {
  if (event.code === 'Escape' && started && !arrival && !failed) { manualPause = !manualPause; syncPause(); }
});
document.addEventListener('visibilitychange', () => { hiddenPause = document.hidden; syncPause(); });
window.addEventListener('blur', () => { hiddenPause = true; syncPause(); });
window.addEventListener('focus', () => { hiddenPause = document.hidden; syncPause(); });
window.addEventListener('pointerdown', playMusic);
window.addEventListener('keydown', playMusic);

function createGame() {
  if (!window.Phaser) { services.error('Не удалось загрузить игровой движок. Обновите страницу.'); return; }
  const Phaser = window.Phaser;
  class FactoryArrival extends Phaser.Scene {
    constructor() { super('FactoryArrival'); }
    create(data) {
      this.enteredWithGears = data.gears;
      const { width, height } = this.scale.gameSize;
      const camera = this.cameras.main;
      const zoom = Math.min(width / 620, (height - 60) / 650, 1.1);
      camera.setZoom(zoom);
      camera.scrollX = 450 - width / 2;
      camera.scrollY = 600 - height / 2 - (height / 2 - 150) / zoom;
      this.add.tileSprite(450, 600, 1500, 140, 'platform').setOrigin(0.5, 0);
      art(this, 'gate', 650, 608, 440, 7);
      art(this, 'helper', 250, 600, 210, 4);
      this.player = createHero(this, 435, 600);
      this.player.body.setAllowGravity(false);
      this.cameras.main.fadeIn(600, 19, 43, 69);
      this.time.delayedCall(650, () => services.arrived(this));
    }
  }
  class ReactorArrival extends Phaser.Scene {
    constructor() { super('ReactorArrival'); }
    create(data) {
      this.enteredWithBatteries = data.batteries;
      this.arrivalLiftY = data.liftY;
      this.physics.world.setBounds(0, -1200, 1600, 2400);
      const { width, height } = this.scale.gameSize;
      const camera = this.cameras.main;
      const zoom = Math.min(width / 620, (height - 60) / 650, 1.1);
      camera.setZoom(zoom);
      camera.scrollX = 450 - width / 2;
      camera.scrollY = 600 - height / 2 - (height / 2 - 150) / zoom;
      this.add.tileSprite(450, 592, 1500, 132, 'f-deck').setOrigin(0.5, 0);
      art(this, 'f-gate', 700, 608, 440, 7);
      art(this, 'f-guide', 250, 680, 530, 1);
      this.player = createHero(this, 435, 600);
      this.player.body.setAllowGravity(false);
      this.cameras.main.fadeIn(600, 19, 43, 69);
      this.time.delayedCall(650, () => services.arrived(this));
    }
  }
  const CityScene = createCityScene(Phaser, services);
  const FactoryScene = createFactoryScene(Phaser, services);
  const ReactorScene = createReactorScene(Phaser, services);
  const ParadeScene = createParadeScene(Phaser, services);
  const directLevel = new URLSearchParams(location.search).get('level');
  const playableScenes = directLevel === '3' ? [ReactorScene, CityScene, FactoryScene] : directLevel === '2' ? [FactoryScene, CityScene, ReactorScene] : [CityScene, FactoryScene, ReactorScene];
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    transparent: true,
    banner: false,
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 1300 }, debug: false } },
    audio: { noAudio: true },
    input: { keyboard: false },
    render: { antialias: true, roundPixels: false, powerPreference: 'low-power' },
    scene: [...playableScenes, FactoryArrival, ReactorArrival, ParadeScene]
  });
  // Mobile dynamic viewport changes can precede Phaser's window-resize polling.
  const viewportObserver = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (game.isBooted && (game.scale.width !== width || game.scale.height !== height)) {
      game.scale.setParentSize(width, height);
    }
  });
  viewportObserver.observe($('game'));
  game.events.once('destroy', () => viewportObserver.disconnect());
  window.arturGame = game;
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', createGame, { once: true });
else createGame();
