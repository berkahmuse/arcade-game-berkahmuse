// Tuning constants for Kurir Komet. One place for every number the rules use,
// so a balance change never means hunting through the world or the renderer.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  thrust: 620,
  maxSpeed: 330,
  drag: 0.985,
  turnRate: 10,
  invulnerableSeconds: 2,
};

export const ASTEROID = {
  minRadius: 15,
  maxRadius: 44,
  baseSpeed: 55,
  speedPerWave: 9,
  baseCount: 5,
  extraPerWave: 2,
  maxCount: 22,
  spawnInterval: 1.6,
};

export const PARCEL = {
  radius: 13,
  points: 25,
  maxOnField: 4,
  spawnInterval: 2.2,
  lifetimeSeconds: 14,
  carryMax: 3,
};

export const BEACON = {
  radius: 34,
  deliveryPoints: 150,
  waveBonus: 500,
};

export const PULSE = {
  radius: 110,
  maxCharges: 3,
  shatterPoints: 15,
  cooldownSeconds: 0.4,
};

export const LIVES_START = 3;
export const NEAR_MISS_POINTS = 10;
export const NEAR_MISS_RANGE = 26;
export const COMBO_WINDOW_SECONDS = 4;
export const COMBO_MAX = 5;

export function deliveriesForWave(wave) {
  return 2 + wave;
}
