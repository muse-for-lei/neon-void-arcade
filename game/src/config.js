// NEON VOID — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 520,
  fireInterval: 0.16,
  bulletSpeed: 780,
  invulnerable: 2.0,
  maxLives: 5,
};

export const LIVES = 3;

/** Enemy kinds: patrol drifts straight down, weaver rides a sine wave, elite is armoured and shoots back. */
export const ENEMY = {
  patrol: { radius: 18, hp: 1, speed: 130, score: 100, color: '#ff2d95' },
  weaver: { radius: 16, hp: 1, speed: 170, score: 150, color: '#ff9f1c', sineAmp: 90, sineFreq: 2.2 },
  elite: { radius: 26, hp: 4, speed: 90, score: 400, color: '#b537f2', fireInterval: 1.6 },
  asteroid: { radius: 22, hp: 3, speed: 110, score: 50, color: '#8b93a3' },
};

/** Wave tuning: each wave spawns more ships, faster, with more elites and asteroids. */
export const WAVE = {
  baseCount: 6,
  perWave: 3,
  spawnInterval: 0.9,
  intervalScale: 0.94,
  minInterval: 0.28,
  speedPerWave: 14,
  eliteFromWave: 2,
  asteroidFromWave: 1,
  clearBonus: 250,
};

export const POWERUP = {
  dropChance: 0.16,
  fallSpeed: 130,
  radius: 14,
  doubleTime: 12,
  tripleTime: 10,
  shieldHits: 2,
  /** Combo: kills inside this window raise the multiplier, up to x5. */
  comboWindow: 2.5,
  comboMax: 5,
};

export const PARTICLES = {
  explosion: 26,
  trail: 2,
  max: 420,
};

export const PALETTE = {
  backdropTop: '#05010f',
  backdropBottom: '#12042e',
  nebulaA: '#3b0f66',
  nebulaB: '#0f2a66',
  nebulaC: '#66104a',
  player: '#22e6ff',
  playerCore: '#e8fbff',
  bullet: '#7df9ff',
  enemyBullet: '#ff5c8a',
  text: '#eef6ff',
  muted: '#9fb4d8',
  gold: '#ffd166',
};

export const FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-void.best';
