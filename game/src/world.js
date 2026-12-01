// CourierWorld: the whole game state and its rules, stepped at a fixed rate.
// Collect parcels, carry them to the beacon, dodge the asteroids. Delivering
// fills the wave quota; clearing a wave pays a bonus and turns the belt up.
// A hit costs a life and the parcels being carried. Score pays for risk:
// near misses and shattering asteroids with the pulse both add points.
import {
  ASTEROID,
  BEACON,
  COMBO_MAX,
  COMBO_WINDOW_SECONDS,
  FIELD,
  LIVES_START,
  NEAR_MISS_POINTS,
  NEAR_MISS_RANGE,
  PARCEL,
  PULSE,
  SHIP,
  STEP,
  deliveriesForWave,
} from './config.js';
import {
  createAsteroid,
  createBeacon,
  createParcel,
  createParticle,
  createPopup,
  createShip,
  moveAsteroid,
  moveParticle,
  movePopup,
} from './entities.js';
import { pickRange } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_DELIVERED = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE_CLEAR = 8;
export const EVENT_OVER = 16;
export const EVENT_PULSE = 32;
export const EVENT_SHATTER = 64;
export const EVENT_NEAR_MISS = 128;

export class CourierWorld {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    const rng = this.rng;
    this.state = {
      score: 0,
      best: 0,
      lives: LIVES_START,
      wave: 1,
      delivered: 0,
      carried: 0,
      combo: 0,
      comboTimer: 0,
      pulseCharges: PULSE.maxCharges,
      pulseCooldown: 0,
      time: 0,
      over: false,
      waveClearTimer: 0,
      banner: '',
    };
    this.ship = createShip();
    this.asteroids = [];
    this.parcels = [];
    this.particles = [];
    this.popups = [];
    this.beacon = createBeacon(rng, this.ship.x, this.ship.y);
    this.asteroidTimer = 0.5;
    this.parcelTimer = 0.2;
    this.stars = Array.from({ length: 90 }, () => ({
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      r: pickRange(rng, 0.6, 2.1),
      twinkle: pickRange(rng, 0, Math.PI * 2),
      speed: pickRange(rng, 0.2, 1),
    }));
    this.spawnAsteroids(ASTEROID.baseCount);
    this.spawnParcel();
  }

  spawnAsteroids(count) {
    for (let i = 0; i < count; i += 1) {
      this.asteroids.push(createAsteroid(this.rng, this.state.wave));
    }
  }

  spawnParcel() {
    if (this.parcels.filter((p) => p.active).length >= PARCEL.maxOnField) return;
    this.parcels.push(createParcel(this.rng));
  }

  burst(x, y, color, count, speed, life) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push(createParticle(this.rng, x, y, color, speed, life));
    }
  }

  addPopup(x, y, text, color) {
    this.popups.push(createPopup(x, y, text, color));
  }

  thrustShip(dirX, dirY, dt) {
    const ship = this.ship;
    const len = Math.hypot(dirX, dirY);
    if (len < 0.01) return;
    const nx = dirX / len;
    const ny = dirY / len;
    ship.vx += nx * SHIP.thrust * dt;
    ship.vy += ny * SHIP.thrust * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    const targetAngle = Math.atan2(ny, nx);
    let diff = targetAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, SHIP.turnRate * dt);
  }

  firePulse() {
    const state = this.state;
    if (state.pulseCharges <= 0 || state.pulseCooldown > 0 || state.over) return EVENT_NONE;
    state.pulseCharges -= 1;
    state.pulseCooldown = PULSE.cooldownSeconds;
    const ship = this.ship;
    let shattered = 0;
    for (const rock of this.asteroids) {
      if (!rock.active) continue;
      const dx = rock.x - ship.x;
      const dy = rock.y - ship.y;
      const reach = PULSE.radius + rock.radius;
      if (dx * dx + dy * dy <= reach * reach) {
        rock.active = false;
        shattered += 1;
        this.burst(rock.x, rock.y, '#ffb347', 10, 160, 0.6);
      }
    }
    this.burst(ship.x, ship.y, '#7df9ff', 18, 260, 0.5);
    if (shattered > 0) {
      const points = shattered * PULSE.shatterPoints;
      state.score += points;
      this.addPopup(ship.x, ship.y - 30, `+${points}`, '#7df9ff');
      return EVENT_PULSE | EVENT_SHATTER;
    }
    return EVENT_PULSE;
  }

  loseLife(rock) {
    const state = this.state;
    state.lives -= 1;
    state.carried = 0;
    state.combo = 0;
    state.comboTimer = 0;
    const ship = this.ship;
    this.burst(ship.x, ship.y, '#ff5a5a', 26, 240, 0.9);
    this.burst(ship.x, ship.y, '#ffd166', 14, 180, 0.7);
    ship.invulnerable = SHIP.invulnerableSeconds;
    ship.vx = 0;
    ship.vy = 0;
    // Shove the belt away from the wreck so the next second is readable.
    for (const other of this.asteroids) {
      if (!other.active || other === rock) continue;
      const dx = other.x - ship.x;
      const dy = other.y - ship.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 170) {
        other.vx += (dx / d) * 120;
        other.vy += (dy / d) * 120;
      }
    }
    if (rock) rock.active = false;
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  deliverParcels() {
    const state = this.state;
    const count = state.carried;
    if (count <= 0) return EVENT_NONE;
    const points = count * BEACON.deliveryPoints * state.wave;
    state.score += points;
    state.delivered += 1;
    state.carried = 0;
    if (state.pulseCharges < PULSE.maxCharges) state.pulseCharges += 1;
    this.burst(this.beacon.x, this.beacon.y, '#7dff8a', 30, 260, 0.9);
    this.burst(this.beacon.x, this.beacon.y, '#ffe066', 16, 200, 0.8);
    this.addPopup(this.beacon.x, this.beacon.y - 44, `TERKIRIM +${points}`, '#7dff8a');
    this.beacon = createBeacon(this.rng, this.ship.x, this.ship.y);
    if (state.delivered >= deliveriesForWave(state.wave)) {
      state.score += BEACON.waveBonus;
      state.wave += 1;
      state.delivered = 0;
      state.waveClearTimer = 2.2;
      state.banner = `GELOMBANG ${state.wave - 1} SELESAI! BONUS +${BEACON.waveBonus}`;
      this.spawnAsteroids(3);
      return EVENT_DELIVERED | EVENT_WAVE_CLEAR;
    }
    return EVENT_DELIVERED;
  }

  // Advance the world one fixed step. `steer` is {x, y} thrust in -1..1 and
  // `pulse` fires the pulse this step. Returns an event bitmask.
  step(dt, steer, pulse) {
    const state = this.state;
    const ship = this.ship;
    let events = EVENT_NONE;
    state.time += dt;
    if (state.waveClearTimer > 0) state.waveClearTimer -= dt;
    if (state.pulseCooldown > 0) state.pulseCooldown -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.over) {
      this.updateParticles(dt);
      return EVENT_OVER;
    }

    this.thrustShip(steer.x, steer.y, dt);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.vx *= SHIP.drag;
    ship.vy *= SHIP.drag;
    if (ship.x < ship.radius) {
      ship.x = ship.radius;
      ship.vx = Math.abs(ship.vx) * 0.4;
    }
    if (ship.x > FIELD.width - ship.radius) {
      ship.x = FIELD.width - ship.radius;
      ship.vx = -Math.abs(ship.vx) * 0.4;
    }
    if (ship.y < ship.radius + 44) {
      ship.y = ship.radius + 44;
      ship.vy = Math.abs(ship.vy) * 0.4;
    }
    if (ship.y > FIELD.height - ship.radius) {
      ship.y = FIELD.height - ship.radius;
      ship.vy = -Math.abs(ship.vy) * 0.4;
    }
    if (ship.invulnerable > 0) ship.invulnerable -= dt;

    if (pulse) events |= this.firePulse();

    // Spawning keeps the belt full as the wave demands.
    this.asteroidTimer -= dt;
    const wantRocks = Math.min(
      ASTEROID.baseCount + (state.wave - 1) * ASTEROID.extraPerWave,
      ASTEROID.maxCount,
    );
    if (this.asteroidTimer <= 0) {
      this.asteroidTimer = ASTEROID.spawnInterval;
      if (this.asteroids.filter((a) => a.active).length < wantRocks) {
        this.asteroids.push(createAsteroid(this.rng, state.wave));
      }
    }
    this.parcelTimer -= dt;
    if (this.parcelTimer <= 0) {
      this.parcelTimer = PARCEL.spawnInterval;
      this.spawnParcel();
    }

    for (const rock of this.asteroids) {
      if (rock.active) moveAsteroid(rock, dt);
    }
    this.asteroids = this.asteroids.filter((a) => a.active);
    for (const parcel of this.parcels) {
      if (!parcel.active) continue;
      parcel.age += dt;
      parcel.bobPhase += dt * 2.4;
      if (parcel.age > PARCEL.lifetimeSeconds) parcel.active = false;
    }
    this.parcels = this.parcels.filter((p) => p.active);
    this.beacon.pulse += dt;

    // Parcels: fly through one to pick it up, up to the carry limit.
    for (const parcel of this.parcels) {
      const dx = parcel.x - ship.x;
      const dy = parcel.y - ship.y;
      const reach = parcel.radius + ship.radius + 4;
      if (dx * dx + dy * dy <= reach * reach && state.carried < PARCEL.carryMax) {
        parcel.active = false;
        state.carried += 1;
        state.combo = Math.min(state.combo + 1, COMBO_MAX);
        state.comboTimer = COMBO_WINDOW_SECONDS;
        const points = PARCEL.points * state.combo;
        state.score += points;
        this.burst(parcel.x, parcel.y, '#ffe066', 12, 170, 0.6);
        this.addPopup(parcel.x, parcel.y - 22, `+${points}`, '#ffe066');
        events |= EVENT_PICKUP;
      }
    }
    this.parcels = this.parcels.filter((p) => p.active);

    // Beacon: deliver everything carried for the big payout.
    if (this.beacon.active && state.carried > 0) {
      const dx = this.beacon.x - ship.x;
      const dy = this.beacon.y - ship.y;
      const reach = this.beacon.radius + ship.radius;
      if (dx * dx + dy * dy <= reach * reach) events |= this.deliverParcels();
    }

    // Asteroids: a hit costs a life; a close shave pays for the risk.
    if (ship.invulnerable <= 0) {
      for (const rock of this.asteroids) {
        if (!rock.active) continue;
        const dx = rock.x - ship.x;
        const dy = rock.y - ship.y;
        const dist = Math.hypot(dx, dy);
        const hitRange = rock.radius + ship.radius - 4;
        if (dist <= hitRange) {
          events |= this.loseLife(rock);
          break;
        }
        if (!rock.nearMissed && dist <= hitRange + NEAR_MISS_RANGE) {
          rock.nearMissed = true;
          state.score += NEAR_MISS_POINTS;
          this.addPopup(ship.x, ship.y - 28, `TIPIS! +${NEAR_MISS_POINTS}`, '#7df9ff');
          events |= EVENT_NEAR_MISS;
        }
      }
    }

    // Thrust trail while moving.
    ship.trail -= dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 60 && ship.trail <= 0) {
      ship.trail = 0.03;
      const backX = ship.x - Math.cos(ship.angle) * (ship.radius + 4);
      const backY = ship.y - Math.sin(ship.angle) * (ship.radius + 4);
      this.particles.push(
        createParticle(this.rng, backX, backY, '#ff9d5c', 40, 0.35, 3),
      );
    }

    this.updateParticles(dt);
    return events;
  }

  updateParticles(dt) {
    for (const p of this.particles) moveParticle(p, dt);
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) movePopup(p, dt);
    this.popups = this.popups.filter((p) => p.life > 0);
    for (const s of this.stars) {
      s.twinkle += dt * 2;
      s.y += s.speed * dt * 6;
      if (s.y > FIELD.height) {
        s.y = -2;
        s.x = this.rng() * FIELD.width;
      }
    }
  }
}

export { STEP };
