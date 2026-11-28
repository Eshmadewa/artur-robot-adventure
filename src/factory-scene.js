import { FACTORY } from './factory-data.js';
import { FactoryLift } from './factory-lift.js';
import { LevelProgress } from './progress.js';
import { createHero, updateHero } from './hero.js';
import { art, makeEnergyTexture, burst } from './city-world.js';
import { buildFactory, updateFactoryMachinery } from './factory-world.js';

export function createFactoryScene(Phaser, services) {
  return class FactoryScene extends Phaser.Scene {
    constructor() { super('Factory'); }

    preload() {
      if (!this.textures.exists('artur')) this.load.spritesheet('artur', './assets/artur/artur.png', { frameWidth: 384, frameHeight: 448 });
      for (const name of ['belt', 'belt-strip', 'deck', 'guide', 'gear', 'crane', 'lamp', 'battery', 'helper', 'chassis', 'partial-car', 'finished-car', 'console']) {
        this.load.image(`f-${name}`, `./assets/factory/${name}.png`);
      }
      for (const name of ['pillar', 'beacon', 'wheel', 'bug', 'drone', 'turret', 'door', 'gate']) this.load.image(`f-${name}`, `./assets/city/${name}.png`);
      this.load.json('factory-manifest', './assets/factory/manifest.json');
      this.load.on('loaderror', file => services.error(`Не удалось загрузить ${file.key}. Обновите страницу.`));
    }

    create() {
      if (services.failed) return;
      this.progress = new LevelProgress(FACTORY.batteries.map(item => item.id));
      this.checkpoint = { ...FACTORY.spawn };
      this.lift = new FactoryLift(FACTORY.lift);
      this.finishing = false;
      this.riding = false;
      this.doorOpen = false;
      this.lastShot = 0;
      this.previousBottom = FACTORY.floor;
      this.machineryTime = 0;
      this.physics.world.setBounds(0, -1200, FACTORY.width, 2400);
      buildFactory(this);
      makeEnergyTexture(this);
      this.shadow = this.add.ellipse(FACTORY.spawn.x, FACTORY.floor + 2, 105, 14, 0x152636, 0.25).setDepth(4);
      this.player = createHero(this, FACTORY.spawn.x, FACTORY.spawn.y - 2);
      this.physics.add.collider(this.player, this.ground);
      this.createBatteries();
      this.createEnemies();
      this.createHelperAndLift();
      this.beacon = art(this, 'f-beacon', FACTORY.spawn.x - 90, FACTORY.floor, 115, 1);
      this.scale.on('resize', this.resizeView, this);
      this.events.once('shutdown', () => this.scale.off('resize', this.resizeView, this));
      this.resizeView();
      this.ready = true;
      services.ready(this);
      services.hud(this.progress);
    }

    createBatteries() {
      this.batteries = this.physics.add.group({ allowGravity: false, immovable: true });
      for (const data of FACTORY.batteries) {
        const item = this.batteries.create(data.x, data.y, 'f-battery').setScale(0.8).setDepth(6);
        item.body.setSize(item.width * 0.9, item.height * 0.87).setOffset(item.width * 0.05, item.height * 0.06);
        item.itemData = data;
        this.tweens.add({ targets: item, y: data.y - 7, yoyo: true, repeat: -1, duration: 950, ease: 'Sine.easeInOut' });
      }
      this.physics.add.overlap(this.player, this.batteries, (_, item) => {
        if (!this.progress.collect(item.itemData.id)) return;
        this.checkpoint = { ...item.itemData.checkpoint };
        this.beacon?.setPosition(this.checkpoint.x - 85, this.checkpoint.y);
        burst(this, item.x, item.y, 0xa0f5ff);
        this.tweens.killTweensOf(item);
        item.disableBody(true, true);
        services.hud(this.progress);
        this.helperLabel?.setText(`${this.progress.count} / 5`);
        services.toast(this.progress.count === 5 ? 'Все батарейки! Вперёд, к жёлтому роботу!' : `Есть энергия! Батарейки: ${this.progress.count} / 5`);
      });
    }

    createEnemies() {
      this.enemies = this.physics.add.group({ allowGravity: false, immovable: true });
      for (const data of FACTORY.enemies) {
        const enemy = this.enemies.create(data.x, data.y, `f-${data.type}`).setOrigin(0.5, 1).setDepth(4);
        enemy.setScale(data.height / enemy.height);
        enemy.body.setSize(enemy.width * 0.74, enemy.height * 0.76).setOffset(enemy.width * 0.13, enemy.height * 0.24);
        enemy.route = data;
        enemy.direction = -1;
        enemy.stunnedUntil = 0;
      }
      this.physics.add.overlap(this.player, this.enemies, (_, enemy) => {
        if (this.time.now < enemy.stunnedUntil || this.finishing || this.riding) return;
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

    createHelperAndLift() {
      this.helper = art(this, 'f-helper', FACTORY.helperX, FACTORY.floor, 355, 4).setAlpha(0.64);
      art(this, 'f-console', FACTORY.helperX + 190, FACTORY.floor, 155, 1);
      this.helperLabel = this.add.text(FACTORY.helperX, FACTORY.floor - 395, '0 / 5', { fontFamily: 'Trebuchet MS, Arial', fontSize: '25px', fontStyle: 'bold', color: '#fff4b5', backgroundColor: '#153b58', padding: { x: 18, y: 10 } }).setOrigin(0.5).setDepth(8);
      for (const x of [this.lift.x - 150, this.lift.x + 150]) art(this, 'f-guide', x, FACTORY.floor + 90, 530, 1);
      this.liftSprite = this.add.image(this.lift.x, this.lift.y, 'f-deck').setOrigin(0.5, 0).setScale(310 / 512).setDepth(4);
      this.liftBody = this.add.rectangle(this.lift.x, this.lift.y + 20, this.lift.width, 40, 0, 0);
      this.physics.add.existing(this.liftBody);
      this.liftBody.body.setAllowGravity(false).setImmovable(true);
      this.physics.add.collider(this.player, this.liftBody);
      this.liftDoor = art(this, 'f-door', this.lift.x, FACTORY.floor, 310, 3);
      this.liftBarrier = this.add.rectangle(this.lift.x, FACTORY.floor - 155, 220, 310, 0, 0);
      this.physics.add.existing(this.liftBarrier, true);
      this.physics.add.collider(this.player, this.liftBarrier);
      art(this, 'f-gate', 6740, FACTORY.lift.top + 8, 440, 7);
      this.add.text(6590, FACTORY.lift.top - 280, 'К МЕГАРОБОТУ →', { fontFamily: 'Trebuchet MS, Arial', fontSize: '23px', fontStyle: 'bold', color: '#fff4b5', backgroundColor: '#173c55', padding: { x: 14, y: 9 } }).setOrigin(0.5).setDepth(8);
      this.updateLiftArt();
    }

    activateHelper() {
      if (!this.progress.activateHelper()) return;
      this.helper.setAlpha(1);
      this.helperLabel.setText('ЛИФТ ГОТОВ! →');
      burst(this, this.helper.x, this.helper.y - 190, 0x87efff);
      this.lift.arm(this.progress);
      this.projectiles.clear(true, true);
      services.toast('Робот запустился! Иди на лифт справа');
      this.tweens.add({ targets: this.helper, y: FACTORY.floor - 10, yoyo: true, repeat: 2, duration: 220 });
      this.tweens.add({ targets: this.liftDoor, y: this.liftDoor.y - 320, alpha: 0, duration: 1200, ease: 'Cubic.easeInOut', onComplete: () => {
        this.liftBarrier.body.enable = false;
        this.doorOpen = true;
      } });
    }

    updateLiftArt() {
      const offset = this.cache.json.get('factory-manifest').deck.surfaceOffset * this.liftSprite.scaleY;
      this.liftSprite.setPosition(this.lift.x, this.lift.y - offset);
      this.liftBody.body.reset(this.lift.x, this.lift.y + 20);
    }

    updateLift(delta) {
      const grounded = this.player.body.blocked.down || this.player.body.touching.down;
      if (this.doorOpen && this.lift.board(this.player.x, this.player.body.bottom, grounded)) {
        this.riding = true;
        this.passengerX = Phaser.Math.Clamp(this.player.x, this.lift.x - 100, this.lift.x + 100);
        this.player.setVelocity(0, 0);
        this.player.body.setAllowGravity(false);
        this.player.anims.stop();
        this.player.setFrame(0);
        services.control.clear();
        services.toast('Поехали наверх!');
      }
      this.lift.step(Math.min(delta, 100));
      this.updateLiftArt();
      if (this.riding) {
        this.player.body.reset(this.passengerX, this.lift.y);
        // Arcade reset omits the approved sprite's custom body offset; sync it before rendering.
        this.player.body.updateFromGameObject();
        this.player.body.prev.copy(this.player.body.position);
        this.player.body.prevFrame.copy(this.player.body.position);
        this.shadow.setVisible(false);
        if (this.lift.status === 'arrived') {
          this.riding = false;
          this.player.body.setAllowGravity(true);
          this.lastGrounded = -Infinity;
          this.wasGrounded = false;
          this.shadow.setVisible(true);
          services.control.clear();
          services.toast('Ты наверху! Вперёд, к Мегароботу');
        }
      }
    }

    takeHit() {
      if (this.finishing || this.riding) return;
      const result = this.progress.hurt(this.time.now);
      if (result === 'ignored') return;
      services.hud(this.progress);
      if (result === 'rescue') this.rescue();
      else services.toast('Всё хорошо! Робота можно перепрыгнуть');
    }

    rescue() {
      this.player.body.reset(this.checkpoint.x, this.checkpoint.y - 2);
      this.player.setVelocity(0, 0);
      this.lastGrounded = -Infinity;
      this.wasGrounded = false;
      this.progress.invulnerableUntil = this.time.now + 2300;
      services.control.clear();
      services.toast('Ты в безопасности. Батарейки сохранены!');
      this.resizeView();
    }

    viewScrollY() {
      const { height } = this.scale.gameSize;
      const zoom = this.cameras.main.zoom;
      const focusY = this.riding || this.lift.status === 'arrived' ? this.lift.y : FACTORY.floor;
      const floorScreen = height - (height < 540 ? 128 : 156) - 50 * zoom;
      return focusY - height / 2 - (floorScreen - height / 2) / zoom;
    }

    resizeView() {
      if (!this.player) return;
      const { width, height } = this.scale.gameSize;
      const camera = this.cameras.main;
      camera.setZoom(Math.min(width / 620, (height - 60) / 650, 1.1));
      this.visibleWidth = width / camera.zoom;
      camera.scrollX = this.cameraTargetX();
      camera.scrollY = this.viewScrollY();
    }

    cameraTargetX() {
      const left = Phaser.Math.Clamp(this.player.x - this.visibleWidth * 0.39, 0, Math.max(0, FACTORY.width - this.visibleWidth));
      return left + this.visibleWidth / 2 - this.scale.width / 2;
    }

    update(time, delta) {
      if (!this.ready || services.paused || this.finishing) return;
      if (!this.riding) {
        updateHero(this, services.control.input, performance.now());
        if (this.player.body.blocked.down || this.player.body.touching.down) {
          const belt = FACTORY.conveyors.find(part => this.player.x > part.x && this.player.x < part.x + part.width && Math.abs(this.player.body.bottom - part.y) < 8);
          if (belt) this.player.body.velocity.x += belt.speed;
        }
      }
      this.updateLift(delta);
      updateFactoryMachinery(this, delta);
      this.updateEnemies(time);
      this.player.setAlpha(this.time.now < this.progress.invulnerableUntil ? (Math.floor(time / 120) % 2 ? 0.4 : 1) : 1);
      if (this.player.y > 950) this.rescue();
      if (Math.abs(this.player.x - FACTORY.helperX) < 165) {
        if (this.progress.count === 5) this.activateHelper();
        else if (time > (this.nextHint || 0)) {
          services.toast(`Жёлтому роботу нужны батарейки: ${this.progress.count} / 5`);
          this.nextHint = time + 6000;
        }
      }
      if (this.lift.status === 'arrived' && this.player.x > FACTORY.exitX) this.finish();
      const surface = [...FACTORY.sections, ...FACTORY.platforms, { x: this.lift.x - this.lift.width / 2, width: this.lift.width, y: this.lift.y }].filter(part => this.player.x > part.x && this.player.x < part.x + part.width && part.y >= this.player.y - 8).sort((a, b) => a.y - b.y)[0];
      const floor = surface?.y || FACTORY.floor;
      const altitude = Math.max(0, floor - this.player.y);
      this.shadow.setPosition(this.player.x, floor + 2).setScale(1 - Math.min(altitude / 500, 0.45), 1).setAlpha(Math.max(0.07, 0.22 - altitude / 1500));
      const camera = this.cameras.main;
      const smoothing = 1 - Math.exp(-delta / 120);
      camera.scrollX = Phaser.Math.Linear(camera.scrollX, this.cameraTargetX(), smoothing);
      camera.scrollY = Phaser.Math.Linear(camera.scrollY, this.viewScrollY(), smoothing);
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
        if (route.type === 'turret' && time - this.lastShot > 3600 && Math.abs(this.player.x - enemy.x) < 760 && !this.progress.activated) {
          this.lastShot = time;
          const pulse = this.projectiles.create(enemy.x - 48, FACTORY.floor - 90, 'energy').setScale(0.75).setDepth(5);
          pulse.body.setCircle(12, 12, 12);
          pulse.setVelocityX(-120);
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
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('ReactorArrival', { batteries: this.progress.count, liftY: this.lift.y }));
    }
  };
}
