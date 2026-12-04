// STARWARD: Survey of the Kepler Reach — tuning, palette and the star system.
// Every number the rules use lives here, so balancing the game means editing
// this one file and nothing else.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const BEST_KEY = 'starward-best-score';

// The survey ship: thrust, steering, braking, and what thrust costs in fuel.
export const SHIP = {
  accel: 165,
  accelMk2: 235,
  turnRate: 3.6,
  brake: 240,
  maxSpeed: 310,
  radius: 13,
  fuelCapacity: 100,
  fuelCapacityMk2: 165,
  fuelBurn: 1.55,
  hull: 100,
  hullMk2: 150,
  invulnerable: 1.4,
};

// Charting a world or an anomaly: how close, and how long to hold the key.
export const SCAN = { range: 280, rangeMk2: 400, seconds: 2.6, secondsMk2: 1.3 };

// Crystal mining, and what Haven Station sells to a docked ship.
export const MINE = { range: 64, seconds: 1.0, ore: 6 };
export const UPGRADES = [
  { key: '1', id: 'engine', name: 'Engine Mk II', cost: 25, line: '+40% thrust, higher top speed' },
  { key: '2', id: 'tank', name: 'Tank Mk II', cost: 20, line: '+65 fuel capacity' },
  { key: '3', id: 'scanner', name: 'Scanner Mk II', cost: 20, line: 'Scan 2x faster, +40% range' },
  { key: '4', id: 'plating', name: 'Hull Plating', cost: 25, line: '+50 max hull, patched to full' },
];
export const REPAIR_COST = 5;
export const REPAIR_AMOUNT = 50;
export const DOCK_RANGE = 110;
export const DOCK_SPEED = 70;
export const SCOOP_RANGE = 190;
export const SCOOP_RATE = 16;
export const SALVAGE_ORE = 3;

// The expedition: chart every world, then bring the survey home to the station.
export const MISSION = {
  worlds: 7,
  timeBonusSeconds: 1200,
  planetScore: 100,
  anomalyScore: 150,
  oreScore: 5,
  dataScore: 10,
};

export const PALETTE = {
  spaceTop: '#050914',
  spaceBottom: '#0b1030',
  nebulaA: '#1c2a5e',
  nebulaB: '#3a1c5e',
  nebulaC: '#0e3a4a',
  star: '#ffd9a0',
  starCore: '#fff3d0',
  text: '#dce8ff',
  muted: '#8fa3c8',
  dim: '#5a6c92',
  gold: '#ffc857',
  cyan: '#6ee7ff',
  green: '#7dffa8',
  red: '#ff6b6b',
  panel: 'rgba(8, 14, 32, 0.88)',
  panelLine: 'rgba(110, 231, 255, 0.35)',
  hudBack: 'rgba(6, 10, 24, 0.72)',
  fuel: '#ffb347',
  hull: '#7dffa8',
  data: '#6ee7ff',
  ore: '#ffc857',
};

export const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

// The seven worlds of the Kepler Reach. Each entry gives the orbit, the size,
// the colours, the survey data it yields, and the line the expedition log
// records once the world is charted.
export const WORLDS = [
  {
    id: 'veyra', name: 'Veyra', kind: 'Ember World',
    orbit: 520, angle: 0.6, size: 34,
    color: '#e8632c', dark: '#7a2c12', glow: '#ff9a5c',
    data: 12, blurb: 'Ember world — rivers of cooling lava, iron-rich crust.',
  },
  {
    id: 'thalassa', name: 'Thalassa', kind: 'Ocean World',
    orbit: 850, angle: 2.4, size: 42,
    color: '#2f8fd0', dark: '#123f63', glow: '#7cc4ff',
    data: 16, blurb: 'Ocean world — one sea, no land, and ruins under the waves.',
  },
  {
    id: 'kestrel', name: 'Kestrel', kind: 'Desert World',
    orbit: 1150, angle: 4.4, size: 38,
    color: '#d9a05b', dark: '#7a5426', glow: '#f2cd8f',
    data: 12, blurb: 'Desert world — dune seas hide old survey beacons.',
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'Gas Giant',
    orbit: 1500, angle: 1.2, size: 64,
    color: '#c98a4b', dark: '#6e4423', glow: '#f0b070',
    data: 14, blurb: 'Gas giant — scoop hydrogen from its upper clouds.',
  },
  {
    id: 'sable', name: 'Sable', kind: 'Ice World',
    orbit: 1850, angle: 3.5, size: 36,
    color: '#a8d8e8', dark: '#4a7a8c', glow: '#d8f2ff',
    data: 14, blurb: 'Ice world — crystal fields glint beneath the frost.',
  },
  {
    id: 'orinth', name: 'Orinth', kind: 'Jungle World',
    orbit: 2150, angle: 5.5, size: 46,
    color: '#4fae5f', dark: '#1e5c2e', glow: '#9be8a8',
    data: 18, blurb: 'Jungle world — life signs everywhere, canopy unbroken.',
  },
  {
    id: 'nyx', name: 'Nyx', kind: 'Veiled World',
    orbit: 2600, angle: 0.2, size: 40,
    color: '#8a6fd0', dark: '#3a2a6e', glow: '#c4a8ff',
    data: 20, blurb: 'Veiled world — something answers the scanner here.',
  },
];

export const STATION = { name: 'Haven Station', orbit: 700, size: 26, angle: 3.9 };

export const ANOMALIES = [
  { id: 'meridian', name: 'Derelict Freighter', title: 'SS Meridian', orbit: 980, angle: 1.9, data: 10, blurb: 'Derelict freighter SS Meridian — crew log recovered.' },
  { id: 'beacon', name: 'Alien Beacon', title: 'The Choir Beacon', orbit: 1420, angle: 5.0, data: 12, blurb: 'Alien beacon — it sings in prime numbers.' },
  { id: 'comet', name: 'Comet K-77', title: 'Comet K-77', orbit: 2050, angle: 2.8, data: 8, blurb: 'Comet K-77 — ancient ice, older than the Reach.' },
  { id: 'blackbox', name: 'Black Box', title: 'Surveyor-9 Black Box', orbit: 2450, angle: 4.1, data: 12, blurb: 'Black box of the lost Surveyor-9 — the last entry is a warning.' },
];

export const BELTS = [
  { orbit: 1010, width: 130, rocks: 52 },
  { orbit: 1980, width: 150, rocks: 58 },
];
export const NODE_COUNT = 14;
export const SALVAGE_COUNT = 10;
export const STAR_COUNT = 260;
