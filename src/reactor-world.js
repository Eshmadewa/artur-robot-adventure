import { REACTOR } from './reactor-data.js';
import { art } from './city-world.js';

export function buildReactor(scene) {
  const deckMeta = scene.cache.json.get('reactor-deck-manifest').deck;
  scene.ground = scene.physics.add.staticGroup();
  const deck = (part, elevated) => {
    scene.add.tileSprite(part.x, part.y - deckMeta.surfaceOffset, part.width, deckMeta.height, 'r-deck').setOrigin(0, 0).setDepth(elevated ? 3 : 2);
    const surface = scene.add.rectangle(part.x + part.width / 2, part.y + 22, part.width, 44, 0, 0);
    scene.physics.add.existing(surface, true);
    if (elevated) {
      surface.body.checkCollision.down = false;
      surface.body.checkCollision.left = false;
      surface.body.checkCollision.right = false;
    }
    scene.ground.add(surface);
    for (let x = part.x + 65; x < part.x + part.width - 30; x += 420) art(scene, 'r-pillar', x, part.y + 530, 470, 0);
  };
  REACTOR.sections.forEach(part => deck(part, false));
  REACTOR.platforms.forEach(part => deck(part, true));
  for (const x of [80, 1250, 2690, 3670, 4990]) art(scene, 'r-guide', x, REACTOR.floor + 40, 520, 0);
  for (const x of [900, 2320, 3420]) art(scene, 'r-console', x, REACTOR.floor, 135, 0);
  scene.reactorPipes = [3620, 3780, 4650, 4800].map((x, i) => {
    const pipe = art(scene, 'r-pipe', x, 520, 160, 0).setAlpha(0.3);
    pipe.setFlipX(i % 2 === 1);
    return pipe;
  });
}
