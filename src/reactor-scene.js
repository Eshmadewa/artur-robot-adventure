import { REACTOR } from './reactor-data.js';
import { LevelProgress } from './progress.js';
import { createHero, updateHero } from './hero.js';
import { art, burst, makeEnergyTexture } from './city-world.js';
import { buildReactor } from './reactor-world.js';

export function createReactorScene(Phaser, services) {
  return class ReactorScene extends Phaser.Scene {
    constructor() { super('Reactor'); }

    preload() {
      if (!this.textures.exists('artur')) this.load.spritesheet('artur', './assets/artur/artur.png', { frameWidth: 384, frameHeight: 448 });
      for (const name of ['cyan', 'amber', 'violet', 'generator', 'console', 'pipe', 'megarobot', 'parade-car']) this.load.image(`r-${name}`, `./assets/reactor/${name}.png`);
      this.load.image('r-deck', './assets/factory/deck.png');
      this.load.image('r-guide', './assets/factory/guide.png');
      this.load.image('r-pillar', './assets/city/pillar.png');
      this.load.image('r-beacon', './assets/city/beacon.png');
      this.load.json('reactor-deck-manifest', './assets/factory/manifest.json');
      this.load.on('loaderror', file => services.error(`Не удалось загрузить ${file.key}. Обновите страницу.`));
    }

    create() {
      if (services.failed) return;
      this.progress = new LevelProgress(REACTOR.cells.map(cell => cell.id));
      this.checkpoint = { ...REACTOR.spawn };
      this.phase = 'explore';
      this.robotAwake = false;
      this.physics.world.setBounds(0, -1200, REACTOR.width, 2400);
      buildReactor(this);
      makeEnergyTexture(this);
      this.megarobot = art(this, 'r-megarobot', REACTOR.robotX, 724, 700, -1).setAlpha(0.38);
      this.shadow = this.add.ellipse(REACTOR.spawn.x, REACTOR.floor + 2, 105, 14, 0x102c46, 0.22).setDepth(4);
      this.player = createHero(this, REACTOR.spawn.x, REACTOR.spawn.y - 2);
      this.physics.add.collider(this.player, this.ground);
      this.createCells();
      this.createGenerator();
      this.beacon = art(this, 'r-beacon', REACTOR.spawn.x - 85, REACTOR.floor, 115, 1);
      this.scale.on('resize', this.resizeView, this);
      this.events.once('shutdown', () => this.scale.off('resize', this.resizeView, this));
      this.resizeView();
      this.ready = true;
      services.ready(this);
      services.hud(this.progress);
    }

    createCells() {
      this.cells = this.physics.add.group({ allowGravity: false, immovable: true });
      for (const data of REACTOR.cells) {
        const cell = this.cells.create(data.x, data.y, `r-${data.id}`).setDepth(6);
        cell.setScale(105 / cell.height);
        cell.body.setSize(cell.width * 0.87, cell.height * 0.87).setOffset(cell.width * 0.065, cell.height * 0.06);
        cell.cellData = data;
        this.tweens.add({ targets: cell, y: data.y - 7, yoyo: true, repeat: -1, duration: 950, ease: 'Sine.easeInOut' });
      }
      this.physics.add.overlap(this.player, this.cells, (_, cell) => {
        if (!this.progress.collect(cell.cellData.id)) return;
        this.checkpoint = { ...cell.cellData.checkpoint };
        this.beacon?.setPosition(this.checkpoint.x - 85, this.checkpoint.y);
        burst(this, cell.x, cell.y, 0xb6faff);
        this.tweens.killTweensOf(cell);
        cell.disableBody(true, true);
        this.generatorLabel?.setText(`${this.progress.count} / 3`);
        this.socketCells?.find(socket => socket.cellId === cell.cellData.id)?.setAlpha(0.7);
        services.hud(this.progress);
        services.toast(this.progress.count === 3 ? 'Вся энергия собрана! Иди к генератору' : `Отлично! Энергия: ${this.progress.count} / 3`);
      });
    }

    createGenerator() {
      this.generator = art(this, 'r-generator', REACTOR.generatorX, REACTOR.floor, 230, 4);
      this.socketCells = REACTOR.cells.map((cell, i) => {
        const sprite = art(this, `r-${cell.id}`, REACTOR.generatorX + (i - 1) * 100, REACTOR.floor - 195, 150, 3).setAlpha(0.18);
        sprite.cellId = cell.id;
        return sprite;
      });
      this.generatorLabel = this.add.text(REACTOR.generatorX, REACTOR.floor - 390, '0 / 3', { fontFamily: 'Trebuchet MS, Arial', fontSize: '25px', fontStyle: 'bold', color: '#fff4b5', backgroundColor: '#153b58', padding: { x: 18, y: 10 } }).setOrigin(0.5).setDepth(8);
    }

    awaken() {
      if (!this.progress.activateHelper()) return;
      this.phase = 'awakening';
      this.player.setVelocity(0, 0);
      this.player.anims.stop();
      this.player.setFrame(0);
      services.control.clear();
      this.resizeView();
      this.generatorLabel.setText('МЕГАРОБОТ ПРОСЫПАЕТСЯ!').setFontSize(21);
      services.toast('Генератор запущен!');
      this.socketCells.forEach((socket, i) => this.tweens.add({ targets: socket, alpha: 1, duration: 400, delay: i * 250 }));
      this.reactorPipes.forEach(pipe => this.tweens.add({ targets: pipe, alpha: 1, duration: 900 }));
      burst(this, REACTOR.generatorX, REACTOR.floor - 150, 0x9ff8ff);
      this.tweens.add({ targets: this.megarobot, alpha: 1, y: 700, duration: 1800, delay: 500, ease: 'Sine.easeInOut' });
      this.time.delayedCall(2300, () => {
        this.robotAwake = true;
        this.generatorLabel.setText('РОБОГОРОД ОЖИВАЕТ!');
        services.toast('Мегаробот проснулся! Молодец, Артур!');
        burst(this, this.megarobot.x, 290, 0xb8faff);
      });
      this.time.delayedCall(5000, () => {
        this.phase = 'complete';
        this.cameras.main.fadeOut(650, 21, 57, 84);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Parade', { cells: this.progress.count, robotAwake: this.robotAwake }));
      });
    }

    resizeView() {
      if (!this.player) return;
      const { width, height } = this.scale.gameSize;
      const camera = this.cameras.main;
      camera.setZoom(this.phase === 'explore' ? Math.min(width / 620, (height - 60) / 650, 1.1) : Math.min(width / 1150, (height - 60) / 800, 1.1));
      this.visibleWidth = width / camera.zoom;
      const floorScreen = height - (height < 540 ? 128 : 156) - 50 * camera.zoom;
      camera.scrollY = REACTOR.floor - height / 2 - (floorScreen - height / 2) / camera.zoom;
      camera.scrollX = this.cameraTargetX();
    }

    cameraTargetX() {
      const focus = this.phase === 'explore' ? this.player.x : REACTOR.generatorX + 260;
      const fraction = this.phase === 'explore' ? 0.39 : 0.5;
      const left = Phaser.Math.Clamp(focus - this.visibleWidth * fraction, 0, Math.max(0, REACTOR.width - this.visibleWidth));
      return left + this.visibleWidth / 2 - this.scale.width / 2;
    }

    update(time, delta) {
      if (!this.ready || services.paused) return;
      if (this.phase === 'explore') {
        updateHero(this, services.control.input, performance.now());
        if (this.player.y > 950) {
          this.player.body.reset(this.checkpoint.x, this.checkpoint.y - 2);
          services.control.clear();
          services.toast('Ты в безопасности. Энергия сохранена!');
        }
        if (Math.abs(this.player.x - REACTOR.generatorX) < 140) {
          if (this.progress.count === 3) this.awaken();
          else if (time > (this.nextHint || 0)) { services.toast(`Генератору нужны три батареи: ${this.progress.count} / 3`); this.nextHint = time + 6000; }
        }
      }
      const surface = [...REACTOR.sections, ...REACTOR.platforms].filter(part => this.player.x > part.x && this.player.x < part.x + part.width && part.y >= this.player.y - 8).sort((a, b) => a.y - b.y)[0];
      const floor = surface?.y || REACTOR.floor;
      this.shadow.setPosition(this.player.x, floor + 2).setAlpha(Math.max(0.07, 0.22 - Math.max(0, floor - this.player.y) / 1500));
      const camera = this.cameras.main;
      camera.scrollX = Phaser.Math.Linear(camera.scrollX, this.cameraTargetX(), 1 - Math.exp(-delta / 160));
      services.parallax(camera.worldView.x, camera.zoom);
    }

    landingRipple() {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const ring = this.add.ellipse(this.player.x, this.player.y + 1, 80, 12).setStrokeStyle(2, 0xa7e9f4, 0.8).setDepth(4);
      this.tweens.add({ targets: ring, scaleX: 1.65, scaleY: 1.35, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
    }
  };
}
