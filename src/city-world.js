import { CITY } from './level-data.js';

export function art(scene, key, x, y, height, depth = 1) {
  const image = scene.add.image(x, y, key).setOrigin(0.5, 1).setDepth(depth);
  return image.setScale(height / image.height);
}

export function buildCity(scene) {
  const manifest = scene.cache.json.get('city-manifest');
  scene.ground = scene.physics.add.staticGroup();
  const deck = (part, elevated) => {
    const key = part.kind || 'platform';
    scene.add.tileSprite(part.x, part.y - manifest[key].surfaceOffset, part.width, manifest[key].height, key).setOrigin(0, 0).setDepth(elevated ? 3 : 2);
    const body = scene.add.rectangle(part.x + part.width / 2, part.y + 22, part.width, 44, 0, 0);
    scene.physics.add.existing(body, true);
    if (elevated) {
      body.body.checkCollision.down = false;
      body.body.checkCollision.left = false;
      body.body.checkCollision.right = false;
    }
    scene.ground.add(body);
    const spacing = elevated ? 300 : 420;
    for (let x = part.x + 65; x < part.x + part.width - 30; x += spacing) {
      art(scene, 'pillar', x, part.y + 530, 470, elevated ? 1 : 0);
    }
  };
  CITY.sections.forEach(part => deck(part, false));
  CITY.platforms.forEach(part => deck(part, true));

  for (const x of [30, 1320, 2510, 2880, 4430, 5370, 6370]) art(scene, 'tree', x, CITY.floor + 12, 390 + (x % 3) * 35, 0);
  for (const x of [350, 1010, 2020, 3290, 4110, 4590, 5510]) art(scene, 'lamp', x, CITY.floor, 365, 0);
  for (const x of [980, 2350, 3160, 4530, 5380, 6320]) art(scene, 'crates', x, CITY.floor - 5, 90, 0);

  // A separate rear road and independently moving traffic, behind the playable foreground.
  const road = scene.add.tileSprite(-1000, 292, CITY.width + 6000, 88, 'bridge').setOrigin(0, 0).setScale(0.62).setScrollFactor(0.32, 1).setDepth(-3).setAlpha(0.83);
  scene.cars = [430, 1500, 2800, 4100].map((x, i) => {
    const car = art(scene, 'car', x, 296, 66, -2).setScrollFactor(0.32, 1);
    car.baseX = x;
    car.trafficSpeed = i % 2 ? -47 : 61;
    car.setFlipX(i % 2 === 1);
    return car;
  });
  scene.rearRoad = road;
}

export function makeEnergyTexture(scene) {
  if (scene.textures.exists('energy')) return;
  const texture = scene.textures.createCanvas('energy', 48, 48);
  const ctx = texture.context;
  const glow = ctx.createRadialGradient(24, 24, 1, 24, 24, 23);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.2, '#b5fbff');
  glow.addColorStop(0.45, '#37d9ff');
  glow.addColorStop(1, '#19bfff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 48, 48);
  texture.refresh();
}

export function burst(scene, x, y, color = 0xffdc72) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const dot = scene.add.circle(x, y, 4, color).setDepth(9);
    scene.tweens.add({ targets: dot, x: x + Math.cos(angle) * 65, y: y + Math.sin(angle) * 65, alpha: 0, scale: 0.2, duration: 450, onComplete: () => dot.destroy() });
  }
}
