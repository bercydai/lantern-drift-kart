// Procedural Web Audio API synthesizer: engine growl, drift tire screech, 3-tier spark chimes,
// turbo whoosh, item roulette ticks, single-spin impact, countdown beeps, and victory fanfare.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.screechGain = null;
    this.screechFilter = null;
    this.ready = false;
  }

  unlock() {
    if (this.ready || this.muted) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      const master = this.ctx.createGain();
      master.gain.value = 0.28;
      master.connect(this.ctx.destination);
      this.master = master;

      // Engine sawtooth + triangle sub oscillator
      this.engineOsc = this.ctx.createOscillator();
      this.engineSub = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineSub.type = 'triangle';
      const engFilter = this.ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 420;
      this.engFilter = engFilter;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0001;
      this.engineOsc.connect(engFilter);
      this.engineSub.connect(engFilter);
      engFilter.connect(this.engineGain);
      this.engineGain.connect(master);
      this.engineOsc.start();
      this.engineSub.start();

      // Drift tire noise generator
      const noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 1.5, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;
      this.screechFilter = this.ctx.createBiquadFilter();
      this.screechFilter.type = 'bandpass';
      this.screechFilter.frequency.value = 1450;
      this.screechFilter.Q.value = 3.5;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0.0001;
      noiseSrc.connect(this.screechFilter);
      this.screechFilter.connect(this.screechGain);
      this.screechGain.connect(master);
      noiseSrc.start();

      this.ready = true;
    } catch {
      this.ready = false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.28, this.ctx.currentTime, 0.04);
    }
  }

  updateContinuous(speedRatio, drifting, driftTier, boosting, active) {
    if (!this.ready || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.45, speedRatio));
    const baseFreq = 58 + clamped * 126 + (boosting ? 34 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, t, 0.05);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.05);
    this.engFilter.frequency.setTargetAtTime(280 + clamped * 680 + (boosting ? 420 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(active ? 0.14 + clamped * 0.08 : 0.03, t, 0.08);

    const screechVol = active && drifting ? 0.09 + driftTier * 0.035 : 0.0001;
    this.screechGain.gain.setTargetAtTime(screechVol, t, 0.05);
    this.screechFilter.frequency.setTargetAtTime(1250 + driftTier * 360, t, 0.06);
  }

  playTone(freq, duration = 0.14, type = 'triangle', volume = 0.22, slideTo = null) {
    if (!this.ready || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + duration);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playCountdown(isGo) {
    if (isGo) {
      this.playTone(880, 0.32, 'sawtooth', 0.26, 1320);
      this.playTone(440, 0.34, 'triangle', 0.22, 660);
    } else {
      this.playTone(440, 0.16, 'triangle', 0.22, 420);
    }
  }

  playDriftTier(tier) {
    const pitches = [523.25, 659.25, 880];
    const f = pitches[Math.min(2, tier - 1)] || 523.25;
    this.playTone(f, 0.13, 'triangle', 0.24, f * 1.18);
  }

  playBoost() {
    this.playTone(220, 0.34, 'sawtooth', 0.22, 620);
    this.playTone(330, 0.28, 'triangle', 0.18, 740);
  }

  playItemPickup() {
    this.playTone(587, 0.09, 'sine', 0.2, 880);
    setTimeout(() => this.playTone(784, 0.11, 'sine', 0.2, 1175), 65);
  }

  playSpinHit() {
    this.playTone(340, 0.36, 'sawtooth', 0.28, 95);
    this.playTone(680, 0.22, 'square', 0.14, 180);
  }

  playShortcut() {
    this.playTone(523, 0.12, 'triangle', 0.24, 659);
    setTimeout(() => this.playTone(784, 0.16, 'triangle', 0.24, 1046), 90);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.28, 'triangle', 0.24, n * 1.02), i * 110);
    });
  }
}
