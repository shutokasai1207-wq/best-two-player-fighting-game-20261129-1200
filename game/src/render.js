// Ember Clash — render.js
// All drawing: sky-island stage, vector fighters, HUD, title and winner
// screens. Every piece of art is drawn in code; nothing is loaded.

import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, ROUND_TIME, MOVES, STAGE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCloud(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, 70 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 42 * s, y + 8 * s, 44 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 44 * s, y + 8 * s, 48 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBackground(ctx, t) {
  // Sky gradient: dusk violet at the top, warm horizon glow.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1740');
  sky.addColorStop(0.45, '#4a2b6b');
  sky.addColorStop(0.75, '#a34d68');
  sky.addColorStop(1, '#e8804f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars fading in the upper sky.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173.3) % VIEW_W;
    const sy = (i * 97.7) % 260;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.02 + i));
    ctx.globalAlpha = tw * 0.8 * (1 - sy / 320);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Low sun / ember moon.
  const sunX = VIEW_W * 0.78;
  const sunY = 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 150, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  drawCloud(ctx, ((t * 0.25) % 1500) - 120, 120, 1.1, 0.5);
  drawCloud(ctx, ((t * 0.18 + 500) % 1500) - 120, 210, 0.8, 0.35);
  drawCloud(ctx, ((t * 0.32 + 900) % 1500) - 120, 80, 0.7, 0.3);
  drawCloud(ctx, 1080, 300 + Math.sin(t * 0.01) * 6, 0.9, 0.4);

  // Distant floating islands.
  drawDistantIsle(ctx, 180, 250, 0.55, t);
  drawDistantIsle(ctx, 1080, 210, 0.4, t + 40);

  // Main island: grassy top, rocky underside, glowing crystals.
  ctx.save();
  ctx.translate(0, Math.sin(t * 0.008) * 2);
  ctx.fillStyle = '#3f7a4a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 26);
  ctx.quadraticCurveTo(VIEW_W * 0.3, GROUND_Y - 44, VIEW_W * 0.55, GROUND_Y - 30);
  ctx.quadraticCurveTo(VIEW_W * 0.8, GROUND_Y - 18, VIEW_W, GROUND_Y - 30);
  ctx.lineTo(VIEW_W, GROUND_Y + 8);
  ctx.lineTo(0, GROUND_Y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#57a05e';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 26);
  ctx.quadraticCurveTo(VIEW_W * 0.3, GROUND_Y - 44, VIEW_W * 0.55, GROUND_Y - 30);
  ctx.quadraticCurveTo(VIEW_W * 0.8, GROUND_Y - 18, VIEW_W, GROUND_Y - 30);
  ctx.lineTo(VIEW_W, GROUND_Y - 20);
  ctx.lineTo(0, GROUND_Y - 20);
  ctx.closePath();
  ctx.fill();
  // Rock underside.
  ctx.fillStyle = '#5d4a68';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 8);
  ctx.lineTo(VIEW_W, GROUND_Y + 8);
  ctx.lineTo(VIEW_W * 0.82, VIEW_H - 40);
  ctx.lineTo(VIEW_W * 0.6, VIEW_H - 8);
  ctx.lineTo(VIEW_W * 0.38, VIEW_H - 52);
  ctx.lineTo(VIEW_W * 0.16, VIEW_H - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d5a78';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 8);
  ctx.lineTo(VIEW_W, GROUND_Y + 8);
  ctx.lineTo(VIEW_W * 0.82, VIEW_H - 40);
  ctx.lineTo(VIEW_W * 0.6, VIEW_H - 8);
  ctx.lineTo(VIEW_W * 0.38, VIEW_H - 52);
  ctx.lineTo(VIEW_W * 0.16, VIEW_H - 18);
  ctx.closePath();
  ctx.fill();
  // Crystals embedded in the rock.
  drawCrystal(ctx, 210, GROUND_Y + 34, 16, '#7fe3ff', t);
  drawCrystal(ctx, 1050, GROUND_Y + 28, 13, '#ffb347', t + 20);
  drawCrystal(ctx, 640, GROUND_Y + 58, 10, '#c99aff', t + 55);
  // Arena edge torches.
  drawTorch(ctx, 60, GROUND_Y - 30, t);
  drawTorch(ctx, VIEW_W - 60, GROUND_Y - 30, t + 30);
  ctx.restore();

  // Ground line.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(0, GROUND_Y - 2, VIEW_W, 2);
}

function drawDistantIsle(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 0.01) * 4);
  ctx.scale(s, s);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = '#3a2f5e';
  ctx.beginPath();
  ctx.moveTo(-90, 0);
  ctx.lineTo(90, 0);
  ctx.lineTo(40, 60);
  ctx.lineTo(-20, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a6b4a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 95, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrystal(ctx, x, y, s, color, t) {
  const pulse = 0.75 + 0.25 * Math.sin(t * 0.05);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.55, y);
  ctx.lineTo(x, y + s * 0.7);
  ctx.lineTo(x - s * 0.55, y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = pulse * 0.4;
  ctx.beginPath();
  ctx.arc(x, y, s * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTorch(ctx, x, y, t) {
  ctx.save();
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 4, y, 8, 34);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 7, y - 4, 14, 8);
  const flick = 10 + Math.sin(t * 0.3) * 3 + Math.sin(t * 0.7) * 2;
  const flame = ctx.createRadialGradient(x, y - 12, 1, x, y - 12, flick + 8);
  flame.addColorStop(0, 'rgba(255, 240, 160, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 150, 40, 0.7)');
  flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(x, y - 12, flick + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- Fighters -------------------------------------------------------------

function fighterPose(fighter) {
  // Returns pose parameters derived from the fighter's state.
  const f = fighter;
  const pose = {
    lean: 0, crouch: 0, lift: 0, armExt: 0, armUp: 0, guardUp: false,
    legSpread: 14, bob: Math.sin(f.animTime * 0.08) * 2,
  };
  if (f.state === 'walk') {
    pose.legSpread = 20;
    pose.bob = Math.abs(Math.sin(f.animTime * 0.25)) * -3;
  }
  if (f.state === 'crouch' || f.crouching) pose.crouch = 26;
  if (f.state === 'jump' || !f.onGround) {
    pose.lift = -6;
    pose.legSpread = 24;
  }
  if (f.state === 'guard' || f.guarding) {
    pose.guardUp = true;
    pose.lean = -0.08;
  }
  if (f.state === 'hit') pose.lean = -0.28;
  if (f.state === 'blockstun') {
    pose.guardUp = true;
    pose.lean = -0.18;
  }
  if (f.state === 'attack' && f.attackKind) {
    const move = MOVES[f.attackKind];
    const af = f.attackFrame;
    if (f.attackKind === 'jab') {
      pose.armExt = af < move.startup ? (af / move.startup) * 0.4 : af < move.startup + move.active ? 1 : 0.5;
      pose.lean = 0.12;
    } else if (f.attackKind === 'heavy') {
      pose.armExt = af < move.startup ? (af / move.startup) * 0.3 : af < move.startup + move.active ? 1.25 : 0.6;
      pose.armUp = af < move.startup ? 0.5 : 0.15;
      pose.lean = 0.22;
    } else if (f.attackKind === 'special') {
      pose.armExt = af < move.startup ? (af / move.startup) * 0.5 : 0.9;
      pose.armUp = 0.35;
      pose.lean = 0.15;
    }
  }
  return pose;
}

export function drawFighter(ctx, fighter, t) {
  const f = fighter;
  const def = f.def;
  const pose = fighterPose(f);
  const dir = f.facing;
  const h = f.height;
  const footY = f.y + pose.lift;
  const hipY = footY - h * 0.52 + pose.crouch * 0.7;
  const shoulderY = footY - h * 0.86 + pose.crouch;
  const headY = footY - h * 0.94 + pose.crouch + pose.bob * 0.4;

  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, GROUND_Y + 6, 46 - Math.max(0, (GROUND_Y - f.y)) * 0.12, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawKnockedOut(ctx, f, def, footY);
    ctx.restore();
    return;
  }

  const leanX = pose.lean * 40;
  const flash = f.state === 'hit' && f.stateFrame < 6;

  // Back leg.
  ctx.strokeStyle = def.colorDark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, hipY);
  ctx.lineTo(-pose.legSpread, footY);
  ctx.stroke();
  // Front leg.
  ctx.strokeStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(4, hipY);
  ctx.lineTo(pose.legSpread, footY);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  roundRect(ctx, -24 + leanX * 0.4, shoulderY, 48, hipY - shoulderY + 8, 10);
  ctx.fill();
  // Chest plate / sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-24 + leanX * 0.4, shoulderY + 14, 48, 6);
  ctx.fillStyle = def.colorDark;
  ctx.fillRect(-24 + leanX * 0.4, shoulderY + 26, 48, 4);

  // Back arm.
  ctx.strokeStyle = def.colorDark;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-10 + leanX * 0.4, shoulderY + 10);
  ctx.lineTo(-26, shoulderY + 34);
  ctx.stroke();

  // Front arm: extends on attack, raised on guard.
  const armLen = 26 + pose.armExt * 46;
  const armY = shoulderY + 12 - pose.armUp * 22;
  const guardY = pose.guardUp ? shoulderY - 6 : armY;
  ctx.strokeStyle = flash ? '#ffffff' : def.color;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(12 + leanX * 0.4, shoulderY + 10);
  ctx.lineTo(12 + armLen * 0.85, guardY + (pose.guardUp ? 10 : 4));
  ctx.stroke();
  // Fist.
  ctx.fillStyle = flash ? '#ffffff' : def.accent;
  ctx.beginPath();
  ctx.arc(12 + armLen * 0.85, guardY + (pose.guardUp ? 10 : 4), pose.armExt > 0.6 ? 11 : 8, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  const headX = 6 + leanX;
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'ember') {
    // Flame crest helmet.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(headX - 14, headY - 8);
    ctx.quadraticCurveTo(headX - 4, headY - 34, headX + 2, headY - 20);
    ctx.quadraticCurveTo(headX + 8, headY - 36, headX + 14, headY - 10);
    ctx.closePath();
    ctx.fill();
    // Visor slit.
    ctx.fillStyle = '#1b1740';
    ctx.fillRect(headX + 2, headY - 4, 12, 4);
  } else {
    // Storm headband with trailing tails.
    ctx.fillStyle = def.accent;
    ctx.fillRect(headX - 17, headY - 8, 34, 6);
    ctx.beginPath();
    ctx.moveTo(headX - 16, headY - 6);
    ctx.lineTo(headX - 34 - Math.sin(t * 0.1 + f.animTime * 0.02) * 4, headY + 2);
    ctx.lineTo(headX - 16, headY + 2);
    ctx.closePath();
    ctx.fill();
    // Eyes.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX + 4, headY - 3, 8, 3);
  }

  // Special ready glow.
  if (f.specialCooldown === 0 && f.state !== 'ko') {
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.12);
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(headX, headY - 30, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawKnockedOut(ctx, f, def, footY) {
  // Lying flat, stars circling.
  ctx.save();
  ctx.translate(0, footY - 14);
  ctx.rotate(0.06);
  ctx.fillStyle = def.colorDark;
  roundRect(ctx, -f.height * 0.55, -16, f.height * 1.05, 30, 12);
  ctx.fill();
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(-f.height * 0.55 - 8, -2, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i++) {
    const a = (Date.now() / 300 + i * 2.1) % (Math.PI * 2);
    const sx = -f.height * 0.55 - 8 + Math.cos(a) * 26;
    const sy = -30 + Math.sin(a) * 8;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.fillRect(-4, -1, 8, 2);
    ctx.fillRect(-1, -4, 2, 8);
    ctx.restore();
  }
  ctx.restore();
}

// ---- HUD ------------------------------------------------------------------

function drawHealthBar(ctx, x, y, w, h, hp, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  const frac = Math.max(0, hp / MAX_HP);
  const bw = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) {
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(1, color);
  } else {
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffd23f');
  }
  ctx.fillStyle = grad;
  if (flip) {
    roundRect(ctx, x + w - bw, y, bw, h, 4);
  } else {
    roundRect(ctx, x, y, bw, h, 4);
  }
  ctx.fill();
  // Low HP pulse.
  if (frac < 0.3 && Math.floor(Date.now() / 300) % 2 === 0) {
    ctx.strokeStyle = 'rgba(255, 60, 40, 0.9)';
    ctx.lineWidth = 2;
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
    ctx.stroke();
  }
  // Damage ghost: white trailing edge is drawn by the caller via hp only.
}

function drawPips(ctx, cx, y, won, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHUD(ctx, p1, p2, timeLeft, roundNumber) {
  // Top bar background.
  ctx.fillStyle = 'rgba(10, 8, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 116);

  ctx.textBaseline = 'middle';
  // P1 (left).
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P1 · EMBER', 36, 24);
  drawHealthBar(ctx, 36, 40, 460, 22, p1.hp, '#ff5a2a', false);
  drawPips(ctx, 40, 76, p1.roundsWon, '#ff5a2a');
  drawSpecialMeter(ctx, 36, 98, p1, false);

  // P2 (right).
  ctx.textAlign = 'right';
  ctx.fillText('TEMPEST · P2', VIEW_W - 36, 24);
  drawHealthBar(ctx, VIEW_W - 36 - 460, 40, 460, 22, p2.hp, '#2fa8ff', true);
  drawPips(ctx, VIEW_W - 40 - 22, 76, p2.roundsWon, '#2fa8ff');
  drawSpecialMeter(ctx, VIEW_W - 36, 98, p2, true);

  // Timer.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14102a';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = timeLeft <= 10 ? '#ff4040' : '#ffd23f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = timeLeft <= 10 ? '#ff6b5e' : '#ffffff';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(timeLeft), VIEW_W / 2, 54);

  // Round label, centered under the timer.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`ROUND ${roundNumber} · BEST OF 3 · ${STAGE.name.toUpperCase()}`, VIEW_W / 2, 98);
}

function drawSpecialMeter(ctx, x, y, fighter, rightAlign) {
  const ready = fighter.specialCooldown === 0;
  const frac = ready ? 1 : 1 - fighter.specialCooldown / MOVES.special.cooldownFrames;
  const label = ready ? `★ ${fighter.def.specialName.toUpperCase()} READY` : `${fighter.def.specialName.toUpperCase()}…`;
  ctx.textAlign = rightAlign ? 'right' : 'left';
  ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = ready ? fighter.def.accent : 'rgba(255, 255, 255, 0.5)';
  ctx.fillText(label, x, y);
  const barX = rightAlign ? x - 120 : x;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fillRect(barX, y + 8, 120, 4);
  ctx.fillStyle = fighter.def.accent;
  ctx.fillRect(barX, y + 8, 120 * frac, 4);
}

// ---- Screens ---------------------------------------------------------------

export function drawTitle(ctx, t, p1, p2) {
  ctx.fillStyle = 'rgba(12, 8, 32, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const bob = Math.sin(t * 0.03) * 6;
  // Title.
  ctx.save();
  ctx.translate(VIEW_W / 2, 150 + bob);
  ctx.font = 'bold 92px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = '#ff5a2a';
  ctx.shadowBlur = 34;
  const grad = ctx.createLinearGradient(0, -50, 0, 50);
  grad.addColorStop(0, '#ffe9b0');
  grad.addColorStop(0.5, '#ff8a3c');
  grad.addColorStop(1, '#ff3d2e');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 0, 0);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeText('EMBER CLASH', 0, 0);
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('A two-player fighting game on a floating sky island', VIEW_W / 2, 216);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BEST OF 3 ROUNDS  ·  60 SECONDS  ·  FIRST TO 2 WINS', VIEW_W / 2, 246);

  // Fighter cards.
  drawFighterCard(ctx, 330, 300, p1, 'PLAYER 1');
  drawFighterCard(ctx, 950, 300, p2, 'PLAYER 2');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif';
  ctx.fillText('VS', VIEW_W / 2, 330);

  // Controls.
  ctx.textAlign = 'left';
  ctx.font = '15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('P1 — A/D move · W jump · S guard · F jab · G heavy · H fireball', 330, 420);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ guard · K jab · L heavy · ; gale blade', 330, 446);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('Dash: double-tap a direction · Guard blocks most damage · Counter-hits deal bonus damage', 330, 472);

  // Start button.
  const pulse = 1 + Math.sin(t * 0.08) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 590);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5a2a';
  roundRect(ctx, -130, -30, 260, 60, 30);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, -130, -30, 260, 60, 30);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  START FIGHT', 0, 1);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('or press Enter', VIEW_W / 2, 636);
}

function drawFighterCard(ctx, cx, y, fighter, tag) {
  const def = fighter.def;
  ctx.save();
  ctx.translate(cx, y);
  ctx.fillStyle = 'rgba(10, 8, 30, 0.6)';
  roundRect(ctx, -180, -48, 360, 96, 12);
  ctx.fill();
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2;
  roundRect(ctx, -180, -48, 360, 96, 12);
  ctx.stroke();
  // Color swatch.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(-140, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(-140, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText(def.name, -100, -14);
  ctx.fillStyle = def.accent;
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(tag, -100, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(def.title, -100, 30);
  ctx.restore();
}

export function drawWinner(ctx, winner, t) {
  ctx.fillStyle = 'rgba(8, 6, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bob = Math.sin(t * 0.03) * 5;
  ctx.save();
  ctx.translate(VIEW_W / 2, 250 + bob);
  ctx.font = 'bold 84px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = winner.def.color;
  ctx.shadowBlur = 30;
  ctx.fillStyle = winner.def.accent;
  ctx.fillText(`${winner.name} WINS!`, 0, 0);
  ctx.shadowBlur = 0;
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(winner.def.title, VIEW_W / 2, 320);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('★ CHAMPION OF SKYFORGE ISLE ★', VIEW_W / 2, 360);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillText('The loser falls from the island. The winner keeps the flame.', VIEW_W / 2, 400);

  ctx.fillStyle = '#ff5a2a';
  roundRect(ctx, VIEW_W / 2 - 140, 540, 280, 60, 30);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, VIEW_W / 2 - 140, 540, 280, 60, 30);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('↻  REMATCH', VIEW_W / 2, 571);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('or press R', VIEW_W / 2, 624);
}

export function drawRoundBanner(ctx, text, sub, frame) {
  if (!text) return;
  const scale = frame < 10 ? 0.6 + (frame / 10) * 0.4 : 1;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#14102a';
  ctx.lineWidth = 8;
  ctx.strokeText(text, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(sub, 0, 62);
  }
  ctx.restore();
}

export function drawEffects(ctx, fx) {
  for (const p of fx.particles) {
    const alpha = 1 - p.life / p.maxLife;
    if (p.kind === 'ring') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === 'ember') {
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of fx.texts) {
    const alpha = 1 - t.life / t.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = t.big ? 'bold 44px "Segoe UI", Arial, sans-serif' : 'bold 22px "Segoe UI", Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }
}
