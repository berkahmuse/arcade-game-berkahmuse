// Entity factories and per-frame motion: the courier ship, drifting asteroids,
// glowing parcels, the delivery beacon, sparks and floating score popups.
// Factories only build plain objects; the world owns the rules.
import { ASTEROID, BEACON, FIELD, PARCEL, SHIP } from './config.js';
import { pickFrom, pickRange } from './random.js';

export const KIND_ASTEROID = 'asteroid';
export const KIND_PARCEL = 'parcel';

const ASTEROID_SHADES = ['#8d7d6b', '#a08b74', '#7a6a58', '#b09a80'];
const ASTEROID_CRATERS = 3;

export function createShip() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: SHIP.radius,
    invulnerable: 0,
    trail: 0,
  };
}

export function createAsteroid(rng, wave, edge) {
  const radius = pickRange(rng, ASTEROID.minRadius, ASTEROID.maxRadius);
  const speed = ASTEROID.baseSpeed + wave * ASTEROID.speedPerWave + rng() * 30;
  const side = edge ?? Math.floor(rng() * 4);
  let x = 0;
  let y = 0;
  let angle = 0;
  if (side === 0) {
    x = pickRange(rng, 0, FIELD.width);
    y = -radius - 4;
    angle = pickRange(rng, Math.PI * 0.15, Math.PI * 0.85);
  } else if (side === 1) {
    x = FIELD.width + radius + 4;
    y = pickRange(rng, 0, FIELD.height);
    angle = pickRange(rng, Math.PI * 0.65, Math.PI * 1.35);
  } else if (side === 2) {
    x = pickRange(rng, 0, FIELD.width);
    y = FIELD.height + radius + 4;
    angle = pickRange(rng, Math.PI * 1.15, Math.PI * 1.85);
  } else {
    x = -radius - 4;
    y = pickRange(rng, 0, FIELD.height);
    angle = pickRange(rng, -Math.PI * 0.35, Math.PI * 0.35);
  }
  const points = [];
  const corners = 9;
  for (let i = 0; i < corners; i += 1) {
    points.push(pickRange(rng, 0.72, 1.08));
  }
  return {
    kind: KIND_ASTEROID,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    rotation: pickRange(rng, 0, Math.PI * 2),
    spin: pickRange(rng, -0.9, 0.9),
    shade: pickFrom(rng, ASTEROID_SHADES),
    points,
    craters: Array.from({ length: ASTEROID_CRATERS }, () => ({
      a: pickRange(rng, 0, Math.PI * 2),
      d: pickRange(rng, 0.15, 0.55),
      r: pickRange(rng, 0.1, 0.22),
    })),
    nearMissed: false,
    active: true,
  };
}

export function createParcel(rng) {
  return {
    kind: KIND_PARCEL,
    x: pickRange(rng, 70, FIELD.width - 70),
    y: pickRange(rng, 90, FIELD.height - 70),
    radius: PARCEL.radius,
    bobPhase: pickRange(rng, 0, Math.PI * 2),
    age: 0,
    active: true,
  };
}

export function createBeacon(rng, avoidX, avoidY) {
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 12; tries += 1) {
    x = pickRange(rng, 90, FIELD.width - 90);
    y = pickRange(rng, 100, FIELD.height - 90);
    const dx = x - avoidX;
    const dy = y - avoidY;
    if (dx * dx + dy * dy > 240 * 240) break;
  }
  return { x, y, radius: BEACON.radius, pulse: 0, active: true };
}

export function createParticle(rng, x, y, color, speed, life, size) {
  const angle = pickRange(rng, 0, Math.PI * 2);
  const v = pickRange(rng, speed * 0.3, speed);
  return {
    x,
    y,
    vx: Math.cos(angle) * v,
    vy: Math.sin(angle) * v,
    color,
    life,
    maxLife: life,
    size: size ?? pickRange(rng, 2, 4.5),
  };
}

export function createPopup(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

export function moveAsteroid(asteroid, dt) {
  asteroid.x += asteroid.vx * dt;
  asteroid.y += asteroid.vy * dt;
  asteroid.rotation += asteroid.spin * dt;
  const m = asteroid.radius + 60;
  if (asteroid.x < -m || asteroid.x > FIELD.width + m || asteroid.y < -m || asteroid.y > FIELD.height + m) {
    asteroid.active = false;
  }
}

export function moveParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 0.98;
  particle.vy *= 0.98;
  particle.life -= dt;
}

export function movePopup(popup, dt) {
  popup.y -= 34 * dt;
  popup.life -= dt;
}
