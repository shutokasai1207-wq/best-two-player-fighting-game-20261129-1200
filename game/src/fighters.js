// Ember Clash — fighters.js
// Fighter state, movement, attacks, hit detection and projectiles.
// A fighter is a small state machine: idle / walk / jump / crouch / guard /
// attack / hit / blockstun / ko, driven by per-frame input.

import {
  ARENA_LEFT, ARENA_RIGHT, GROUND_Y, GRAVITY, DASH_FRAMES, DASH_SPEED,
  MAX_HP, MOVES, BLOCK_DAMAGE_FACTOR, CHIP_DAMAGE,
  COUNTER_DAMAGE_BONUS, COUNTER_KNOCKBACK_BONUS,
} from './config.js';

export const FIGHTER_BODY_W = 56;

export class Projectile {
  constructor(owner, x, y, dir, def) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.def = def;
    this.speed = def.projectileSpeed;
    this.damage = def.projectileDamage;
    this.r = 16;
    this.dead = false;
    this.life = 0;
    this.maxLife = 150;
  }

  update() {
    this.x += this.speed * this.dir;
    this.life += 1;
    if (this.life > this.maxLife || this.x < 0 || this.x > 1280) this.dead = true;
  }

  // Circle vs fighter body box.
  hits(fighter) {
    const fx = fighter.x;
    const fy = fighter.y - fighter.height / 2;
    const hw = fighter.width / 2;
    const hh = fighter.height / 2;
    const cx = Math.max(fx - hw, Math.min(this.x, fx + hw));
    const cy = Math.max(fy - hh, Math.min(this.y, fy + hh));
    const dx = this.x - cx;
    const dy = this.y - cy;
    return dx * dx + dy * dy < this.r * this.r;
  }
}

export function createFighter(def, x, facing) {
  return {
    def,
    name: def.name,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    width: def.width,
    height: def.height,
    hp: MAX_HP,
    state: 'idle',
    stateFrame: 0,
    attackKind: null,
    attackHasHit: false,
    attackFrame: 0,
    dashDir: 0,
    dashFrames: 0,
    onGround: true,
    guarding: false,
    crouching: false,
    specialCooldown: 0,
    roundsWon: 0,
    // Animation clock for idle bob / walk cycle.
    animTime: Math.random() * 100,
    // Double-tap a direction to dash. Tap memory lives on the fighter.
    lastTapDir: 0,
    lastTapFrame: -999,
    // Last hit info, read by the game for sparks / popups.
    lastHit: null,
  };
}

function startAttack(fighter, kind) {
  const move = MOVES[kind];
  if (!move) return false;
  if (kind === 'special' && fighter.specialCooldown > 0) return false;
  fighter.state = 'attack';
  fighter.attackKind = kind;
  fighter.attackFrame = 0;
  fighter.attackHasHit = false;
  fighter.stateFrame = 0;
  if (kind === 'special') fighter.specialCooldown = move.cooldownFrames;
  return true;
}

function activeHitbox(fighter) {
  if (fighter.state !== 'attack' || !fighter.attackKind) return null;
  const move = MOVES[fighter.attackKind];
  const f = fighter.attackFrame;
  if (f < move.startup || f >= move.startup + move.active) return null;
  const front = fighter.x + fighter.facing * (fighter.width / 2);
  return {
    x: fighter.facing === 1 ? front : front - move.range,
    y: fighter.y - move.reachY,
    w: move.range,
    h: move.reachY,
    move,
    kind: fighter.attackKind,
  };
}

function hitboxOverlaps(box, target) {
  const tx0 = target.x - target.width / 2;
  const tx1 = target.x + target.width / 2;
  const ty0 = target.y - target.height;
  const ty1 = target.y;
  return box.x < tx1 && box.x + box.w > tx0 && box.y < ty1 && box.y + box.h > ty0;
}

// Apply a melee hit. Returns a hit report or null when it missed.
export function applyMeleeHit(attacker, defender) {
  const box = activeHitbox(attacker);
  if (!box || attacker.attackHasHit) return null;
  if (!hitboxOverlaps(box, defender)) return null;
  attacker.attackHasHit = true;
  return resolveHit(attacker, defender, box.move, box.kind, false);
}

// Apply a projectile hit. Returns a hit report or null when blocked by nothing.
export function applyProjectileHit(projectile, defender) {
  if (!projectile.hits(defender)) return null;
  projectile.dead = true;
  const move = MOVES.special;
  return resolveHit(projectile.owner, defender, move, 'special', true);
}

function resolveHit(attacker, defender, move, kind, isProjectile) {
  const counter = defender.state === 'attack';
  let damage = move.damage + (counter ? COUNTER_DAMAGE_BONUS : 0);
  const blocked = defender.guarding && defender.onGround;
  if (blocked) damage = Math.max(CHIP_DAMAGE, Math.round(damage * BLOCK_DAMAGE_FACTOR));
  defender.hp = Math.max(0, defender.hp - damage);
  const kb = (move.knockback + (counter ? COUNTER_KNOCKBACK_BONUS : 0)) * (blocked ? 0.4 : 1);
  defender.vx = attacker.facing * kb;
  if (!defender.onGround) defender.vx *= 1.4;
  defender.state = blocked ? 'blockstun' : 'hit';
  defender.stateFrame = 0;
  defender.attackKind = null;
  const report = {
    kind,
    damage,
    blocked,
    counter,
    ko: defender.hp <= 0,
    isProjectile,
    x: defender.x - attacker.facing * (defender.width / 2 + 6),
    y: defender.y - defender.height * 0.6,
  };
  defender.lastHit = report;
  return report;
}

export function updateFighter(fighter, input, opponent, projectiles) {
  fighter.animTime += 1;
  if (fighter.specialCooldown > 0) fighter.specialCooldown -= 1;
  fighter.stateFrame += 1;

  // Face the opponent while standing on the ground and not attacking.
  if (fighter.onGround && fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'blockstun') {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case 'idle':
    case 'walk': {
      fighter.crouching = input.guard;
      fighter.guarding = input.guard;
      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;
      // Walking backwards while holding guard keeps the block up.
      if (input.guard && moveDir !== 0) moveDir = 0;
      fighter.vx = moveDir * fighter.def.walkSpeed;
      fighter.state = moveDir !== 0 ? 'walk' : 'idle';
      if (input.jump && fighter.onGround) {
        fighter.vy = fighter.def.jumpVelocity;
        fighter.onGround = false;
        fighter.state = 'jump';
      } else if (input.jab) {
        startAttack(fighter, 'jab');
      } else if (input.heavy) {
        startAttack(fighter, 'heavy');
      } else if (input.special) {
        startAttack(fighter, 'special');
      }
      break;
    }
    case 'jump': {
      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;
      fighter.vx = moveDir * fighter.def.walkSpeed * 0.85;
      if (input.jab) startAttack(fighter, 'jab');
      else if (input.heavy) startAttack(fighter, 'heavy');
      break;
    }
    case 'attack': {
      fighter.attackFrame += 1;
      const move = MOVES[fighter.attackKind];
      const total = move.startup + move.active + move.recovery;
      if (fighter.attackKind === 'special' && fighter.attackFrame === move.startup) {
        const px = fighter.x + fighter.facing * (fighter.width / 2 + 18);
        const py = fighter.y - fighter.height * 0.62;
        projectiles.push(new Projectile(fighter, px, py, fighter.facing, move));
      }
      if (fighter.attackFrame >= total) {
        fighter.state = fighter.onGround ? 'idle' : 'jump';
        fighter.attackKind = null;
        fighter.stateFrame = 0;
      }
      break;
    }
    case 'hit': {
      fighter.vx *= 0.86;
      if (fighter.stateFrame >= 14) {
        fighter.state = fighter.onGround ? 'idle' : 'jump';
        fighter.stateFrame = 0;
      }
      break;
    }
    case 'blockstun': {
      fighter.vx *= 0.8;
      if (fighter.stateFrame >= 8) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
      break;
    }
    case 'ko': {
      fighter.vx *= 0.9;
      break;
    }
    default:
      break;
  }

  // Dash: double-tap a direction for a quick burst (12 frames).
  if (fighter.state === 'idle' || fighter.state === 'walk') {
    let tapDir = 0;
    if (input.leftPressed) tapDir = -1;
    if (input.rightPressed) tapDir = 1;
    if (tapDir !== 0) {
      // animTime is a per-fighter frame clock that never resets.
      if (tapDir === fighter.lastTapDir && fighter.animTime - fighter.lastTapFrame < 20 && fighter.dashFrames <= 0) {
        fighter.dashDir = tapDir;
        fighter.dashFrames = DASH_FRAMES;
      }
      fighter.lastTapDir = tapDir;
      fighter.lastTapFrame = fighter.animTime;
    }
  }
  if (fighter.dashFrames > 0) {
    fighter.dashFrames -= 1;
    fighter.vx = fighter.dashDir * DASH_SPEED;
  }

  // Physics.
  fighter.vy += GRAVITY;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (fighter.y >= GROUND_Y) {
    fighter.y = GROUND_Y;
    fighter.vy = 0;
    if (!fighter.onGround) {
      fighter.onGround = true;
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
    }
  }
  // Keep fighters inside the arena and apart.
  fighter.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, fighter.x));
  const minGap = (fighter.width + opponent.width) / 2 + 4;
  if (Math.abs(fighter.x - opponent.x) < minGap && Math.abs(fighter.y - opponent.y) < 120) {
    const push = (minGap - Math.abs(fighter.x - opponent.x)) / 2;
    const dir = fighter.x >= opponent.x ? 1 : -1;
    fighter.x += push * dir;
    fighter.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, fighter.x));
  }
  if (fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'blockstun' && fighter.state !== 'ko') {
    fighter.vx = 0;
  }
}

export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = GROUND_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = MAX_HP;
  fighter.state = 'idle';
  fighter.stateFrame = 0;
  fighter.attackKind = null;
  fighter.attackHasHit = false;
  fighter.attackFrame = 0;
  fighter.onGround = true;
  fighter.guarding = false;
  fighter.crouching = false;
  fighter.specialCooldown = 0;
  fighter.lastHit = null;
  fighter.dashDir = 0;
  fighter.dashFrames = 0;
  fighter.lastTapDir = 0;
  fighter.lastTapFrame = -999;
}
