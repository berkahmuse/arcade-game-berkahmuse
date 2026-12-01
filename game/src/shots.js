// Screenshot scenes behind ?shot=start|play|deliver|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by an autopilot that chases parcels, delivers to the beacon and keeps clear
// of asteroids, so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { EVENT_DELIVERED, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { FIELD, STEP } from './config.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const DELIVER_SECONDS = 40;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const DIRECTIONS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
];

/** Seconds until steering `dir` runs the ship into an asteroid; Infinity when safe. */
function timeToHit(world, dir, horizon) {
  const ship = world.ship;
  const speed = 300;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - ship.radius, Math.max(ship.radius, ship.x + dir.x * speed * t));
    const y = Math.min(FIELD.height - ship.radius, Math.max(ship.radius + 44, ship.y + dir.y * speed * t));
    for (const rock of world.asteroids) {
      if (!rock.active) continue;
      const rx = rock.x + rock.vx * t;
      const ry = rock.y + rock.vy * t;
      const dx = rx - x;
      const dy = ry - y;
      if (dx * dx + dy * dy < (rock.radius + ship.radius + 6) * (rock.radius + ship.radius + 6)) return t;
    }
  }
  return Infinity;
}

/**
 * Steer toward the target (nearest parcel, or the beacon while carrying) but
 * never into an asteroid the lookahead can see. `horizon` is how far ahead it
 * checks: the play pilot looks far and survives; the end pilot looks only a
 * blink ahead, so it is caught out once the belt speeds up.
 */
function autopilot(world, horizon) {
  const ship = world.ship;
  const state = world.state;
  let target = null;
  if (state.carried > 0 && world.beacon.active) {
    target = { x: world.beacon.x, y: world.beacon.y };
  } else {
    let best = null;
    for (const parcel of world.parcels) {
      if (!parcel.active) continue;
      const d = (parcel.x - ship.x) ** 2 + (parcel.y - ship.y) ** 2;
      if (best === null || d < best.d) best = { x: parcel.x, y: parcel.y, d };
    }
    if (best !== null) target = best;
  }
  if (target === null) target = { x: FIELD.width / 2, y: FIELD.height / 2 };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const len = Math.hypot(dx, dy) || 1;
  const want = { x: dx / len, y: dy / len };
  let bestDir = { x: 0, y: 0 };
  let bestScore = -Infinity;
  for (const dir of DIRECTIONS) {
    const safe = timeToHit(world, dir, horizon);
    const toward = dir.x * want.x + dir.y * want.y;
    const score = (safe === Infinity ? 10 : safe) + toward * 2;
    if (score > bestScore) {
      bestScore = score;
      bestDir = dir;
    }
  }
  // Fire the pulse when a rock is close and the pilot is allowed to use it.
  let pulse = false;
  if (horizon > 0.5 && state.pulseCharges > 0) {
    for (const rock of world.asteroids) {
      if (!rock.active) continue;
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.radius + 95) {
        pulse = true;
        break;
      }
    }
  }
  return { steer: bestDir, pulse };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name stages the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'deliver' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.ship.invulnerable = 1;
      world.step(STEP, { x: 0, y: 0 }, false);
    }
    // The title frame is a clean slate: no stray pickup may have scored.
    world.state.score = 0;
    world.state.carried = 0;
    world.state.combo = 0;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const horizon = name === 'end' ? 0.22 : 0.7;
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'deliver' ? DELIVER_SECONDS : PLAY_SECONDS;
  let delivered = false;
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(world, horizon);
    const events = world.step(STEP, move.steer, move.pulse);
    if (events & EVENT_DELIVERED) delivered = true;
    if (name === 'deliver' && delivered) {
      // A few frames past the delivery so the burst is mid-flight.
      for (let j = 0; j < 18; j += 1) {
        const m2 = autopilot(world, horizon);
        world.step(STEP, m2.steer, false);
      }
      break;
    }
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
