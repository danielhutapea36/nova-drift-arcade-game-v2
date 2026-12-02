// NOVA DRIFT — the screenshot scenes behind ?shot=title|play|wave|over.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_LIMIT_SECONDS = 180;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;
/** How far ahead the play pilot looks when picking a safe direction. */
const HORIZON_PLAY = 0.7;

/** Seconds until moving in `direction` runs the ship into an enemy. */
function timeToHit(state, direction, horizon) {
  const ship = state.ship;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 44, Math.max(0, ship.x + direction * 420 * t));
    for (const enemy of state.enemies) {
      if (enemy.y + enemy.height < ship.y - 10) continue;
      const ey = enemy.y + enemy.speed * t;
      if (ey + enemy.height > ship.y && ey < ship.y + 30
        && enemy.x < x + 44 + 8 && enemy.x + enemy.width > x - 8) return t;
    }
  }
  return Infinity;
}

/**
 * Steer toward the lowest enemy (so the ship fires under it) while keeping
 * clear of anything about to hit it; fire constantly.
 */
function autopilot(state, horizon) {
  const ship = state.ship;
  let target = null;
  for (const enemy of state.enemies) {
    if (target === null || enemy.y > target.y) target = enemy;
  }
  const aim = target === null ? FIELD.width / 2 : target.x + target.width / 2;
  const centre = ship.x + 22;
  const wanted = aim > centre + 10 ? 1 : aim < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return { steer: best, fire: true };
}

/** How busy a frame looks: enemies matter most, then bullets, then sparks. */
function busyness(state) {
  return state.enemies.length * 3 + state.bullets.length + state.particles.length * 0.25;
}

/**
 * Play the autopilot for up to `seconds`, keeping the busiest frame seen
 * (after the first 5 seconds) and restoring it at the end, so the staged
 * shot shows the game at its liveliest. Returns the events of the last step.
 */
function playBusy(world, seconds, horizon) {
  let best = null;
  let bestScore = -1;
  let lastEvents = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const pilot = autopilot(world.state, horizon);
    lastEvents = world.step(STEP, pilot.steer, pilot.fire);
    if (lastEvents & 64) break;
    if (world.state.time > 5) {
      const score = busyness(world.state);
      if (score > bestScore) {
        bestScore = score;
        best = structuredClone(world.state);
      }
    }
  }
  if (best !== null) world.state = best;
  return lastEvents;
}
function recklessPilot(state) {
  const ship = state.ship;
  const drift = Math.sin(state.time * 0.7) > 0 ? 1 : -1;
  return { steer: ship.x < 60 ? 1 : ship.x > FIELD.width - 110 ? -1 : drift, fire: true };
}

/**
 * Set `world` to the named scene (title, play, wave or over; anything else is
 * title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name === 'play' || name === 'wave' || name === 'over') {
    world.startGame();
  } else {
    world.reset();
    world.state.screen = SCREEN_TITLE;
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, 0, false);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Play up to 40 seconds, keeping the busiest frame the autopilot saw.
    playBusy(world, 40, HORIZON_PLAY);
    return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'wave') {
    // Play until wave 2 starts, then keep playing a little so the frame is
    // busy, and raise the wave banner again for the shot.
    for (let i = 0; i < WAVE_LIMIT_SECONDS / STEP; i += 1) {
      const pilot = autopilot(world.state, HORIZON_PLAY);
      const events = world.step(STEP, pilot.steer, pilot.fire);
      if (events & 64) break;
      if (world.state.wave >= 2) break;
    }
    if (world.state.wave >= 2 && world.state.lives > 0) {
      playBusy(world, 8, HORIZON_PLAY);
      world.state.waveBanner = 2.0;
      world.state.waveBannerText = 'WAVE 2';
    }
    return { screen: SCREEN_PLAY };
  }
  // over: the reckless pilot flies until its lives run out.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const pilot = recklessPilot(world.state);
    if (world.step(STEP, pilot.steer, pilot.fire) & 64) break;
  }
  return { screen: SCREEN_OVER };
}
