// Golden Hook Lagoon — every tuning number, colour and catalogue entry in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The waterline: everything above is sky and dock, everything below is the lake. */
export const WATER_Y = 300;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One fishing day, in seconds of daylight, from golden afternoon to sunset. */
export const DAY_SECONDS = 150;

/** Where the angler stands on the dock, and where the rod tip sits. */
export const ANGLER = { x: 170, y: 268, rodTipX: 216, rodTipY: 214 };

/** Casting: how far the bobber can fly, and how the aim marker moves. */
export const CAST = {
  minX: 300,
  maxX: 1180,
  aimSpeed: 520,
  flightTime: 0.55,
  /** Seconds a fish may take to notice the bobber before it drifts off on its own. */
  nibbleWindow: 6,
  /** Seconds the "!" bite stays open before the fish lets go. */
  biteWindow: 1.1,
};

/** The fight: reeling, tension, distance and stamina. */
export const FIGHT = {
  /** Tension gained per second while the reel is held. */
  reelTension: 34,
  /** Tension lost per second while the reel is released. */
  relaxTension: 46,
  /** Line snaps at this tension. */
  snapTension: 100,
  /** Fish distance gained per second while not reeling (it swims away). */
  escapeRate: 26,
  /** Fish distance closed per second while reeling (before its fight slows it). */
  reelRate: 42,
  /** How fast a hooked fish's stamina drains while it is being reeled. */
  staminaDrain: 9,
};

/** Six species, from the shallows' regulars to the one the old anglers whisper about. */
export const SPECIES = [
  {
    id: 'bluegill',
    name: 'Sunny Bluegill',
    depth: [318, 420],
    speed: [26, 46],
    size: [26, 40],
    weight: [0.2, 0.6],
    value: [4, 9],
    fight: 0.7,
    rarity: 0.30,
    body: '#5aa9e6',
    belly: '#cfe8ff',
    fin: '#2f6fb2',
    blurb: 'A cheerful nibbler of the shallows.',
  },
  {
    id: 'perch',
    name: 'Copper Perch',
    depth: [360, 500],
    speed: [34, 58],
    size: [34, 52],
    weight: [0.4, 1.1],
    value: [8, 16],
    fight: 0.9,
    rarity: 0.26,
    body: '#e08a3c',
    belly: '#ffe3b3',
    fin: '#9c5a1e',
    blurb: 'Striped, stubborn, and worth the wait.',
  },
  {
    id: 'minnow',
    name: 'Silver Minnow',
    depth: [312, 400],
    speed: [70, 110],
    size: [18, 26],
    weight: [0.1, 0.3],
    value: [3, 6],
    fight: 0.5,
    rarity: 0.20,
    body: '#c9d6de',
    belly: '#f4f8fa',
    fin: '#7d97a6',
    blurb: 'Quick as a wink, small as a coin.',
  },
  {
    id: 'catfish',
    name: 'Moss Catfish',
    depth: [520, 640],
    speed: [18, 30],
    size: [58, 84],
    weight: [1.8, 4.2],
    value: [18, 34],
    fight: 1.5,
    rarity: 0.13,
    body: '#6b7f5e',
    belly: '#d8e0c2',
    fin: '#46543c',
    blurb: 'A bottom-dweller that fights like a log.',
  },
  {
    id: 'koi',
    name: 'Golden Koi',
    depth: [380, 560],
    speed: [44, 66],
    size: [46, 64],
    weight: [0.9, 2.4],
    value: [22, 40],
    fight: 1.2,
    rarity: 0.08,
    body: '#f2b705',
    belly: '#fff3c4',
    fin: '#e07b39',
    blurb: 'The lagoon keeps its gold deep.',
  },
  {
    id: 'marlin',
    name: 'Sunset Marlin',
    depth: [480, 620],
    speed: [60, 92],
    size: [84, 112],
    weight: [4.5, 9.0],
    value: [55, 95],
    fight: 2.1,
    rarity: 0.03,
    body: '#7a5fd0',
    belly: '#e6ddff',
    fin: '#4a2f9e',
    blurb: 'Legend says it only bites at dusk.',
  },
];

/** The shop: better rods, better bait, a bigger creel. Bait tiers also unlock deeper fish. */
export const SHOP = [
  {
    id: 'rod-bamboo',
    name: 'Bamboo Rod',
    kind: 'rod',
    price: 0,
    desc: 'The rod you arrived with.',
    castBonus: 0,
    strength: 1.0,
    owned: true,
  },
  {
    id: 'rod-fiberglass',
    name: 'Fiberglass Rod',
    kind: 'rod',
    price: 45,
    desc: 'Casts farther, holds a stronger line.',
    castBonus: 120,
    strength: 1.35,
    owned: false,
  },
  {
    id: 'rod-carbon',
    name: 'Carbon Pro Rod',
    kind: 'rod',
    price: 120,
    desc: 'Feather-light, iron-strong, casts to the far bank.',
    castBonus: 260,
    strength: 1.8,
    owned: false,
  },
  {
    id: 'bait-worm',
    name: 'Garden Worms',
    kind: 'bait',
    price: 0,
    desc: 'Good enough for the shallows.',
    attract: 1.0,
    rareBonus: 0,
    owned: true,
  },
  {
    id: 'bait-cricket',
    name: 'Fat Crickets',
    kind: 'bait',
    price: 30,
    desc: 'Lively bait; fish notice it sooner.',
    attract: 1.6,
    rareBonus: 0.02,
    owned: false,
  },
  {
    id: 'bait-lure',
    name: 'Golden Spinner Lure',
    kind: 'bait',
    price: 80,
    desc: 'Flashes like treasure. Rare fish cannot resist.',
    attract: 2.2,
    rareBonus: 0.07,
    owned: false,
  },
  {
    id: 'creel-big',
    name: 'Wicker Creel',
    kind: 'creel',
    price: 50,
    desc: 'Room for 12 fish instead of 6.',
    capacity: 12,
    owned: false,
  },
];

/** Base creel capacity before the upgrade. */
export const CREEL_BASE = 6;

export const PALETTE = {
  skyTop: '#2b3a67',
  skyMid: '#e8824a',
  skyLow: '#f7c873',
  sun: '#ffd97a',
  sunGlow: 'rgba(255, 201, 92, 0.45)',
  hillFar: '#5a4a72',
  hillNear: '#3d3358',
  tree: '#2c4636',
  dock: '#6e4f2a',
  dockDark: '#54391d',
  dockLight: '#8a6a3c',
  waterTop: '#3f7fa8',
  waterDeep: '#123a5e',
  waterShine: 'rgba(255, 236, 180, 0.35)',
  sand: '#c9a86a',
  rock: '#5d6670',
  weed: '#2f6b4f',
  panel: 'rgba(16, 24, 40, 0.88)',
  panelEdge: '#f2c94c',
  text: '#f5efe0',
  muted: '#b9c2d0',
  gold: '#f2c94c',
  danger: '#e5534b',
  good: '#7ddc8a',
  line: '#e8e0c8',
  bobber: '#e5534b',
  bobberWhite: '#f5f0e0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's earnings are kept between visits (this browser only). */
export const BEST_KEY = 'golden-hook-lagoon.best';
