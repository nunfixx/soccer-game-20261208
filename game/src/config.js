// config.js — every tunable number for Street Soccer, in one place.
// Canvas is a fixed logical size; the page scales it to the window.
export const VIEW = { width: 1280, height: 800 };

// The pitch sits inside the stands; the scoreboard bar lives above it.
export const PITCH = {
  x: 64,
  y: 104,
  width: 1152,
  height: 636,
  goalDepth: 30,
  goalMouth: 190,
};

export const MATCH = {
  durationSeconds: 180, // a 3-minute match
  playersPerTeam: 5,
  goalPauseSeconds: 2.6, // celebration freeze after a goal
  restartPauseSeconds: 1.4, // dead-ball pause before a throw-in / kick resumes
};

// Teams: invented names, never a real club.
export const TEAMS = [
  {
    id: 'foxes',
    name: 'EMBER FOXES',
    short: 'FOX',
    home: true, // attacks to the right
    kit: '#ff5533',
    kitDark: '#c22e12',
    trim: '#ffd23e',
    socks: '#7a1d08',
  },
  {
    id: 'sharks',
    name: 'AZURE SHARKS',
    short: 'SHK',
    home: false, // attacks to the left
    kit: '#2e7dff',
    kitDark: '#1448b8',
    trim: '#7ee7ff',
    socks: '#0a2a66',
  },
];

export const BALL = {
  radius: 9,
  friction: 0.55, // velocity kept per second (exponential damping)
  bounce: 0.55, // restitution off a wall or post
  maxSpeed: 900,
  shootPower: 640,
  passPower: 430,
  dribblePush: 260,
};

export const PLAYER = {
  radius: 16,
  baseSpeed: 172,
  sprintSpeed: 238,
  aiSpeed: 158,
  gkSpeed: 150,
  kickRange: 30,
  staminaMax: 100,
  sprintDrain: 26, // per second while sprinting
  staminaRegen: 14, // per second while not sprinting
  tiredBelow: 18, // sprint blocked under this stamina
};

// Formation slots as fractions of the pitch (x across, y down), from each
// team's own attacking perspective: x = 0 is its own goal line.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.22, y: 0.24 },
  { role: 'DF', x: 0.22, y: 0.76 },
  { role: 'MF', x: 0.45, y: 0.5 },
  { role: 'FW', x: 0.66, y: 0.5 },
];

// Crowd palettes for the stands, drawn as rows of tiny spectators.
export const CROWD_COLORS = [
  '#ffdd55', '#ff8866', '#66ccff', '#ffffff', '#ff66aa',
  '#88ff88', '#ffaa00', '#cc88ff', '#eeeeee', '#66ffcc',
];
