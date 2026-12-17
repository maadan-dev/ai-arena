(() => {
  const AA = (globalThis.AIArena = globalThis.AIArena || {});

  class ArenaAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    haptic(pattern) {
      if (this.muted) return;
      try {
        if (navigator.vibrate) navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browsers
      }
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tap() {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.035);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.045);
    }

    hit(combo = 1, crit = false) {
      this.haptic(crit ? [18, 25, 35] : 18);
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const base = 360 + Math.min(combo, 6) * 55;
      const notes = crit ? [base, base * 1.25, base * 1.5] : [base, base * 1.25];
      notes.forEach((freq, i) => {
        const start = t + i * 0.048;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.11, start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    }

    miss() {
      this.haptic([45, 30, 45]);
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, t);
      osc.frequency.exponentialRampToValueAtTime(92, t + 0.2);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, t);

      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    }

    powerup() {
      this.haptic(15);
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.14);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    victory() {
      this.haptic([25, 40, 25, 40, 60]);
      const ctx = this.ensure();
      if (!ctx) return;
      const base = ctx.currentTime;
      [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
        const start = base + idx * 0.08;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.12, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.52);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.55);
      });
    }

    defeat() {
      this.haptic([60, 40, 80]);
      const ctx = this.ensure();
      if (!ctx) return;
      const base = ctx.currentTime;
      [293.66, 261.63, 220.0].forEach((freq, idx) => {
        const start = base + idx * 0.11;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.09, start);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    }
  }

  AA.Audio = new ArenaAudio();
})();
