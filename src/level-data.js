export const CITY = {
  width: 6400,
  floor: 600,
  spawn: { x: 240, y: 600 },
  helperX: 5660,
  gateX: 6050,
  sections: [
    { x: 0, width: 1120, y: 600, kind: 'platform' },
    { x: 1120, width: 180, y: 650, kind: 'bridge' },
    { x: 1300, width: 1280, y: 600, kind: 'platform' },
    { x: 2580, width: 180, y: 650, kind: 'bridge' },
    { x: 2760, width: 1460, y: 600, kind: 'platform' },
    { x: 4220, width: 180, y: 650, kind: 'bridge' },
    { x: 4400, width: 2000, y: 600, kind: 'platform' }
  ],
  platforms: [
    { x: 1380, width: 170, y: 550 },
    { x: 1550, width: 390, y: 500 },
    { x: 3380, width: 170, y: 550 },
    { x: 3550, width: 390, y: 500 },
    { x: 4650, width: 330, y: 520 }
  ],
  gears: [
    { id: 'square', x: 610, y: 485, checkpoint: { x: 620, y: 600 } },
    { id: 'garden', x: 1740, y: 330, checkpoint: { x: 1740, y: 500 } },
    { id: 'avenue', x: 3040, y: 485, checkpoint: { x: 2990, y: 600 } },
    { id: 'skywalk', x: 3740, y: 330, checkpoint: { x: 3740, y: 500 } },
    { id: 'factory', x: 5120, y: 485, checkpoint: { x: 5120, y: 600 } }
  ],
  enemies: [
    { type: 'wheel', x: 880, y: 600, min: 780, max: 1020, speed: 48, height: 106 },
    { type: 'bug', x: 2180, y: 600, min: 2060, max: 2420, speed: 32, height: 100 },
    { type: 'drone', x: 3210, y: 302, min: 3130, max: 3370, speed: 40, height: 95 },
    { type: 'turret', x: 4070, y: 600, min: 4070, max: 4070, speed: 0, height: 112 }
  ]
};
