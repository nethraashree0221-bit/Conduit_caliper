export class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopMusic();
    }
  }

  playTone(freq, duration, type = "sine", volume = 0.08) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playPass() {
    this.playTone(523.25, 0.12, "triangle", 0.09);
    setTimeout(() => this.playTone(659.25, 0.16, "triangle", 0.09), 70);
  }

  playFail() {
    this.playTone(196, 0.18, "sawtooth", 0.07);
    setTimeout(() => this.playTone(146.83, 0.22, "sawtooth", 0.07), 90);
  }

  playSort() {
    this.playTone(783.99, 0.1, "sine", 0.08);
  }

  playHazard() {
    this.playTone(110, 0.25, "square", 0.08);
  }

  playLevelComplete() {
    this.playTone(523.25, 0.12, "triangle", 0.1);
    setTimeout(() => this.playTone(659.25, 0.12, "triangle", 0.1), 100);
    setTimeout(() => this.playTone(783.99, 0.24, "triangle", 0.1), 200);
  }

  startMusic() {
    if (!this.enabled || this.musicTimer) return;
    this.ensureContext();
    const bassNotes = [110, 110, 130.81, 146.83, 110, 110, 98, 123.47];
    this.musicTimer = setInterval(() => {
      if (!this.enabled) return;
      const note = bassNotes[this.musicStep % bassNotes.length];
      this.playTone(note, 0.35, "sine", 0.03);
      this.musicStep += 1;
    }, 450);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
