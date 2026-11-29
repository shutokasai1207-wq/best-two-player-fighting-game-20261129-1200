// Ember Clash — config.js
// All tuning constants for the game: screen, fighters, moves, rounds.
// One file, one job: numbers only, no logic.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = VIEW_W - 70;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.6;
export const DASH_SPEED = 11;
export const DASH_FRAMES = 12;
export const JUMP_VELOCITY = -15.5;
export const MAX_HP = 100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;
export const HITSTOP_SPECIAL = 6;

// Move table. startup/active/recovery are in frames at 60fps.
// range is the reach of the hitbox in front of the fighter.
export const MOVES = {
  jab: {
    name: 'Ember Jab',
    startup: 5, active: 3, recovery: 9,
    damage: 6, range: 78, reachY: 74, knockback: 3.5, hitstop: HITSTOP_LIGHT,
  },
  heavy: {
    name: 'Crushing Blow',
    startup: 13, active: 4, recovery: 20,
    damage: 13, range: 118, reachY: 82, knockback: 8, hitstop: HITSTOP_HEAVY,
  },
  special: {
    name: 'Fireball / Gale Blade',
    startup: 11, active: 2, recovery: 22,
    damage: 9, range: 60, reachY: 60, knockback: 5, hitstop: HITSTOP_SPECIAL,
    cooldownFrames: 150, projectileSpeed: 9.5, projectileDamage: 10,
  },
};

export const BLOCK_DAMAGE_FACTOR = 0.12;
export const CHIP_DAMAGE = 1;
export const COUNTER_DAMAGE_BONUS = 4;
export const COUNTER_KNOCKBACK_BONUS = 4;

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Knight of the Living Flame',
    color: '#ff5a2a',
    colorDark: '#b3270e',
    accent: '#ffb347',
    projectileColor: '#ff7a1a',
    height: 132,
    width: 56,
    walkSpeed: WALK_SPEED,
    jumpVelocity: JUMP_VELOCITY,
    specialName: 'Emberfire Bolt',
    intro: 'A wandering knight whose sword burns with a fire that never dies.',
  },
  tempest: {
    id: 'tempest',
    name: 'TEMPEST',
    title: 'Storm Dancer of the High Peaks',
    color: '#2fa8ff',
    colorDark: '#0d4f9e',
    accent: '#7fe3ff',
    projectileColor: '#59c8ff',
    height: 126,
    width: 52,
    walkSpeed: WALK_SPEED + 0.4,
    jumpVelocity: JUMP_VELOCITY - 0.5,
    specialName: 'Gale Blade',
    intro: 'A martial artist who rides the storm wind and strikes like lightning.',
  },
};

export const STAGE = {
  name: 'Skyforge Isle',
  subtitle: 'a floating island above the clouds',
};
