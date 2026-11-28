export const FACTORY = {
  width: 7000,
  floor: 600,
  spawn: { x: 240, y: 600 },
  helperX: 5700,
  lift: { x: 6180, bottom: 600, top: 280, width: 280, speed: 110 },
  exitX: 6660,
  sections: [
    { x: 0, width: 1180, y: 600 },
    { x: 1180, width: 260, y: 650 },
    { x: 1440, width: 1380, y: 600 },
    { x: 2820, width: 280, y: 650 },
    { x: 3100, width: 1400, y: 600 },
    { x: 4500, width: 240, y: 650 },
    { x: 4740, width: 1340, y: 600 },
    { x: 6300, width: 700, y: 280 }
  ],
  platforms: [
    { x: 1530, width: 160, y: 550 },
    { x: 1700, width: 440, y: 500 },
    { x: 3300, width: 160, y: 550 },
    { x: 3480, width: 440, y: 500 },
    { x: 4900, width: 400, y: 520 }
  ],
  conveyors: [
    { x: 380, width: 620, y: 600, speed: 42 },
    { x: 2240, width: 450, y: 600, speed: -38 },
    { x: 3140, width: 460, y: 600, speed: 38 },
    { x: 4900, width: 400, y: 520, speed: -30 },
    { x: 5120, width: 430, y: 600, speed: 42 }
  ],
  batteries: [
    { id: 'intake', x: 650, y: 480, checkpoint: { x: 300, y: 600 } },
    { id: 'workbench', x: 1880, y: 330, checkpoint: { x: 1900, y: 500 } },
    { id: 'assembly', x: 3230, y: 480, checkpoint: { x: 3160, y: 600 } },
    { id: 'power', x: 3710, y: 330, checkpoint: { x: 3740, y: 500 } },
    { id: 'dispatch', x: 5350, y: 480, checkpoint: { x: 5570, y: 600 } }
  ],
  enemies: [
    { type: 'wheel', x: 1050, y: 600, min: 1010, max: 1140, speed: 40, height: 106 },
    { type: 'bug', x: 2460, y: 600, min: 2320, max: 2710, speed: 30, height: 100 },
    { type: 'drone', x: 3000, y: 302, min: 2930, max: 3240, speed: 38, height: 95 },
    { type: 'turret', x: 4250, y: 600, min: 4250, max: 4250, speed: 0, height: 112 }
  ]
};
