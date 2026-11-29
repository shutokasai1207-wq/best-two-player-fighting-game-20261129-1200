// Ember Clash — audio.js
// Synthesized sound effects and music with plain WebAudio.
// No audio files, no network: every sound is built from oscillators.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      return true;
    } catch (err) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, when = 0) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (err) {
      // Audio is best-effort; never break the game.
    }
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime + when;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0);
    } catch (err) {
      // Best effort only.
    }
  }

  // A driving 8-step bass + lead loop in A minor, 132 bpm.
  const BASS = [110, 0, 110, 130.8, 98, 0, 123.5, 146.8];
  const LEAD = [440, 523.3, 659.3, 523.3, 587.3, 659.3, 783.99, 659.3];

  function startMusic() {
    if (!ensure() || musicTimer) return;
    const stepDur = 60 / 132 / 2;
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      const bass = BASS[musicStep % BASS.length];
      const lead = LEAD[musicStep % LEAD.length];
      if (bass) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = bass;
        g.gain.setValueAtTime(0.5, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + stepDur * 0.95);
        osc.connect(g);
        g.connect(musicGain);
        osc.start();
        osc.stop(ctx.currentTime + stepDur);
      }
      if (musicStep % 2 === 0 && lead) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = lead / 2;
        g.gain.setValueAtTime(0.12, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + stepDur * 1.8);
        osc.connect(g);
        g.connect(musicGain);
        osc.start();
        osc.stop(ctx.currentTime + stepDur * 1.8);
      }
      musicStep += 1;
    }, stepDur * 1000);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() {
      ensure();
    },
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    swing() { tone(320, 0.09, 'sawtooth', 0.18, 140); noise(0.07, 0.1, 2400); },
    heavySwing() { tone(180, 0.16, 'sawtooth', 0.25, 70); noise(0.12, 0.16, 1400); },
    hit() { tone(220, 0.12, 'square', 0.3, 60); noise(0.1, 0.3, 3000); },
    heavyHit() { tone(140, 0.22, 'square', 0.4, 40); noise(0.18, 0.4, 1800); },
    block() { tone(520, 0.08, 'triangle', 0.25, 380); noise(0.05, 0.12, 5000); },
    jump() { tone(260, 0.14, 'sine', 0.2, 520); },
    dash() { noise(0.1, 0.14, 3200); },
    special() { tone(660, 0.3, 'sawtooth', 0.22, 180); tone(990, 0.2, 'square', 0.1, 2400, 0.05); },
    ko() {
      tone(90, 0.7, 'sawtooth', 0.4, 30);
      noise(0.5, 0.4, 900);
      tone(440, 0.5, 'square', 0.12, 880, 0.1);
    },
    roundStart() { tone(523, 0.12, 'square', 0.2); tone(784, 0.2, 'square', 0.22, null, 0.12); },
    roundWin() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, null, i * 0.12));
    },
    select() { tone(660, 0.08, 'triangle', 0.2, 880); },
    counter() { tone(880, 0.1, 'square', 0.25, 1760); tone(1174, 0.16, 'square', 0.2, null, 0.08); },
  };
}
