// Ember Clash — effects.js
// Hit sparks, particles, floating combat text and screen shake.
// Purely visual: the game reads these each frame and draws them.

export function createEffects() {
  const particles = [];
  const texts = [];
  let shakeTime = 0;
  let shakePower = 0;
  let flashTime = 0;

  function spawnSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.9);
      particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1.5,
        life: 0,
        maxLife: 14 + Math.random() * 14,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  function spawnRing(x, y, color) {
    particles.push({ kind: 'ring', x, y, life: 0, maxLife: 16, size: 6, color });
  }

  function spawnEmbers(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      particles.push({
        kind: 'ember',
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.6 - Math.random() * 1.2,
        life: 0,
        maxLife: 50 + Math.random() * 50,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  return {
    particles,
    texts,
    shake(power, frames) {
      shakePower = Math.max(shakePower, power);
      shakeTime = Math.max(shakeTime, frames);
    },
    flash(frames) {
      flashTime = Math.max(flashTime, frames);
    },
    hitBurst(x, y, color, heavy) {
      spawnSparks(x, y, color, heavy ? 26 : 14, heavy ? 8 : 5.5);
      spawnSparks(x, y, '#ffffff', heavy ? 10 : 5, heavy ? 5 : 3.5);
      spawnRing(x, y, color);
      this.shake(heavy ? 9 : 4, heavy ? 10 : 6);
    },
    blockSpark(x, y) {
      spawnSparks(x, y, '#9fd8ff', 8, 3.5);
      this.shake(2, 4);
    },
    projectileTrail(x, y, color) {
      particles.push({
        kind: 'spark', x, y,
        vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5,
        life: 0, maxLife: 12, size: 3 + Math.random() * 3, color,
      });
    },
    koBurst(x, y) {
      spawnSparks(x, y, '#ffd23f', 40, 10);
      spawnSparks(x, y, '#ff5a2a', 24, 7);
      spawnRing(x, y, '#ffffff');
      this.shake(14, 18);
      this.flash(5);
    },
    ambientEmbers(x, y, color) {
      spawnEmbers(x, y, color, 1);
    },
    popup(x, y, text, color, big) {
      texts.push({ x, y, text, color, life: 0, maxLife: big ? 70 : 45, big: !!big });
    },
    update() {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.kind === 'spark') {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.25;
          p.vx *= 0.96;
        } else if (p.kind === 'ember') {
          p.x += p.vx + Math.sin((p.life + p.y) * 0.05) * 0.4;
          p.y += p.vy;
        } else if (p.kind === 'ring') {
          p.size += 4;
        }
        if (p.life >= p.maxLife) particles.splice(i, 1);
      }
      for (let i = texts.length - 1; i >= 0; i--) {
        const t = texts[i];
        t.life += 1;
        t.y -= 0.9;
        if (t.life >= t.maxLife) texts.splice(i, 1);
      }
      if (shakeTime > 0) shakeTime -= 1;
      if (flashTime > 0) flashTime -= 1;
      if (shakeTime === 0) shakePower = 0;
    },
    shakeOffset() {
      if (shakeTime <= 0) return { x: 0, y: 0 };
      const s = shakePower * (shakeTime / 12);
      return {
        x: (Math.random() - 0.5) * s * 2,
        y: (Math.random() - 0.5) * s * 2,
      };
    },
    flashAlpha() {
      return flashTime > 0 ? 0.35 * (flashTime / 5) : 0;
    },
    clear() {
      particles.length = 0;
      texts.length = 0;
      shakeTime = 0;
      shakePower = 0;
      flashTime = 0;
    },
  };
}
