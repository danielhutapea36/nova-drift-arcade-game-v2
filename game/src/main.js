// NOVA DRIFT — the entry point: the game loop, screen flow and sound hooks.
// Open game/index.html in a desktop browser to play. With ?shot=title|play|
// wave|over&seed=N the page instead stages one deterministic screenshot scene
// and draws a single frame (that is how the entry's screenshots were taken).
import { FIELD, STEP } from './config.js';
import { createInput, KEY_START, KEY_RESTART, KEY_MUTE, KEY_PAUSE } from './input.js';
import { createAudio } from './audio.js';
import {
  World,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER,
  EVENT_SHOOT, EVENT_KILL, EVENT_HIT, EVENT_PICKUP,
  EVENT_GRAZE, EVENT_WAVE_CLEAR, EVENT_OVER,
} from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

const world = new World(seed);
const input = createInput();
input.attach(window);
input.attachMouse(canvas);
const audio = createAudio();
let paused = false;
let lastTime = 0;

/** Play the sounds for one step's events. */
function playEvents(events) {
  if (events & EVENT_SHOOT) audio.shoot();
  if (events & EVENT_KILL) audio.explode();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_GRAZE) audio.graze();
  if (events & EVENT_WAVE_CLEAR) audio.waveClear();
  if (events & EVENT_OVER) audio.gameOver();
}

/** One fixed step of play, with the live input. */
function playStep(dt) {
  input.shipX = world.state.ship.x + 22;
  const events = world.step(dt, input.steer(), input.firing());
  playEvents(events);
  return events;
}

function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000 || STEP);
  lastTime = time;
  const state = world.state;
  if (input.wasPressed(KEY_MUTE)) {
    audio.toggleMute();
    document.getElementById('mute').textContent = audio.muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  }
  if (input.wasPressed(KEY_PAUSE) && state.screen === SCREEN_PLAY) paused = !paused;
  if (input.wasPressed(KEY_START) && state.screen === SCREEN_TITLE) {
    audio.unlock();
    world.startGame();
  }
  if (input.wasPressed(KEY_RESTART) && state.screen === SCREEN_OVER) {
    audio.unlock();
    world.startGame();
  }
  if (input.wasPressed(KEY_START) && state.screen === SCREEN_PLAY) audio.unlock();
  if (!paused) {
    // Fixed steps keep the simulation identical at any frame rate.
    let remaining = dt;
    while (remaining > 0) {
      const stepDt = Math.min(STEP, remaining);
      playStep(stepDt);
      remaining -= stepDt;
    }
  }
  render(ctx, world, paused);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A staged screenshot scene draws one frame and stops.
const shot = params.get('shot');
if (shot !== null) {
  stageShot(shot, world);
  render(ctx, world, false);
  document.title = `NOVA DRIFT — ${shot}`;
} else {
  document.getElementById('mute').addEventListener('click', () => {
    audio.unlock();
    audio.toggleMute();
    document.getElementById('mute').textContent = audio.muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  });
  requestAnimationFrame(frame);
}

// Exposed for play-testing: the world and its state, read-only from outside.
window.__novaDrift = { world, get state() { return world.state; } };
