import { CITY } from './level-data.js';
import { LevelProgress } from './progress.js';
import { createHero, updateHero } from './hero.js';
import { art, buildCity, makeEnergyTexture, burst } from './city-world.js';

export function createCityScene(Phaser, services) {
  return class CityScene extends Phaser.Scene {
    constructor() { super('City'); }

    preload() {
      this.load.spritesheet('artur', './assets/artur/artur.png', { frameWidth: 384, frameHeight: 448 });
      const keys = ['platform', 'pillar', 'bridge', 'tree', 'lamp', 'crates', 'gear', 'helper', 'car', 'gate', 'door', 'beacon', 'wheel', 'drone', 'bug', 'turret'];
      keys.forEach(key => this.load.image(key, `./assets/city/${key}.png`));
      this.load.json('city-manifest', './assets/city/manifest.json');
      this.load.on('loaderror', file => services.error(`Не удалось загрузить ${file.key}. Обновите страницу.`));
    }

    create() {
      if (services.failed) return;
      this.progress = new LevelProgress(CITY.gears.map(gear => gear.id));
      this.checkpoint = { ...CITY.spawn };
      this.gateOpen = false;
      this.finishing = false;
      this.lastShot = 0;
      this.previousBottom = CITY.floor;
      this.physics.world.setBounds(0, -1200, CITY.width, 2400);
      buildCity(this);
      makeEnergyTexture(this);
      this.shadow = this.add.ellipse(CITY.spawn.x, CITY.floor + 2, 105, 14, 0x153650, 0.22).setDepth(4);
      this.player = createHero(this, CITY.spawn.x, CITY.spawn.y - 2);
      this.physics.add.collider(this.player, this.ground);
      this.createGears();
      this.createEnemies();
      this.createFactoryGate();
      this.beacon = art(this, 'beacon', CITY.spawn.x - 90, CITY.floor, 115, 1);
      this.scale.on('resize', this.resizeView, this);
      this.events.once('shutdown', () => this.scale.off('resize', this.resizeView, this));
      this.resizeView();
      this.ready = true;
      services.ready(this);
      services.hud(this.progress);
      this.events.once('shutdown', () => this.tweens.killAll());
    }

    createGears() {
      this.gears = this.physics.add.group({ allowGravity: false, immovable: true });
      for (const data of CITY.gears) {
        const gear = this.gears.create(data.x, data.y, 'gear').setScale(0.77).setDepth(6);
        gear.body.setCircle(36, 14, 14);
        gear.gearData = data;
        this.tweens.add({ targets: gear, y: data.y - 7, yoyo: true, repeat: -1, duration: 950, ease: 'Sine.easeInOut' });
      }
      this.physics.add.overlap(this.player, this.gears, (_, gear) => {
        if (!this.progress.collect(gear.gearData.id)) return;
        this.checkpoint = { ...gear.gearData.checkpoint };
        this.beacon?.setPosition(this.checkpoint.x - 85, this.checkpoint.y);
        burst(this, gear.x, gear.y);
        this.tweens.killTweensOf(gear);
        gear.disableBody(true, true);
        services.hud(this.progress);
        services.toast(this.progress.count === 5 ? 'Все 5 шестерёнок! Вперёд, к синему роботу!' : `Отлично! Шестерёнки: ${this.progress.count} / 5`);
        this.helperLabel?.setText(`${this.progress.count} / 5`);
      });
    }

    createEnemies() {
      this.enemies = this.physics.add.group({ allowGravity: false, immovable: true });
      for (const data of CITY.enemies) {
        const enemy = this.enemies.create(data.x, data.y, data.type).setOrigin(0.5, 1).setDepth(4);
        enemy.setScale(data.height / enemy.height);
        enemy.body.setSize(enemy.width * 0.74, enemy.height * 0.76).setOffset(enemy.width * 0.13, enemy.height * 0.24);
        enemy.route = data;
        enemy.direction = -1;
        enemy.stunnedUntil = 0;
      }
      this.physics.add.overlap(this.player, this.enemies, (_, enemy) => {
        if (this.time.now < enemy.stunnedUntil || this.finishing) return;
        if (this.player.body.velocity.y > 100 && this.previousBottom < enemy.body.top + 30) {
          enemy.stunnedUntil = this.time.now + 3500;
          enemy.setAlpha(0.38);
          this.player.setVelocityY(-320);
          this.hasJumped = true;
          burst(this, enemy.x, enemy.body.top, 0x9eeeff);
        } else this.takeHit();
      });
      this.projectiles = this.physics.add.group({ allowGravity: false });
      this.physics.add.overlap(this.player, this.projectiles, (_, pulse) => { pulse.destroy(); this.takeHit(); });
    }

    createFactoryGate() {
      this.helper = art(this, 'helper', CITY.helperX, CITY.floor, 210, 4).setAlpha(0.68);
      this.helperLabel = this.add.text(CITY.helperX, CITY.floor - 260, '0 / 5', { fontFamily: 'Trebuchet MS, Arial', fontSize: '24px', fontStyle: 'bold', color: '#fff4b5', backgroundColor: '#153b58', padding: { x: 18, y: 10 } }).setOrigin(0.5).setDepth(8);
      this.door = art(this, 'door', CITY.gateX, CITY.floor - 8, 326, 2);
      art(this, 'gate', CITY.gateX, CITY.floor + 8, 440, 7);
      this.gateBody = this.add.rectangle(CITY.gateX, CITY.floor - 155, 240, 310, 0, 0);
      this.physics.add.existing(this.gateBody, true);
      this.physics.add.collider(this.player, this.gateBody);
    }

    activateHelper() {
      if (!this.progress.activateHelper()) return;
      this.helper.setAlpha(1);
      this.helperLabel.setText('СПАСИБО, АРТУР!').setFontSize(20);
      burst(this, this.helper.x, this.helper.y - 110, 0x83f3ff);
      services.toast('Робот ожил! Ворота фабрики открываются');
      this.tweens.add({ targets: this.helper, y: CITY.floor - 12, yoyo: true, repeat: 2, duration: 200 });
      this.tweens.add({ targets: this.door, y: this.door.y - 340, alpha: 0, duration: 1300, ease: 'Cubic.easeInOut', onComplete: () => {
        this.gateBody.body.enable = false;
        this.gateOpen = true;
        this.helperLabel.setText('ВПЕРЁД! →');
      } });
    }

    takeHit() {
      const result = this.progress.hurt(this.time.now);
      if (result === 'ignored' || this.finishing) return;
      services.hud(this.progress);
      if (result === 'rescue') this.rescue();
      else services.toast('Ничего страшного! Обойди робота или перепрыгни');
    }

    rescue() {
      this.player.body.reset(this.checkpoint.x, this.checkpoint.y - 2);
      this.player.setVelocity(0, 0);
      this.lastGrounded = -Infinity;
      this.wasGrounded = false;
      this.progress.invulnerableUntil = this.time.now + 2300;
      services.control.clear();
      services.toast('Ты в безопасности. Все шестерёнки с тобой!');
      this.resizeView();
    }

    resizeView() {
      if (!this.player) return;
      const { width, height } = this.scale.gameSize;
      const camera = this.cameras.main;
      camera.setZoom(Math.min(width / 620, (height - 60) / 650, 1.1));
      this.visibleWidth = width / camera.zoom;
      const floorScreen = height - (height < 540 ? 128 : 156) - 50 * camera.zoom;
      camera.scrollY = CITY.floor - height / 2 - (floorScreen - height / 2) / camera.zoom;
      camera.scrollX = this.cameraTargetX();
    }

    cameraTargetX() {
      const left = Phaser.Math.Clamp(this.player.x - this.visibleWidth * 0.39, 0, Math.max(0, CITY.width - this.visibleWidth));
      return left + this.visibleWidth / 2 - this.scale.width / 2;
    }

    update(time, delta) {
      if (!this.ready || services.paused || this.finishing) return;
      const now = performance.now();
      updateHero(this, services.control.input, now);
      this.player.setAlpha(this.time.now < this.progress.invulnerableUntil ? (Math.floor(time / 120) % 2 ? 0.4 : 1) : 1);
      if (this.player.y > 950) this.rescue();
      this.updateEnemies(time);
      this.cars.forEach(car => { car.x = ((car.baseX + time * car.trafficSpeed / 1000 + CITY.width + 600) % (CITY.width + 600)) - 100; });
      if (Math.abs(this.player.x - CITY.helperX) < 145) {
        if (this.progress.count === 5) this.activateHelper();
        else if (time > (this.nextHint || 0)) {
          services.toast(`Роботу нужны все шестерёнки: ${this.progress.count} / 5`);
          this.nextHint = time + 6000;
        }
      }
      if (this.gateOpen && this.player.x > CITY.gateX + 82) this.finish();
      const surface = [...CITY.sections, ...CITY.platforms].filter(part => this.player.x > part.x && this.player.x < part.x + part.width && part.y >= this.player.y - 8).sort((a, b) => a.y - b.y)[0];
      const floor = surface?.y || CITY.floor;
      const altitude = Math.max(0, floor - this.player.y);
      this.shadow.setPosition(this.player.x, floor + 2).setScale(1 - Math.min(altitude / 500, 0.45), 1).setAlpha(Math.max(0.07, 0.22 - altitude / 1500));
      const camera = this.cameras.main;
      camera.scrollX = Phaser.Math.Linear(camera.scrollX, this.cameraTargetX(), 1 - Math.exp(-delta / 120));
      services.parallax(camera.worldView.x, camera.zoom);
      this.previousBottom = this.player.body.bottom;
    }

    updateEnemies(time) {
      for (const enemy of this.enemies.getChildren()) {
        const route = enemy.route;
        if (time < enemy.stunnedUntil) { enemy.setVelocityX(0); continue; }
        enemy.setAlpha(1);
        if (enemy.x <= route.min) enemy.direction = 1;
        if (enemy.x >= route.max) enemy.direction = -1;
        enemy.setVelocityX(route.speed * enemy.direction);
        if (route.type !== 'turret') enemy.setFlipX(enemy.direction < 0);
        if (route.type === 'drone') enemy.y = route.y + Math.sin(time / 600) * 15;
        if (route.type === 'turret' && time - this.lastShot > 3400 && Math.abs(this.player.x - enemy.x) < 760 && !this.progress.activated) {
          this.lastShot = time;
          const pulse = this.projectiles.create(enemy.x - 48, CITY.floor - 90, 'energy').setScale(0.75).setDepth(5);
          pulse.body.setCircle(12, 12, 12);
          pulse.setVelocityX(-125);
          pulse.bornAt = time;
        }
      }
      this.projectiles.getChildren().filter(pulse => time - pulse.bornAt > 6000).forEach(pulse => pulse.destroy());
    }

    landingRipple() {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const ring = this.add.ellipse(this.player.x, this.player.y + 1, 80, 12).setStrokeStyle(2, 0xa7e9f4, 0.8).setDepth(4);
      this.tweens.add({ targets: ring, scaleX: 1.65, scaleY: 1.35, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
    }

    finish() {
      this.finishing = true;
      this.player.setVelocity(0, 0);
      this.player.anims.stop();
      services.control.setEnabled(false);
      this.cameras.main.fadeOut(700, 19, 43, 69);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('FactoryArrival', { gears: this.progress.count }));
    }
  };
}
