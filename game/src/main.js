// Kurir Komet: boot, fixed-step loop and screens. Keyboard (WASD/arrows) and
// mouse both steer the ship; Space or a click fires the pulse. With ?shot=
// in the URL the game stages one deterministic screenshot scene instead of
// starting the live loop.
import { FIELD, STEP } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import {
  CourierWorld,
  EVENT_DELIVERED,
  EVENT_HIT,
  EVENT_NEAR_MISS,
  EVENT_OVER,
  EVENT_PICKUP,
  EVENT_PULSE,
  EVENT_SHATTER,
  EVENT_WAVE_CLEAR,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, renderGame } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'kurir-komet-best';
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const world = new CourierWorld(makeRng(seed));
const input = createInput(canvas);
const sounds = createSoundBank();

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Best score is a nicety; a blocked storage must never stop the game.
  }
}

world.state.best = loadBest();

let screen = SCREEN_TITLE;
let running = false;
let lastTime = 0;
let accumulator = 0;

function playEventSounds(events) {
  if (events & EVENT_PICKUP) sounds.pickup(world.state.combo);
  if (events & EVENT_DELIVERED) sounds.deliver();
  if (events & EVENT_PULSE) sounds.pulse();
  if (events & EVENT_SHATTER) sounds.shatter();
  if (events & EVENT_HIT) sounds.hit();
  if (events & EVENT_NEAR_MISS) sounds.nearMiss();
  if (events & EVENT_WAVE_CLEAR) sounds.waveClear();
  if (events & EVENT_OVER) sounds.gameOver();
}

function steerFromInput() {
  input.poll();
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  if (x === 0 && y === 0 && input.mouseX !== null && input.mouseY !== null) {
    const dx = input.mouseX - world.ship.x;
    const dy = input.mouseY - world.ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 24) {
      x = dx / dist;
      y = dy / dist;
    }
  }
  return { x, y };
}

function frame(now) {
  if (!running) return;
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  const edges = input.consumeEdges();
  if (screen === SCREEN_TITLE && (edges.start || edges.any)) {
    sounds.unlock();
    world.reset();
    world.state.best = loadBest();
    screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER && edges.restart) {
    sounds.unlock();
    world.reset();
    world.state.best = loadBest();
    screen = SCREEN_PLAY;
  }
  if (screen === SCREEN_PLAY) {
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, steerFromInput(), edges.pulse);
      playEventSounds(events);
      if (events & EVENT_OVER) {
        screen = SCREEN_OVER;
        if (world.state.score > world.state.best) {
          world.state.best = world.state.score;
          saveBest(world.state.best);
        }
        break;
      }
      // Edge presses are single-frame: clear them after the first step.
      edges.pulse = false;
    }
  } else {
    // Title and game-over screens keep the world drifting behind them.
    // The idle ship cannot be hurt while it waits.
    while (accumulator >= STEP) {
      accumulator -= STEP;
      world.ship.invulnerable = 1;
      world.step(STEP, { x: 0, y: 0 }, false);
      if (world.state.over) {
        world.reset();
        world.state.best = loadBest();
      }
    }
  }
  renderGame(ctx, world, screen);
  requestAnimationFrame(frame);
}

const shotName = params.get('shot');
if (shotName !== null) {
  // Screenshot mode: stage the scene synchronously and paint exactly one
  // frame. No loop, no clock: the same seed always paints the same pixels.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  world.state.best = staged.best;
  renderGame(ctx, world, screen);
  document.title = `Kurir Komet — shot ${shotName}`;
} else {
  renderGame(ctx, world, screen);
  running = true;
  lastTime = performance.now();
  requestAnimationFrame(frame);
}
