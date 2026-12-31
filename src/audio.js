const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

export class SoundEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
    this.master = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.32 : 0, this.context.currentTime, 0.015);
    }
  }

  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.context) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        this.context = new AudioContextClass();
        this.master = this.context.createGain();
        this.master.gain.value = 0.32;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    } catch {
      this.context = null;
      this.master = null;
    }
  }

  _tone(frequency, startOffset, duration, { type = 'sine', volume = 0.2, endFrequency = null } = {}) {
    if (!this.enabled || !this.context || !this.master) return;
    try {
      const now = this.context.currentTime + startOffset;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    } catch {
      // Audio is enhancement only; gameplay never depends on it.
    }
  }

  click() {
    this._tone(540, 0, 0.07, { type: 'triangle', volume: 0.11, endFrequency: 680 });
  }

  hit(index, quality, overdrive) {
    this.unlock();
    const note = SCALE[index % SCALE.length];
    this._tone(note, 0, 0.24, { type: 'sine', volume: quality === 'perfect' ? 0.25 : 0.18 });
    this._tone(note * 2, 0.025, 0.2, { type: 'triangle', volume: quality === 'perfect' ? 0.1 : 0.055 });
    if (quality === 'perfect') this._tone(note * 3, 0.055, 0.28, { type: 'sine', volume: 0.055 });
    if (overdrive) this._tone(note * 1.5, 0.04, 0.18, { type: 'sine', volume: 0.06 });
  }

  miss() {
    this._tone(170, 0, 0.24, { type: 'sawtooth', volume: 0.11, endFrequency: 82 });
  }

  overdrive() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((note, index) => this._tone(note, index * 0.07, 0.36, { type: 'triangle', volume: 0.13 }));
  }

  jackpot() {
    [659.25, 880, 1046.5, 1318.5].forEach((note, index) => {
      this._tone(note, index * 0.045, 0.34, { type: index % 2 ? 'sine' : 'triangle', volume: index === 3 ? 0.105 : 0.14 });
    });
  }

  cometBurst() {
    this._tone(148, 0, 0.62, { type: 'sawtooth', volume: 0.13, endFrequency: 48 });
    this._tone(196, 0.02, 0.48, { type: 'triangle', volume: 0.12, endFrequency: 392 });
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((note, index) => {
      this._tone(note, 0.12 + index * 0.055, 0.48, { type: index % 2 ? 'sine' : 'triangle', volume: 0.115 });
    });
  }

  gameover() {
    [392, 329.63, 261.63].forEach((note, index) => this._tone(note, index * 0.13, 0.42, { type: 'sine', volume: 0.12 }));
  }
}
