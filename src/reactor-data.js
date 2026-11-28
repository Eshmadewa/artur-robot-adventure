export const REACTOR = {
  width: 5100,
  floor: 600,
  spawn: { x: 240, y: 600 },
  generatorX: 4100,
  robotX: 4470,
  sections: [
    { x: 0, width: 1140, y: 600 },
    { x: 1140, width: 220, y: 650 },
    { x: 1360, width: 1390, y: 600 },
    { x: 2750, width: 230, y: 650 },
    { x: 2980, width: 2120, y: 600 }
  ],
  platforms: [
    { x: 1500, width: 160, y: 550 },
    { x: 1680, width: 420, y: 500 },
    { x: 3380, width: 380, y: 520 }
  ],
  cells: [
    { id: 'cyan', x: 690, y: 480, checkpoint: { x: 760, y: 600 } },
    { id: 'amber', x: 1900, y: 300, checkpoint: { x: 1920, y: 500 } },
    { id: 'violet', x: 3160, y: 480, checkpoint: { x: 3240, y: 600 } }
  ]
};
