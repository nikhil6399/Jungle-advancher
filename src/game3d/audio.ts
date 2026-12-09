class RunnerAudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setPreferences(sound: boolean, music: boolean): void {
    this.soundEnabled = sound;
    this.musicEnabled = music;
    if (!music) {
      this.stopMusic();
    } else if (this.playing) {
      this.startMusic();
    }
  }

  public setGameplayMusicActive(active: boolean): void {
    this.playing = active;
    if (active && this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  private playTone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.14,
    delay = 0
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 720, 0.055, 'triangle', 0.11);
  }

  public playSwipe(): void {
    this.playTone(320, 480, 0.07, 'sine', 0.08);
  }

  public playJump(): void {
    this.playTone(270, 620, 0.16, 'sine', 0.15);
  }

  public playSlide(): void {
    this.playTone(360, 160, 0.14, 'triangle', 0.11);
  }

  public playCoin(): void {
    this.playTone(987.77, 987.77, 0.06, 'sine', 0.12, 0);
    this.playTone(1318.51, 1318.51, 0.12, 'sine', 0.12, 0.05);
  }

  public playBanana(): void {
    this.playTone(523.25, 523.25, 0.07, 'triangle', 0.14, 0);
    this.playTone(659.25, 659.25, 0.07, 'triangle', 0.14, 0.05);
    this.playTone(783.99, 783.99, 0.13, 'triangle', 0.15, 0.1);
  }

  public playPowerUp(): void {
    [440, 554.37, 659.25, 880].forEach((f, i) =>
      this.playTone(f, f * 1.03, 0.14, 'triangle', 0.14, i * 0.055)
    );
  }

  public playCheckpoint(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.playTone(f, f, 0.18, 'sine', 0.15, i * 0.07)
    );
  }

  public playShieldBreak(): void {
    this.playTone(620, 220, 0.2, 'triangle', 0.14);
  }

  public playHurt(): void {
    this.playTone(260, 95, 0.22, 'sawtooth', 0.11);
  }

  public playGameOver(): void {
    [440, 392, 349.23, 261.63].forEach((f, i) =>
      this.playTone(f, f * 0.96, 0.22, 'triangle', 0.13, i * 0.14)
    );
  }

  private startMusic(): void {
    if (this.musicTimer !== null || !this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Energetic adventure marimba + tribal bass groove
    const lead = [
      523.25, 659.25, 783.99, 659.25,
      880.0, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99,
      1046.5, 880.0, 783.99, 659.25,
    ];
    const bass = [
      130.81, 0, 196.0, 130.81,
      146.83, 0, 220.0, 146.83,
      110.0, 0, 164.81, 110.0,
      98.0, 146.83, 196.0, 146.83,
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.playing || document.hidden) return;
      const c = this.ensureContext();
      if (!c) return;
      const idx = this.stepIdx % lead.length;
      this.stepIdx++;
      const now = c.currentTime;

      const l = lead[idx];
      if (l > 0) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(l, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.042, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      }

      const b = bass[idx];
      if (b > 0) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(b, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.04, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    }, 175);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audio = new RunnerAudioEngine();
