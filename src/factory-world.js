import { FACTORY } from './factory-data.js';
import { art } from './city-world.js';

export function buildFactory(scene) {
  const manifest = scene.cache.json.get('factory-manifest');
  scene.ground = scene.physics.add.staticGroup();
  scene.belts = [];
  scene.rotors = [];
  scene.assemblyCars = [];
  scene.cranes = [];
  const deck = (part, elevated) => {
    scene.add.tileSprite(part.x, part.y - manifest.deck.surfaceOffset, part.width, manifest.deck.height, 'f-deck').setOrigin(0, 0).setDepth(elevated ? 3 : 2);
    const body = scene.add.rectangle(part.x + part.width / 2, part.y + 22, part.width, 44, 0, 0);
    scene.physics.add.existing(body, true);
    if (elevated) {
      body.body.checkCollision.down = false;
      body.body.checkCollision.left = false;
      body.body.checkCollision.right = false;
    }
    scene.ground.add(body);
    for (let x = part.x + 60; x < part.x + part.width - 30; x += elevated ? 300 : 420) art(scene, 'f-pillar', x, part.y + 530, 470, 0);
  };
  FACTORY.sections.forEach(part => deck(part, false));
  FACTORY.platforms.forEach(part => deck(part, true));

  for (const belt of FACTORY.conveyors) {
    scene.add.tileSprite(belt.x, belt.y - manifest.belt.surfaceOffset, belt.width, manifest.belt.height, 'f-belt').setOrigin(0, 0).setDepth(3.1).setFlipX(belt.speed < 0);
    const strip = scene.add.tileSprite(belt.x + 12, belt.y - 5, belt.width - 24, 16, 'f-belt-strip').setOrigin(0, 0).setDepth(3.2);
    scene.belts.push({ ...belt, strip });
    for (let x = belt.x + 55; x < belt.x + belt.width - 20; x += 137) {
      const rotor = scene.add.image(x, belt.y + 65, 'f-gear').setScale(0.105).setDepth(3.3);
      scene.rotors.push({ image: rotor, speed: belt.speed / 18000 });
    }
  }

  // Three assembly lines show the same car progressing from chassis to completed body.
  for (const [lineIndex, startX] of [260, 2390, 4570].entries()) {
    const line = { x: startX, width: 1050, y: 292 };
    scene.add.tileSprite(line.x, line.y - 2, line.width / 0.62, 110, 'f-belt').setOrigin(0, 0).setScale(0.62).setDepth(-2);
    for (let i = 0; i < 3; i++) {
      const car = art(scene, 'f-chassis', startX + 130 + i * 330, line.y, 80, -1);
      scene.assemblyCars.push({ car, line, progress: (130 + i * 330) / line.width, stage: -1 });
    }
    const crane = art(scene, 'f-crane', startX + 520, 282, 270, -1);
    scene.cranes.push({ image: crane, baseY: 282, phase: lineIndex });
  }

  for (const x of [80, 1460, 2800, 4370, 5500, 6800]) {
    const gear = scene.add.image(x, x % 3 ? 740 : 330, 'f-gear').setDepth(-1).setScale(0.75 + (x % 5) * 0.1);
    scene.rotors.push({ image: gear, speed: x % 3 ? 0.00018 : -0.0002 });
  }
  for (const x of [120, 1370, 2700, 4030, 5420, 6750]) art(scene, 'f-lamp', x, 110, 220, 0);
  for (const x of [2230, 3270, 5480]) art(scene, 'f-console', x, FACTORY.floor, 135, 0);
}

export function updateFactoryMachinery(scene, delta) {
  const dt = Math.min(delta, 100);
  for (const belt of scene.belts) belt.strip.tilePositionX -= belt.speed * dt / 1000;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) scene.rotors.forEach(rotor => { rotor.image.rotation += dt * rotor.speed; });
  scene.machineryTime += dt;
  for (const crane of scene.cranes) crane.image.y = crane.baseY + (reducedMotion ? 0 : Math.sin(scene.machineryTime / 900 + crane.phase) * 15);
  for (const assembly of scene.assemblyCars) {
    assembly.progress = (assembly.progress + dt * 0.000045) % 1;
    const stage = Math.min(2, Math.floor(assembly.progress * 3));
    if (stage !== assembly.stage) {
      assembly.car.setTexture(['f-chassis', 'f-partial-car', 'f-finished-car'][stage]);
      assembly.car.setScale(95 / assembly.car.height);
      assembly.stage = stage;
    }
    assembly.car.x = assembly.line.x + assembly.progress * assembly.line.width;
  }
}
