import { createHero } from './hero.js';
import { art, makeEnergyTexture } from './city-world.js';

const FLOOR = 600;
const WIDTH = 4000;

export function createParadeScene(Phaser, services) {
  return class ParadeScene extends Phaser.Scene {
    constructor() { super('Parade'); }

    preload() {
      for (const name of ['platform', 'pillar', 'tree', 'lamp', 'car', 'helper', 'bridge']) this.load.image(`p-${name}`, `./assets/city/${name}.png`);
      this.load.image('p-yellow-helper', './assets/factory/helper.png');
      this.load.image('p-finished-car', './assets/factory/finished-car.png');
      this.load.json('parade-city-manifest', './assets/city/manifest.json');
      this.load.on('loaderror', file => services.error(`Не удалось загрузить ${file.key}. Обновите страницу.`));
    }

    create(data) {
      this.completedCells = data.cells;
      this.robotAwake = data.robotAwake;
      this.phase = 'walking';
      this.seated = false;
      this.driveTime = 0;
      this.paradeDistance = 0;
      this.celebrationTime = 0;
      this.physics.world.setBounds(0, -1200, WIDTH, 2400);
      const platform = this.cache.json.get('parade-city-manifest').platform;
      this.add.tileSprite(0, FLOOR - platform.surfaceOffset, WIDTH, platform.height, 'p-platform').setOrigin(0, 0).setDepth(2);
      for (let x = 80; x < WIDTH; x += 420) art(this, 'p-pillar', x, FLOOR + 530, 470, 0);
      for (const x of [20, 1350, 2850, 3900]) art(this, 'p-tree', x, FLOOR + 12, 390, 0);
      this.megarobot = art(this, 'r-megarobot', 1880, 720, 650, 0);
      this.add.tileSprite(-1000, 292, WIDTH + 6000, 88, 'p-bridge').setOrigin(0, 0).setScale(0.62).setScrollFactor(0.35, 1).setDepth(-2);
      makeEnergyTexture(this);
      for (const [i, x] of [330, 1030, 1700, 2440, 3160, 3780].entries()) {
        art(this, 'p-lamp', x, FLOOR, 365, 1);
        const light = this.add.image(x - 45, FLOOR - 287, 'energy').setDepth(1).setScale(2).setAlpha(0);
        this.tweens.add({ targets: light, alpha: 0.65, duration: 800, delay: i * 160 });
      }
      this.traffic = [450, 1400, 2450, 3500].map((x, i) => {
        const car = art(this, i % 2 ? 'p-finished-car' : 'p-car', x, 290, 65, -1).setScrollFactor(0.35, 1);
        car.speed = 55 + i * 7;
        return car;
      });
      this.vehicle = this.add.container(700, FLOOR).setDepth(6);
      this.car = this.add.image(0, 0, 'r-parade-car').setOrigin(0.5, 1).setScale(420 / this.textures.get('r-parade-car').getSourceImage().width);
      this.vehicle.add(this.car);
      this.player = createHero(this, 260, FLOOR);
      this.player.body.enable = false;
      this.player.anims.play('walk');
      this.player.setDepth(5);
      this.blueHelper = art(this, 'p-helper', 400, FLOOR, 150, 4);
      this.yellowHelper = art(this, 'p-yellow-helper', 1000, FLOOR, 210, 4);
      this.followingCar = art(this, 'p-finished-car', 150, FLOOR, 145, 4);
      this.confetti = [];
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (let i = 0; i < 46; i++) {
          const piece = this.add.rectangle((i * 89) % WIDTH, -200 + (i * 47) % 650, 7, 4, [0xffd36a, 0x78efff, 0xff9edc][i % 3]).setDepth(8);
          piece.rotation = i * 0.7;
          this.confetti.push(piece);
        }
      }
      this.scale.on('resize', this.resizeView, this);
      this.events.once('shutdown', () => this.scale.off('resize', this.resizeView, this));
      this.events.once('shutdown', () => this.cabinShape?.destroy());
      this.resizeView();
      this.cameras.main.fadeIn(650, 21, 57, 84);
      services.finalStart(this);
      this.ready = true;
    }

    boardCar() {
      this.phase = 'boarding';
      const localX = this.player.x - this.vehicle.x;
      this.player.anims.stop();
      this.player.setFrame(0);
      this.vehicle.addAt(this.player, 0);
      this.player.setPosition(localX, 0);
      // Real occlusion by the car body; the approved face and costume pixels are unchanged.
      this.cabinShape = this.make.graphics({ x: this.vehicle.x, y: FLOOR, add: false });
      this.cabinShape.fillStyle(0xffffff).fillRect(-170, -280, 270, 230);
      this.player.setMask(this.cabinShape.createGeometryMask());
      this.tweens.add({ targets: this.player, x: -8, y: -10, duration: 750, ease: 'Sine.easeInOut', onComplete: () => {
        this.seated = true;
        this.phase = 'driving';
      } });
    }

    resizeView() {
      const { width, height } = this.scale.gameSize;
      const camera = this.cameras.main;
      camera.setZoom(Math.min(width / 620, (height - 60) / 650, 1.1));
      this.visibleWidth = width / camera.zoom;
      const floorScreen = height - (height < 540 ? 128 : 156) - 50 * camera.zoom;
      camera.scrollY = FLOOR - height / 2 - (floorScreen - height / 2) / camera.zoom;
      camera.scrollX = this.cameraTargetX();
    }

    cameraTargetX() {
      const focus = this.phase === 'walking' ? this.player.x : this.vehicle.x;
      const left = Phaser.Math.Clamp(focus - this.visibleWidth * 0.45, 0, WIDTH - this.visibleWidth);
      return left + this.visibleWidth / 2 - this.scale.width / 2;
    }

    update(time, delta) {
      if (!this.ready || services.paused || this.phase === 'finished') return;
      const dt = Math.min(delta, 100);
      this.celebrationTime += dt;
      if (this.phase === 'walking') {
        this.player.x += 228 * dt / 1000;
        if (this.player.x >= this.vehicle.x - 85) this.boardCar();
      } else if (this.phase === 'driving') {
        this.driveTime += dt;
        const distance = 145 * dt / 1000;
        this.vehicle.x += distance;
        this.paradeDistance += distance;
        this.cabinShape.setPosition(this.vehicle.x, FLOOR);
        if (this.driveTime >= 8500) {
          this.phase = 'finished';
          services.victory(this);
        }
      }
      const bob = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.sin(this.celebrationTime / 260) * 3;
      this.blueHelper.setPosition(this.vehicle.x - 300, FLOOR - bob);
      this.yellowHelper.setPosition(this.vehicle.x + 300, FLOOR + bob);
      this.followingCar.x = this.vehicle.x - 560;
      for (const car of this.traffic) {
        car.x += car.speed * dt / 1000;
        if (car.x > WIDTH + 100) car.x = -100;
      }
      for (const piece of this.confetti) {
        piece.y += 48 * dt / 1000;
        piece.x += Math.sin(this.celebrationTime / 800 + piece.rotation) * dt * 0.009;
        if (piece.y > FLOOR - 25) piece.y = -150;
      }
      const camera = this.cameras.main;
      camera.scrollX = Phaser.Math.Linear(camera.scrollX, this.cameraTargetX(), 1 - Math.exp(-delta / 150));
      services.parallax(camera.worldView.x, camera.zoom);
    }
  };
}
