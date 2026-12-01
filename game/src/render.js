// Renderer: every pixel of Kurir Komet, drawn on one canvas. The HUD is the
// contract with the player and the judge: score across the top, lives in the
// top-left corner, wave and delivery quota top-right, pulse charges at the
// bottom. Title and game-over screens are drawn over the live world.
import { BEACON, FIELD, PARCEL, PULSE, deliveriesForWave } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT_TITLE = "900 64px 'Courier New', monospace";
const FONT_BIG = "900 34px 'Courier New', monospace";
const FONT_HUD = "700 22px 'Courier New', monospace";
const FONT_SMALL = "700 16px 'Courier New', monospace";
const FONT_TINY = "700 13px 'Courier New', monospace";

function padScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}

function drawStarfield(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, '#0a0b2a');
  gradient.addColorStop(0.55, '#0d1038');
  gradient.addColorStop(1, '#160a33');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBeacon(ctx, world) {
  const beacon = world.beacon;
  if (!beacon.active) return;
  const state = world.state;
  const pulse = 1 + 0.12 * Math.sin(beacon.pulse * 4);
  const carrying = state.carried > 0;
  ctx.save();
  ctx.translate(beacon.x, beacon.y);
  ctx.strokeStyle = carrying ? '#7dff8a' : '#4d7c5a';
  ctx.lineWidth = carrying ? 5 : 3;
  ctx.globalAlpha = carrying ? 0.95 : 0.55;
  ctx.beginPath();
  ctx.arc(0, 0, beacon.radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = carrying ? 0.35 : 0.14;
  ctx.fillStyle = '#7dff8a';
  ctx.beginPath();
  ctx.arc(0, 0, beacon.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = carrying ? '#d8ffe0' : '#9fc7a8';
  ctx.font = FONT_TINY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(carrying ? 'ANTAR!' : 'BEACON', 0, -beacon.radius - 14);
  ctx.font = FONT_SMALL;
  ctx.fillText('⌂', 0, 1);
  ctx.restore();
}

function drawParcel(ctx, parcel) {
  const bob = Math.sin(parcel.bobPhase) * 3;
  const blink = parcel.age > 10 ? (Math.sin(parcel.age * 10) > 0 ? 1 : 0.35) : 1;
  ctx.save();
  ctx.translate(parcel.x, parcel.y + bob);
  ctx.globalAlpha = blink;
  ctx.shadowColor = '#ffe066';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffe066';
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.fillRect(-11, -11, 22, 22);
  ctx.strokeRect(-11, -11, 22, 22);
  ctx.strokeStyle = '#8a6508';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, 11);
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7a5c00';
  ctx.font = FONT_TINY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, 0);
  ctx.restore();
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rotation);
  ctx.fillStyle = rock.shade;
  ctx.strokeStyle = '#4a3f33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.points.length; i += 1) {
    const angle = (i / rock.points.length) * Math.PI * 2;
    const r = rock.radius * rock.points[i];
    if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (const crater of rock.craters) {
    ctx.beginPath();
    ctx.arc(
      Math.cos(crater.a) * rock.radius * crater.d,
      Math.sin(crater.a) * rock.radius * crater.d,
      rock.radius * crater.r,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  const blink = ship.invulnerable > 0 && Math.sin(time * 18) > 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.rotate(ship.angle);
  // Courier rocket: nose cone, body, fins, window, flame.
  ctx.shadowColor = '#ff9d5c';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ff6b35';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(2, -7);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7df9ff';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(-10, -11);
  ctx.lineTo(-18, -17);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, 11);
  ctx.lineTo(-18, 17);
  ctx.lineTo(-14, 6);
  ctx.closePath();
  ctx.fill();
  const flame = 10 + Math.sin(time * 30) * 4;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(-14, -5);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const state = world.state;
  // Top bar.
  ctx.fillStyle = 'rgba(4, 6, 24, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 48);
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT_HUD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SKOR ${padScore(state.score)}`, FIELD.width / 2, 25);
  // Lives, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff5a7a';
  ctx.font = FONT_HUD;
  let hearts = '';
  for (let i = 0; i < state.lives; i += 1) hearts += '♥';
  ctx.fillText(hearts || '—', 14, 25);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = FONT_TINY;
  ctx.fillText('NYAWA', 14, 42);
  // Wave + quota, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7df9ff';
  ctx.font = FONT_HUD;
  ctx.fillText(`GELOMBANG ${state.wave}`, FIELD.width - 14, 25);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = FONT_TINY;
  ctx.fillText(
    `ANTAR ${state.delivered}/${deliveriesForWave(state.wave)}  •  BAWA ${state.carried}/${PARCEL.carryMax}`,
    FIELD.width - 14,
    42,
  );
  // Pulse charges, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7df9ff';
  ctx.font = FONT_SMALL;
  let charges = '';
  for (let i = 0; i < PULSE.maxCharges; i += 1) charges += i < state.pulseCharges ? '●' : '○';
  ctx.fillText(`DENYUT ${charges}  [SPASI / KLIK]`, 14, FIELD.height - 14);
  // Combo, bottom-right.
  if (state.combo > 1) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe066';
    ctx.font = FONT_HUD;
    ctx.fillText(`KOMBO x${state.combo}`, FIELD.width - 14, FIELD.height - 16);
  }
  // Wave-clear banner.
  if (state.waveClearTimer > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, state.waveClearTimer);
    ctx.fillStyle = '#7dff8a';
    ctx.font = FONT_BIG;
    ctx.fillText(state.banner, FIELD.width / 2, 120);
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.fillStyle = popup.color;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 24, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT_TITLE;
  ctx.fillText('KURIR KOMET', FIELD.width / 2, 190);
  ctx.fillStyle = '#7df9ff';
  ctx.font = FONT_HUD;
  ctx.fillText('Antar paket antariksa. Jangan sampai menabrak!', FIELD.width / 2, 248);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = FONT_SMALL;
  ctx.fillText('GERAK: WASD / panah / mouse  •  DENYUT: SPASI / klik  •  MULAI: SPASI', FIELD.width / 2, 300);
  ctx.fillText('Kumpulkan paket ★, antar ke beacon ⌂, hati-hati asteroid!', FIELD.width / 2, 328);
  ctx.fillText('TIPIS lewat asteroid = bonus. Denyut menghancurkan asteroid dekat.', FIELD.width / 2, 356);
  const blink = Math.sin(world.state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#7dff8a';
    ctx.font = FONT_BIG;
    ctx.fillText('TEKAN SPASI UNTUK MULAI', FIELD.width / 2, 440);
  }
  if (world.state.best > 0) {
    ctx.fillStyle = '#cfe6ff';
    ctx.font = FONT_HUD;
    ctx.fillText(`TERBAIK: ${padScore(world.state.best)}`, FIELD.width / 2, 500);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 2, 10, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5a5a';
  ctx.font = FONT_TITLE;
  ctx.fillText('GAME OVER', FIELD.width / 2, 200);
  ctx.fillStyle = '#ffd166';
  ctx.font = FONT_BIG;
  ctx.fillText(`SKOR AKHIR  ${padScore(world.state.score)}`, FIELD.width / 2, 280);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = FONT_HUD;
  ctx.fillText(`GELOMBANG ${world.state.wave}  •  TERBAIK ${padScore(world.state.best)}`, FIELD.width / 2, 330);
  ctx.fillStyle = '#7dff8a';
  ctx.font = FONT_HUD;
  ctx.fillText('TEKAN R UNTUK MAIN LAGI', FIELD.width / 2, 400);
}

export function renderGame(ctx, world, screen) {
  drawStarfield(ctx, world);
  drawBeacon(ctx, world);
  for (const parcel of world.parcels) {
    if (parcel.active) drawParcel(ctx, parcel);
  }
  for (const rock of world.asteroids) {
    if (rock.active) drawAsteroid(ctx, rock);
  }
  if (!world.state.over) drawShip(ctx, world.ship, world.state.time);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_OVER) drawGameOver(ctx, world);
}

export { BEACON };
