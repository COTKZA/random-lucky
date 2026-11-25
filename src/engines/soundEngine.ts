/**
 * Pure Web Audio API synthesizer for the 3D Gacha Lucky Draw machine.
 * Requires no external audio files and supports 100% offline execution.
 */
export class SoundEngine {
  private ctx: AudioContext | null;
  private enabled: boolean;
  private noiseBuffer: AudioBuffer | null;

  constructor(initialEnabled = true) {
    this.ctx = null;
    this.enabled = initialEnabled;
    this.noiseBuffer = null;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = new AudioCtx();
      this.noiseBuffer = null;
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Bright metallic coin insertion chime.
   */
  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const tones = [
      { freq: 1860, endFreq: 1920, delay: 0, dur: 0.16, gain: 0.14 },
      { freq: 2480, endFreq: 2540, delay: 0.055, dur: 0.24, gain: 0.12 },
    ];

    for (const t of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(t.freq, now + t.delay);
      osc.frequency.exponentialRampToValueAtTime(
        t.endFreq,
        now + t.delay + t.dur,
      );

      gain.gain.setValueAtTime(0.0001, now + t.delay);
      gain.gain.linearRampToValueAtTime(t.gain, now + t.delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t.delay + t.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t.delay);
      osc.stop(now + t.delay + t.dur + 0.02);
    }
  }

  /**
   * Mechanical rotary knob gear ratchet tick.
   */
  public playRatchet(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(540 + Math.random() * 70, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.04);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(3.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.07, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.035);
  }

  /**
   * Acrylic capsule rattle sound inside the glass chamber.
   */
  public playRattle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(950 + Math.random() * 1150, now);
    filter.Q.setValueAtTime(5.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now, Math.random() * 0.25, 0.06);
  }

  /**
   * Capsule chute drop and PUSH flap release thump.
   */
  public playChuteDrop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(240, now);
    thump.frequency.exponentialRampToValueAtTime(72, now + 0.14);

    thumpGain.gain.setValueAtTime(0.2, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.18);

    const clack = ctx.createOscillator();
    const clackGain = ctx.createGain();
    clack.type = "triangle";
    clack.frequency.setValueAtTime(780, now + 0.04);
    clack.frequency.exponentialRampToValueAtTime(340, now + 0.11);

    clackGain.gain.setValueAtTime(0.09, now + 0.04);
    clackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    clack.connect(clackGain);
    clackGain.connect(ctx.destination);
    clack.start(now + 0.04);
    clack.stop(now + 0.13);
  }

  /**
   * Suspenseful rising-pitch capsule wobble sound (step 1..N).
   */
  public playCapsuleShake(step: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const baseFreq = 310 + Math.min(step, 6) * 55;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.08);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    const rattle = ctx.createBufferSource();
    rattle.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1250 + step * 180, now);
    filter.Q.setValueAtTime(4.2, now);

    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(0.08, now);
    rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    rattle.connect(filter);
    filter.connect(rGain);
    rGain.connect(ctx.destination);
    rattle.start(now, 0, 0.075);
  }

  /**
   * Crisp pop & golden sparkle chime when the hero capsule splits open.
   */
  public playCapsuleOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = "sine";
    pop.frequency.setValueAtTime(360, now);
    pop.frequency.exponentialRampToValueAtTime(980, now + 0.09);

    popGain.gain.setValueAtTime(0.18, now);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    pop.connect(popGain);
    popGain.connect(ctx.destination);
    pop.start(now);
    pop.stop(now + 0.16);

    const chimes = [1318.5, 1760.0, 2093.0];
    chimes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + 0.03 + i * 0.035);
      g.gain.setValueAtTime(0.0001, now + 0.03 + i * 0.035);
      g.gain.linearRampToValueAtTime(0.08, now + 0.045 + i * 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 + i * 0.035);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.03 + i * 0.035);
      osc.stop(now + 0.3 + i * 0.035);
    });
  }

  /**
   * Celebratory champagne-gold brass & bell fanfare for winners.
   */
  public playFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, delay: 0.0, dur: 0.28, gain: 0.12 },
      { freq: 659.25, delay: 0.09, dur: 0.28, gain: 0.12 },
      { freq: 783.99, delay: 0.18, dur: 0.3, gain: 0.13 },
      { freq: 1046.5, delay: 0.27, dur: 0.72, gain: 0.15 },
      { freq: 783.99, delay: 0.27, dur: 0.65, gain: 0.08 },
      { freq: 1318.51, delay: 0.34, dur: 0.75, gain: 0.09 },
      { freq: 1567.98, delay: 0.41, dur: 0.85, gain: 0.07 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(n.freq, now + n.delay);

      overtone.type = "sine";
      overtone.frequency.setValueAtTime(n.freq * 2, now + n.delay);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.28, now + n.delay);

      gain.gain.setValueAtTime(0.0001, now + n.delay);
      gain.gain.linearRampToValueAtTime(n.gain, now + n.delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.dur);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + n.delay);
      overtone.start(now + n.delay);
      osc.stop(now + n.delay + n.dur + 0.04);
      overtone.stop(now + n.delay + n.dur + 0.04);
    }
  }

  /**
   * Short mechanical/digital clock tick for stage & winner countdown timers.
   */
  public playTimerTick(urgent = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = urgent ? "triangle" : "sine";
    osc.frequency.setValueAtTime(urgent ? 1180 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 640 : 480, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.11 : 0.07, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Distinct double-chime bell alert when a countdown timer expires.
   */
  public playTimerEnd(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chimes = [
      { freq: 987.77, delay: 0.0, dur: 0.35, gain: 0.15 },
      { freq: 1479.98, delay: 0.0, dur: 0.35, gain: 0.06 },
      { freq: 987.77, delay: 0.22, dur: 0.55, gain: 0.15 },
      { freq: 1479.98, delay: 0.22, dur: 0.55, gain: 0.07 },
    ];

    for (const c of chimes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(c.freq, now + c.delay);

      gain.gain.setValueAtTime(0.0001, now + c.delay);
      gain.gain.linearRampToValueAtTime(c.gain, now + c.delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + c.delay + c.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + c.delay);
      osc.stop(now + c.delay + c.dur + 0.04);
    }
  }

  public dispose(): void {
    if (this.ctx && this.ctx.state !== "closed") {
      void this.ctx.close();
    }
    this.ctx = null;
    this.noiseBuffer = null;
  }
}
