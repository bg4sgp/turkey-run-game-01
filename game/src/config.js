// Feather Fugitive — tuning constants and the three stage layouts.
// The arena is a fixed logical size; the renderer scales it to the window.

export const ARENA = { width: 960, height: 640 };

export const TURKEY = {
  radius: 15,
  walkSpeed: 205,
  dashSpeed: 390,
  dashSeconds: 0.32,
  dashCost: 34, // energy points per dash
  energyMax: 100,
  energyPerCorn: 26,
  feathers: 3,
  invulnerableSeconds: 1.6,
  stunSeconds: 0.35,
  graceSeconds: 2.0, // after a respawn the farmer cannot catch you
};

export const FARMER = {
  radius: 17,
  catchDistance: 30,
  viewDistance: 250,
  viewHalfAngle: 1.25, // radians either side of facing
  nearSenseDistance: 72, // senses the turkey this close in any direction
  hideSenseDistance: 44, // a hidden turkey is only sensed this close
  loseSightSeconds: 1.6, // keeps chasing this long after losing sight
  searchSeconds: 3.2, // looks around the last seen spot this long
  knifeRange: 270,
  knifeWindupSeconds: 0.5,
  knifeSpeed: 430,
  knifeCooldownSeconds: 2.6,
};

export const SCORING = {
  cornPoints: 50,
  closeCallPoints: 25,
  closeCallDistance: 46,
  stageClearPoints: 300,
  timeBonusPerSecond: 5,
  pixelsPerMeter: 50,
};

export const HEAT_VENT = {
  idleSeconds: 2.4,
  warnSeconds: 0.85,
  blastSeconds: 0.75,
};

// Stage layouts. Obstacles are solid rectangles {x, y, w, h, kind}.
// Hide zones are rectangles where a still turkey breaks the farmer's sight.
// Corn and decor positions are listed as [x, y] points.
export const STAGES = [
  {
    name: 'The Farmyard',
    parSeconds: 45,
    farmerSpeed: { patrol: 88, chase: 172, search: 120 },
    knifeCooldownScale: 1.0,
    ground: 'grass',
    turkeySpawn: { x: 90, y: 320 },
    farmerSpawn: { x: 760, y: 140 },
    gate: { x: 884, y: 268, w: 56, h: 104, label: 'BARN DOOR' },
    patrol: [
      { x: 760, y: 140 },
      { x: 820, y: 480 },
      { x: 480, y: 520 },
      { x: 300, y: 150 },
      { x: 560, y: 300 },
    ],
    obstacles: [
      { x: 250, y: 120, w: 150, h: 22, kind: 'fence' },
      { x: 250, y: 470, w: 150, h: 22, kind: 'fence' },
      { x: 560, y: 90, w: 120, h: 22, kind: 'fence' },
      { x: 640, y: 420, w: 140, h: 22, kind: 'fence' },
      { x: 440, y: 260, w: 64, h: 64, kind: 'haybale' },
      { x: 150, y: 520, w: 58, h: 58, kind: 'crate' },
      { x: 700, y: 250, w: 58, h: 58, kind: 'crate' },
    ],
    hideZones: [
      { x: 120, y: 110, w: 92, h: 66 },
      { x: 470, y: 440, w: 92, h: 66 },
      { x: 760, y: 60, w: 92, h: 66 },
    ],
    heatVents: [],
    corn: [
      [180, 300], [330, 210], [330, 400], [520, 170], [520, 480],
      [660, 340], [800, 180], [830, 540],
    ],
    decor: [
      [90, 90, 'pumpkin'], [880, 90, 'pumpkin'], [420, 560, 'pumpkin'],
      [60, 560, 'stalk'], [900, 580, 'stalk'], [480, 60, 'stalk'],
    ],
  },
  {
    name: 'The Barnyard',
    parSeconds: 55,
    farmerSpeed: { patrol: 96, chase: 186, search: 130 },
    knifeCooldownScale: 0.85,
    ground: 'dirt',
    turkeySpawn: { x: 90, y: 90 },
    farmerSpawn: { x: 480, y: 320 },
    gate: { x: 884, y: 40, w: 56, h: 104, label: 'SIDE GATE' },
    patrol: [
      { x: 480, y: 320 },
      { x: 180, y: 480 },
      { x: 520, y: 120 },
      { x: 820, y: 320 },
      { x: 480, y: 540 },
      { x: 200, y: 200 },
    ],
    obstacles: [
      { x: 220, y: 180, w: 180, h: 22, kind: 'fence' },
      { x: 560, y: 180, w: 180, h: 22, kind: 'fence' },
      { x: 220, y: 430, w: 180, h: 22, kind: 'fence' },
      { x: 560, y: 430, w: 180, h: 22, kind: 'fence' },
      { x: 448, y: 288, w: 64, h: 64, kind: 'haybale' },
      { x: 120, y: 300, w: 58, h: 58, kind: 'crate' },
      { x: 782, y: 300, w: 58, h: 58, kind: 'crate' },
      { x: 300, y: 540, w: 120, h: 30, kind: 'trough' },
      { x: 640, y: 70, w: 120, h: 30, kind: 'trough' },
    ],
    hideZones: [
      { x: 70, y: 500, w: 92, h: 66 },
      { x: 800, y: 500, w: 92, h: 66 },
      { x: 434, y: 60, w: 92, h: 66 },
      { x: 434, y: 500, w: 92, h: 66 },
    ],
    heatVents: [
      { x: 480, y: 210, radius: 58, phase: 0.4, label: 'SMOKER' },
      { x: 480, y: 430, radius: 58, phase: 1.7, label: 'SMOKER' },
    ],
    corn: [
      [160, 140], [480, 90], [820, 140], [160, 320], [330, 320],
      [630, 320], [820, 470], [480, 580], [160, 560], [700, 560],
    ],
    decor: [
      [60, 60, 'pumpkin'], [900, 600, 'pumpkin'], [480, 40, 'stalk'],
      [40, 320, 'stalk'], [920, 320, 'stalk'],
    ],
  },
  {
    name: 'The Kitchen',
    parSeconds: 60,
    farmerSpeed: { patrol: 104, chase: 198, search: 140 },
    knifeCooldownScale: 0.7,
    ground: 'tile',
    turkeySpawn: { x: 870, y: 540 },
    farmerSpawn: { x: 480, y: 320 },
    gate: { x: 20, y: 268, w: 56, h: 104, label: 'BACK DOOR' },
    patrol: [
      { x: 480, y: 320 },
      { x: 180, y: 120 },
      { x: 780, y: 120 },
      { x: 780, y: 520 },
      { x: 180, y: 520 },
      { x: 480, y: 110 },
    ],
    obstacles: [
      { x: 200, y: 150, w: 200, h: 34, kind: 'counter' },
      { x: 560, y: 150, w: 200, h: 34, kind: 'counter' },
      { x: 200, y: 450, w: 200, h: 34, kind: 'counter' },
      { x: 560, y: 450, w: 200, h: 34, kind: 'counter' },
      { x: 448, y: 288, w: 64, h: 64, kind: 'table' },
      { x: 110, y: 290, w: 54, h: 54, kind: 'crate' },
      { x: 796, y: 290, w: 54, h: 54, kind: 'crate' },
    ],
    hideZones: [
      { x: 70, y: 60, w: 92, h: 66 },
      { x: 798, y: 60, w: 92, h: 66 },
      { x: 434, y: 540, w: 92, h: 66 },
    ],
    heatVents: [
      { x: 480, y: 320, radius: 66, phase: 0.2, label: 'OVEN' },
      { x: 300, y: 320, radius: 54, phase: 1.5, label: 'OVEN' },
      { x: 660, y: 320, radius: 54, phase: 2.6, label: 'OVEN' },
    ],
    corn: [
      [140, 140], [480, 70], [820, 140], [140, 320], [820, 320],
      [140, 500], [480, 580], [820, 500], [300, 240], [660, 400],
    ],
    decor: [
      [60, 600, 'pumpkin'], [900, 60, 'pumpkin'],
    ],
  },
];
