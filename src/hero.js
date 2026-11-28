// Approved stage-1 artwork, scale, body, gait timing and jump values are preserved.
export const HERO_SCALE = 0.62;

export function createHero(scene, x, y) {
  const player = scene.physics.add.sprite(x, y, 'artur', 0)
    .setOrigin(0.5, 432 / 448).setScale(HERO_SCALE).setDepth(5);
  player.body.setSize(120, 380).setOffset(132, 52);
  player.setCollideWorldBounds(true).setMaxVelocity(240, 900);
  if (!scene.anims.exists('walk')) scene.anims.create({ key: 'walk', frames: [1, 2, 3, 4].map(frame => ({ key: 'artur', frame })), frameRate: 8, repeat: -1 });
  scene.lastGrounded = -Infinity;
  scene.landUntil = 0;
  scene.wasGrounded = false;
  scene.hasJumped = false;
  return player;
}

export function updateHero(scene, input, now) {
  const player = scene.player;
  const grounded = player.body.blocked.down || player.body.touching.down;
  if (grounded) scene.lastGrounded = now;
  if (grounded && !scene.wasGrounded && scene.hasJumped) {
    scene.landUntil = now + 155;
    scene.hasJumped = false;
    scene.landingRipple?.();
  }
  const axis = input.axis;
  player.setVelocityX(axis * 228);
  if (axis) player.setFlipX(axis < 0);
  const jumping = input.takeJump(now, grounded || now - scene.lastGrounded < 110);
  if (jumping) {
    scene.hasJumped = true;
    player.setVelocityY(-585);
    scene.lastGrounded = -Infinity;
    scene.landUntil = 0;
  }
  const pose = frame => { player.anims.stop(); player.setFrame(frame); };
  if (jumping || !grounded) {
    const rising = player.body.velocity.y < -35;
    pose(rising ? 5 : 6);
    scene.motionState = rising ? 'jump' : 'fall';
  } else if (now < scene.landUntil && !axis) {
    pose(7); scene.motionState = 'land';
  } else if (axis) {
    player.anims.play('walk', true);
    scene.motionState = axis > 0 ? 'right' : 'left';
  } else {
    pose(0); scene.motionState = 'idle';
  }
  scene.wasGrounded = grounded && !jumping;
}
