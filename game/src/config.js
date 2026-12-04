// STARWARD — Survey of the Kepler Reach
// Central tuning values for the whole game. Nothing here touches the
// network; every number is a gameplay or presentation constant.

export const GAME = {
  title: 'STARWARD',
  subtitle: 'Survey of the Kepler Reach',
  stationName: 'Haven Station',
  planetsToMap: 7,
  worldRadius: 5200,
  step: 1 / 60,
  maxFrame: 0.25,
};

export const SHIP = {
  radius: 13,
  turnSpeed: 3.4,
  thrust: 260,
  drag: 0.12,
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurn: 5.2,
  hullMax: 100,
  scanRange: 190,
  scanTime: 1.6,
  mineRange: 150,
  dockRange: 120,
};

export const WORLD = {
  asteroidCount: 26,
  oreCount: 14,
  starCount: 420,
  nebulaCount: 9,
};

export const PLANET_NAMES = [
  'Kepler Aurelia',
  'Kepler Brume',
  'Kepler Cinder',
  'Kepler Dune',
  'Kepler Ember',
  'Kepler Frost',
  'Kepler Gale',
];

export const PLANET_COLORS = [
  '#e8b34b',
  '#7fb3d5',
  '#c96a4a',
  '#d9c08a',
  '#e07a5f',
  '#a8c8e8',
  '#8fb573',
];

export const PALETTE = {
  space: '#04081a',
  spaceEdge: '#0a1230',
  star: '#dfe8ff',
  hudPanel: 'rgba(8, 18, 44, 0.78)',
  hudBorder: 'rgba(140, 180, 255, 0.35)',
  hudText: '#d7e4ff',
  hudDim: '#8fa3cc',
  accent: '#ffd166',
  good: '#7ee787',
  warn: '#ffb454',
  bad: '#ff6b6b',
  ship: '#eaf2ff',
  flame: '#ffb454',
  trail: 'rgba(120, 170, 255, 0.55)',
  scanRing: '#7ee0ff',
  ore: '#ffd166',
};

export const SCORE = {
  perPlanet: 400,
  perOre: 60,
  dockBonus: 500,
  timeBonusMax: 800,
  hullBonusPerPoint: 4,
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  scan: ['KeyE', 'KeyX'],
  mine: ['KeyF', 'KeyC'],
  pause: ['KeyP', 'Escape'],
  start: ['Space', 'Enter'],
};
