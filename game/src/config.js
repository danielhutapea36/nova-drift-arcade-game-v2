// NOVA DRIFT — configuration: every tunable number of the game in one place.
// The arena is a fixed 960x640 neon void. The ship drifts along the bottom,
// ember-shards fall from the top, and the player harvests them for points.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const SHIP = {
  width: 44,
  height: 30,
  y: 576,
  speed: 420,
  accel: 2600,
  fireCooldown: 0.16,
  rapidCooldown: 0.085,
  radius: 15,
};
export const BULLET = { width: 5, height: 16, speed: 640, radius: 5 };
export const ENEMY = {
  // One entry per kind: hit points, base score, size, fall speed range, colour.
  shard:   { hp: 1, score: 100, size: 26, minSpeed: 70,  maxSpeed: 130, colour: '#ff5d8f' },
  weaver:  { hp: 1, score: 150, size: 28, minSpeed: 90,  maxSpeed: 150, colour: '#ffb020' },
  splitter:{ hp: 2, score: 200, size: 40, minSpeed: 55,  maxSpeed: 90,  colour: '#b06bff' },
  mini:    { hp: 1, score: 50,  size: 16, minSpeed: 170, maxSpeed: 240, colour: '#ff7ae0' },
  chaser:  { hp: 1, score: 250, size: 24, minSpeed: 110, maxSpeed: 160, colour: '#35f0ff' },
};
export const PICKUP = { size: 20, fallSpeed: 90, lifeSeconds: 9 };
export const SCORING = {
  grazePoints: 25,
  grazeDistance: 34,
  comboWindowSeconds: 2.5,
  comboMax: 8,
  waveClearBonus: 500,
  pickupDropChance: 0.14,
};
export const WAVES = {
  baseCount: 6,       // enemies in wave 1
  perWave: 3,         // extra enemies each later wave
  baseInterval: 1.15, // seconds between spawns in wave 1
  minInterval: 0.42,  // spawn interval never goes below this
  intervalStep: 0.07, // seconds faster each wave
  // Which kinds may appear from which wave onward.
  unlockWave: { shard: 1, weaver: 2, splitter: 3, chaser: 4, mini: 3 },
};
export const LIVES_START = 3;
export const INVULN_SECONDS = 2.0;
export const POWERUP_SECONDS = { spread: 12, rapid: 10 };
