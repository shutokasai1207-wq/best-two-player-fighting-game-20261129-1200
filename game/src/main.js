// Ember Clash — main.js
// Game loop, state machine (title / intro / fight / round end / match end),
// round management, hit resolution and deterministic screenshot scenes.

import { VIEW_W, VIEW_H, GROUND_Y, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN, FIGHTER_DEFS, MOVES, STAGE } from './config.js';
import { createInput } from './input.js';
import { createFighter, resetFighter, updateFighter, applyMeleeHit, applyProjectileHit, Projectile } from './fighters.js';
import { createAudio } from './audio.js';
import { createEffects } from './effects.js';
import { drawBackground, drawFighter, drawHUD, drawTitle, drawWinner, drawEffects, drawRoundBanner } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot'); // start | play | end | null
const seed = Number(params.get('seed') || '1');

const input = createInput(canvas);
const audio = createAudio();
const fx = createEffects();

const ember = createFighter(FIGHTER_DEFS.ember, 420, 1);
const tempest = createFighter(FIGHTER_DEFS.tempest, 860, -1);
const projectiles = [];

let scene = 'title'; // title | intro | fight | roundEnd | matchEnd
let sceneFrame = 0;
let timeLeft = ROUND_TIME;
let timeAcc = 0;
let hitstop = 0;
let roundNumber = 1;
let roundWinner = null;
let matchWinner = null;
let bannerText = '';
let bannerSub = '';
let frame = 0;
let koAnnounced = false;

// Deterministic pseudo-random for screenshot scenes.
let rngState = seed * 2654435761 >>> 0;
function rng() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}

function startMatch() {
  ember.roundsWon = 0;
  tempest.roundsWon = 0;
  roundNumber = 1;
  matchWinner = null;
  startRound();
}

function startRound() {
  resetFighter(ember, 420, 1);
  resetFighter(tempest, 860, -1);
  projectiles.length = 0;
  fx.clear();
  timeLeft = ROUND_TIME;
  timeAcc = 0;
  roundWinner = null;
  koAnnounced = false;
  scene = 'intro';
  sceneFrame = 0;
  bannerText = `ROUND ${roundNumber}`;
  bannerSub = 'READY…';
  audio.roundStart();
}

function endRound(winner, loser, byTimeout) {
  roundWinner = winner;
  winner.roundsWon += 1;
  loser.state = 'ko';
  loser.stateFrame = 0;
  scene = 'roundEnd';
  sceneFrame = 0;
  fx.koBurst(loser.x, loser.y - loser.height * 0.6);
  fx.popup(loser.x, loser.y - loser.height - 30, byTimeout ? 'TIME UP' : 'K.O.!', '#ffd23f', true);
  audio.ko();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    matchWinner = winner;
  }
}

function updateFight() {
  const controls = input.poll();
  if (hitstop > 0) {
    hitstop -= 1;
    return;
  }

  updateFighter(ember, controls.p1, tempest, projectiles);
  updateFighter(tempest, controls.p2, ember, projectiles);

  // Melee hits.
  for (const [attacker, defender] of [[ember, tempest], [tempest, ember]]) {
    const report = applyMeleeHit(attacker, defender);
    if (report) onHit(report, attacker, defender);
  }

  // Projectiles.
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.update();
    fx.projectileTrail(p.x, p.y, p.owner.def.projectileColor);
    for (const defender of [ember, tempest]) {
      if (defender === p.owner) continue;
      const report = applyProjectileHit(p, defender);
      if (report) onHit(report, p.owner, defender);
    }
    if (p.dead) projectiles.splice(i, 1);
  }

  // Round timer.
  timeAcc += 1;
  if (timeAcc >= 60) {
    timeAcc = 0;
    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = 0;
      const winner = ember.hp >= tempest.hp ? ember : tempest;
      const loser = winner === ember ? tempest : ember;
      endRound(winner, loser, true);
      return;
    }
  }

  // KO check.
  if (ember.hp <= 0) endRound(tempest, ember, false);
  else if (tempest.hp <= 0) endRound(ember, tempest, false);
}

function onHit(report, attacker, defender) {
  const move = MOVES[report.kind];
  hitstop = move.hitstop;
  if (report.blocked) {
    fx.blockSpark(report.x, report.y);
    audio.block();
    fx.popup(report.x, report.y - 30, 'BLOCK', '#9fd8ff', false);
  } else {
    fx.hitBurst(report.x, report.y, attacker.def.projectileColor, report.kind !== 'jab');
    if (report.kind === 'heavy') audio.heavyHit();
    else audio.hit();
    if (report.counter) {
      fx.popup(report.x, report.y - 56, 'COUNTER!', '#ff5a2a', true);
      audio.counter();
    }
    if (report.damage >= 10) fx.popup(report.x, report.y - 30, `-${report.damage}`, '#ffffff', false);
  }
  if (report.kind === 'jab') audio.swing();
  else if (report.kind === 'heavy') audio.heavySwing();
}

function update() {
  frame += 1;
  sceneFrame += 1;

  // Deterministic play screenshot: freeze the staged tableau, only let
  // the particle effects shimmer so every capture matches.
  if (shotMode === 'play') {
    if (frame % 30 === 0) fx.hitBurst(716, GROUND_Y - 90, '#ffb347', true);
    if (frame % 45 === 0) {
      // Replace the old popup instead of stacking a second one on top.
      for (let i = fx.texts.length - 1; i >= 0; i--) {
        if (fx.texts[i].text === 'COUNTER!') fx.texts.splice(i, 1);
      }
      fx.popup(700, GROUND_Y - 150, 'COUNTER!', '#ff5a2a', true);
    }
    fx.update();
    return;
  }

  if (scene === 'title') {
    const clicks = input.takeClicks();
    const startClicked = clicks.some((c) => c.x > VIEW_W / 2 - 130 && c.x < VIEW_W / 2 + 130 && c.y > 560 && c.y < 620);
    if (input.isPressed('Enter') || input.isPressed('Space') || startClicked) {
      audio.unlock();
      audio.startMusic();
      audio.select();
      startMatch();
    }
    // Idle fighters pose on the title screen.
    ember.animTime += 1;
    tempest.animTime += 1;
    if (frame % 40 === 0) fx.ambientEmbers(420 + rng() * 440, GROUND_Y - 10, '#ffb347');
  } else if (scene === 'intro') {
    if (sceneFrame === 1) bannerSub = 'READY…';
    if (sceneFrame === 45) bannerSub = 'FIGHT!';
    if (sceneFrame >= 75) {
      scene = 'fight';
      sceneFrame = 0;
      bannerText = '';
      bannerSub = '';
    }
  } else if (scene === 'fight') {
    updateFight();
    if (input.isPressed('KeyR')) startMatch();
  } else if (scene === 'roundEnd') {
    if (sceneFrame === 1) {
      bannerText = matchWinner ? `${matchWinner.name} WINS` : `${roundWinner.name} TAKES ROUND ${roundNumber}`;
      bannerSub = matchWinner ? '' : 'Get ready…';
      if (!matchWinner) audio.roundWin();
    }
    if (sceneFrame > 110) {
      if (matchWinner) {
        scene = 'matchEnd';
        sceneFrame = 0;
        audio.stopMusic();
        audio.roundWin();
      } else {
        roundNumber += 1;
        startRound();
      }
    }
  } else if (scene === 'matchEnd') {
    const clicks = input.takeClicks();
    const againClicked = clicks.some((c) => c.x > VIEW_W / 2 - 140 && c.x < VIEW_W / 2 + 140 && c.y > 540 && c.y < 600);
    if (input.isPressed('KeyR') || input.isPressed('Enter') || againClicked) {
      audio.unlock();
      audio.startMusic();
      audio.select();
      startMatch();
    }
  }

  fx.update();
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackground(ctx, frame);
  const shake = fx.shakeOffset();
  ctx.translate(shake.x, shake.y);

  if (scene === 'title') {
    drawFighter(ctx, ember, frame);
    drawFighter(ctx, tempest, frame);
    drawTitle(ctx, frame, ember, tempest);
  } else {
    drawFighter(ctx, ember, frame);
    drawFighter(ctx, tempest, frame);
    // Projectiles.
    for (const p of projectiles) drawProjectile(ctx, p, frame);
    drawEffects(ctx, fx);
    drawHUD(ctx, ember, tempest, timeLeft, roundNumber);
    if (scene === 'intro' || scene === 'roundEnd') {
      drawRoundBanner(ctx, bannerText, bannerSub, sceneFrame);
    }
    if (scene === 'matchEnd' && matchWinner) {
      drawWinner(ctx, matchWinner, frame);
    }
  }

  ctx.restore();
  if (fx.flashAlpha() > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${fx.flashAlpha()})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawProjectile(ctx, p, t) {
  const flick = 1 + Math.sin(t * 0.6) * 0.15;
  const grad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 1.8 * flick);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.4, p.owner.def.projectileColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 1.8 * flick, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function loop() {
  update();
  draw();
  input.endFrame();
  requestAnimationFrame(loop);
}

// ---- Deterministic screenshot scenes -------------------------------------
// ?shot=start → title screen. ?shot=play → mid-fight with a special in the
// air and visible damage. ?shot=end → KO winner screen. &seed=1 fixes the
// random ambient embers so every capture matches.
function applyShotMode() {
  if (!shotMode) return;
  if (shotMode === 'start') {
    scene = 'title';
    ember.x = 470;
    tempest.x = 810;
    ember.facing = 1;
    tempest.facing = -1;
  } else if (shotMode === 'play') {
    startMatch();
    scene = 'fight';
    sceneFrame = 0;
    ember.x = 560;
    tempest.x = 720;
    ember.hp = 78;
    tempest.hp = 64;
    ember.facing = 1;
    tempest.facing = -1;
    // Tempest mid-heavy, Ember's fireball flying, sparks from a recent hit.
    tempest.state = 'attack';
    tempest.attackKind = 'heavy';
    tempest.attackFrame = MOVES.heavy.startup + 1;
    tempest.stateFrame = 14;
    ember.state = 'attack';
    ember.attackKind = 'special';
    ember.attackFrame = MOVES.special.startup + 1;
    projectiles.push(new Projectile(ember, 640, GROUND_Y - 82, 1, MOVES.special));
    fx.hitBurst(716, GROUND_Y - 90, '#ffb347', true);
    fx.popup(700, GROUND_Y - 150, 'COUNTER!', '#ff5a2a', true);
  } else if (shotMode === 'end') {
    startMatch();
    ember.roundsWon = 2;
    tempest.hp = 0;
    tempest.state = 'ko';
    tempest.stateFrame = 30;
    tempest.x = 760;
    ember.x = 560;
    ember.facing = 1;
    tempest.facing = -1;
    matchWinner = ember;
    roundWinner = ember;
    scene = 'matchEnd';
    sceneFrame = 20;
    fx.koBurst(760, GROUND_Y - 80);
  }
}

// Debug hook for automated play-testing (read-only state, no cheats).
window.__emberClash = {
  get scene() { return scene; },
  get timeLeft() { return timeLeft; },
  get roundNumber() { return roundNumber; },
  ember,
  tempest,
};

applyShotMode();
requestAnimationFrame(loop);
