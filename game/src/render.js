// NOVA DRIFT — every pixel the player sees: the neon void, the ship, the
// ember-shards, the HUD (score at the top, lives in the corner, wave number),
// and the title / game-over screens. All drawing is plain canvas 2D.
import { FIELD, SHIP, BULLET, ENEMY, PICKUP, SCORING } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

const COLOURS = {
  bgTop: '#070718',
  bgBottom: '#12082e',
  score: '#ffffff',
  gold: '#ffe066',
  cyan: '#35f0ff',
  pink: '#ff5d8f',
  dim: '#8b8bb5',
};

function formatScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

/** The deep-space backdrop: vertical gradient, nebula blobs, drifting stars. */
export function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, COLOURS.bgTop);
  grad.addColorStop(1, COLOURS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.globalAlpha = 0.16;
  const blobs = [
    [180, 140, 150, '#b06bff'],
    [760, 300, 170, '#ff5d8f'],
    [480, 520, 130, '#35f0ff'],
  ];
  for (const [x, y, r, colour] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  for (const star of state.stars) {
    ctx.globalAlpha = 0.35 + (star.size / 2.4) * 0.5;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

/** The player's drift-ship: a neon dart with a flickering engine flame. */
export function drawShip(ctx, state) {
  const ship = state.ship;
  if (state.screen === SCREEN_OVER) return;
  const cx = ship.x + SHIP.width / 2;
  const cy = ship.y + SHIP.height / 2;
  if (ship.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(cx, cy);
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  // Engine flame.
  const flame = 10 + Math.sin(state.time * 40) * 4 + Math.abs(ship.vx) * 0.01;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-6, SHIP.height / 2 - 2);
  ctx.lineTo(0, SHIP.height / 2 + flame);
  ctx.lineTo(6, SHIP.height / 2 - 2);
  ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.shadowColor = COLOURS.cyan;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.moveTo(0, -SHIP.height / 2);
  ctx.lineTo(SHIP.width / 2, SHIP.height / 2 - 4);
  ctx.lineTo(0, SHIP.height / 2 - 10);
  ctx.lineTo(-SHIP.width / 2, SHIP.height / 2 - 4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.cyan;
  ctx.beginPath();
  ctx.moveTo(0, -SHIP.height / 2 + 6);
  ctx.lineTo(7, SHIP.height / 2 - 12);
  ctx.lineTo(-7, SHIP.height / 2 - 12);
  ctx.closePath();
  ctx.fill();
  if (ship.shield) {
    ctx.strokeStyle = COLOURS.cyan;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7 + Math.sin(state.time * 6) * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** One enemy, drawn by kind so each threat reads at a glance. */
export function drawEnemy(ctx, enemy, time) {
  const def = ENEMY[enemy.kind];
  const cx = enemy.x + enemy.width / 2;
  const cy = enemy.y + enemy.height / 2;
  const half = enemy.width / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = def.colour;
  ctx.shadowBlur = 12;
  ctx.fillStyle = def.colour;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  if (enemy.kind === 'shard') {
    ctx.rotate(Math.sin(time * 2 + enemy.phase) * 0.3);
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half * 0.7, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'weaver') {
    ctx.rotate(time * 1.5 + enemy.phase);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * half;
      const py = Math.sin(a) * half;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'splitter') {
    ctx.rotate(Math.sin(time + enemy.phase) * 0.15);
    ctx.fillRect(-half, -half, enemy.width, enemy.height);
    ctx.strokeRect(-half, -half, enemy.width, enemy.height);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < enemy.hp; i += 1) {
      ctx.beginPath();
      ctx.arc(-8 + i * 16, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (enemy.kind === 'mini') {
    ctx.rotate(Math.PI + Math.sin(time * 4 + enemy.phase) * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half, half);
    ctx.lineTo(-half, half);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // chaser: a chevron hunting the ship.
    ctx.rotate(Math.sin(time * 3 + enemy.phase) * 0.2);
    ctx.beginPath();
    ctx.moveTo(0, half);
    ctx.lineTo(half, -half * 0.6);
    ctx.lineTo(0, -half * 0.1);
    ctx.lineTo(-half, -half * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnemies(ctx, state) {
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, state.time);
}

export function drawBullets(ctx, state) {
  ctx.save();
  ctx.shadowColor = COLOURS.gold;
  ctx.shadowBlur = 8;
  ctx.fillStyle = COLOURS.gold;
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, BULLET.width, BULLET.height, 2.5);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPickups(ctx, state) {
  for (const p of state.pickups) {
    const cx = p.x + PICKUP.size / 2;
    const cy = p.y + PICKUP.size / 2;
    const colour = p.kind === 'spread' ? COLOURS.gold : p.kind === 'shield' ? COLOURS.cyan : COLOURS.pink;
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(state.time * 8) * 0.35;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 12;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, PICKUP.size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0a1e';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.kind === 'spread' ? 'S' : p.kind === 'shield' ? 'O' : 'R', cx, cy + 0.5);
    ctx.restore();
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawFloatingTexts(ctx, state) {
  ctx.save();
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of state.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
    ctx.fillStyle = t.colour;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

/** A small ship icon, used to count lives in the top-right corner. */
function drawLifeIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLOURS.cyan;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(8, 7);
  ctx.lineTo(0, 3);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The HUD: score at the top-left, wave at the top-centre, lives in the
 * top-right corner, hi-score beneath the score, combo bar while it lasts.
 */
export function drawHud(ctx, state) {
  ctx.save();
  ctx.textBaseline = 'top';
  // Score, top-left.
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 16, 10);
  ctx.fillStyle = COLOURS.score;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(formatScore(state.score), 16, 26);
  // Hi-score beneath it.
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`HI ${formatScore(Math.max(state.best, state.score))}`, 16, 56);
  // Combo meter under the score.
  if (state.combo >= 2) {
    const mult = Math.min(state.combo, SCORING.comboMax);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`COMBO x${mult}`, 16, 74);
    ctx.fillStyle = '#2a2a4a';
    ctx.fillRect(16, 94, 120, 5);
    ctx.fillStyle = COLOURS.gold;
    ctx.fillRect(16, 94, 120 * Math.max(0, state.comboTimer / SCORING.comboWindowSeconds), 5);
  }
  // Wave, top-centre.
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WAVE', FIELD.width / 2, 10);
  ctx.fillStyle = COLOURS.score;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(state.wave), FIELD.width / 2, 26);
  // Lives, top-right corner.
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', FIELD.width - 16, 10);
  for (let i = 0; i < Math.max(0, state.lives); i += 1) {
    drawLifeIcon(ctx, FIELD.width - 28 - i * 26, 40, 1);
  }
  // Power-up timers, top-right beneath the lives.
  let row = 62;
  const ship = state.ship;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'right';
  if (state.time < ship.spreadUntil) {
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(`SPREAD ${Math.ceil(ship.spreadUntil - state.time)}s`, FIELD.width - 16, row);
    row += 16;
  }
  if (state.time < ship.rapidUntil) {
    ctx.fillStyle = COLOURS.pink;
    ctx.fillText(`RAPID ${Math.ceil(ship.rapidUntil - state.time)}s`, FIELD.width - 16, row);
    row += 16;
  }
  if (ship.shield) {
    ctx.fillStyle = COLOURS.cyan;
    ctx.fillText('SHIELD', FIELD.width - 16, row);
  }
  ctx.restore();
}

export function drawWaveBanner(ctx, state) {
  if (state.waveBanner <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.waveBanner);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = COLOURS.gold;
  ctx.shadowBlur = 24;
  ctx.fillText(state.waveBannerText, FIELD.width / 2, FIELD.height / 2 - 60);
  ctx.restore();
}

export function drawTitleScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const grad = ctx.createLinearGradient(0, 190, 0, 260);
  grad.addColorStop(0, COLOURS.cyan);
  grad.addColorStop(1, COLOURS.pink);
  ctx.fillStyle = grad;
  ctx.font = 'bold 72px monospace';
  ctx.shadowColor = COLOURS.cyan;
  ctx.shadowBlur = 28;
  ctx.fillText('NOVA DRIFT', FIELD.width / 2, 225);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('HARVEST THE EMBERS  ·  DODGE THE VOID', FIELD.width / 2, 278);
  ctx.fillStyle = '#d7d7ff';
  ctx.font = '16px monospace';
  ctx.fillText('Steer with ← → or A / D (or the mouse) — hold SPACE or click to fire', FIELD.width / 2, 340);
  ctx.fillText('Chain kills for a combo multiplier · Graze a shard for +25 · Grab S / O / R cores', FIELD.width / 2, 366);
  ctx.fillText('Splitters burst into minis · Chasers hunt you from wave 4', FIELD.width / 2, 392);
  ctx.fillStyle = state.best > 0 ? COLOURS.gold : COLOURS.dim;
  ctx.font = 'bold 15px monospace';
  ctx.fillText(state.best > 0 ? `BEST ${formatScore(state.best)}` : 'NO PILOT HAS FLOWN YET', FIELD.width / 2, 432);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  if (Math.floor(state.time * 2) % 2 === 0) {
    ctx.fillText('PRESS ENTER TO LAUNCH', FIELD.width / 2, 490);
  }
  ctx.fillStyle = COLOURS.dim;
  ctx.font = '13px monospace';
  ctx.fillText('M mute · P pause · R restart', FIELD.width / 2, 530);
  ctx.restore();
}

export function drawGameOverScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 20, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.pink;
  ctx.font = 'bold 64px monospace';
  ctx.shadowColor = COLOURS.pink;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.dim;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(formatScore(state.score), FIELD.width / 2, 330);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`WAVE REACHED ${state.wave}  ·  KILLS ${state.kills}  ·  GRAZES ${state.grazed}`, FIELD.width / 2, 392);
  ctx.fillStyle = state.score >= state.best && state.score > 0 ? COLOURS.gold : COLOURS.dim;
  ctx.font = 'bold 16px monospace';
  ctx.fillText(state.score >= state.best && state.score > 0 ? '★ NEW BEST ★' : `BEST ${formatScore(state.best)}`, FIELD.width / 2, 428);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  if (Math.floor(state.time * 2) % 2 === 0) {
    ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 490);
  }
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 5, 20, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
  ctx.font = '16px monospace';
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 40);
  ctx.restore();
}

/** Draw one frame of the game, whatever screen it is on. */
export function render(ctx, world, paused) {
  const state = world.state;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  }
  drawBackground(ctx, state);
  drawPickups(ctx, state);
  drawBullets(ctx, state);
  drawEnemies(ctx, state);
  drawShip(ctx, state);
  drawParticles(ctx, state);
  drawFloatingTexts(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${state.flash * 1.2})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
  drawHud(ctx, state);
  drawWaveBanner(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitleScreen(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOverScreen(ctx, state);
  if (paused && state.screen === SCREEN_PLAY) drawPaused(ctx);
}
