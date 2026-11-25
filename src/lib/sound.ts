import { Howl, Howler } from "howler";

class SoundManager {
  private drumroll: Howl | null = null;
  private tension: Howl | null = null;
  private suction: Howl | null = null;
  private ballPop: Howl | null = null;
  private celebrate: Howl | null = null;
  private grandFanfare: Howl | null = null;
  private audioCtx: AudioContext | null = null;
  private initialized = false;
  private muted = false;
  private volume = 0.85;

  private getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.audioCtx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      this.audioCtx = new Ctor();
    }
    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private ensureInit(): void {
    if (this.initialized || typeof window === "undefined") {
      return;
    }
    this.initialized = true;
    Howler.volume(this.volume);
    Howler.mute(this.muted);

    this.drumroll = new Howl({
      src: ["/sounds/drumroll.wav"],
      loop: true,
      volume: 0.78,
      preload: true,
    });
    this.tension = new Howl({
      src: ["/sounds/tension.wav"],
      volume: 0.65,
      preload: true,
    });
    this.suction = new Howl({
      src: ["/sounds/suction.wav"],
      volume: 0.72,
      preload: true,
    });
    this.ballPop = new Howl({
      src: ["/sounds/ball-pop.wav"],
      volume: 0.8,
      preload: true,
    });
    this.celebrate = new Howl({
      src: ["/sounds/celebrate.wav"],
      volume: 0.85,
      preload: true,
    });
    this.grandFanfare = new Howl({
      src: ["/sounds/grand-fanfare.wav"],
      volume: 0.92,
      preload: true,
    });
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    Howler.volume(this.volume);
  }

  public playDrumroll(): void {
    this.ensureInit();
    if (!this.drumroll) return;
    this.drumroll.stop();
    this.drumroll.volume(0.78);
    this.drumroll.play();
  }

  public fadeOutDrumroll(durationMs = 700): void {
    if (!this.drumroll || !this.drumroll.playing()) return;
    const currentVol = this.drumroll.volume();
    this.drumroll.fade(currentVol, 0, durationMs);
    window.setTimeout(() => {
      this.drumroll?.stop();
    }, durationMs + 50);
  }

  public playTension(): void {
    this.ensureInit();
    this.tension?.stop();
    this.tension?.play();
  }

  public playSuction(): void {
    this.ensureInit();
    this.suction?.stop();
    this.suction?.play();
  }

  public playBallPop(): void {
    this.ensureInit();
    this.ballPop?.stop();
    this.ballPop?.play();
  }

  public playCelebrate(isSpecial: boolean): void {
    this.ensureInit();
    if (isSpecial) {
      this.grandFanfare?.stop();
      this.grandFanfare?.play();
    } else {
      this.celebrate?.stop();
      this.celebrate?.play();
    }
  }

  public playCountdownTick(urgent = false): void {
    if (this.muted || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(urgent ? 980 : 740, now);

    const peak = this.volume * (urgent ? 0.22 : 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playCountdownExpired(): void {
    if (this.muted || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 659.25, start: 0, dur: 0.18 },
      { freq: 440, start: 0.17, dur: 0.34 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      const peak = this.volume * 0.24;
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.linearRampToValueAtTime(peak, now + note.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + note.start + note.dur,
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  }

  public stopAll(): void {
    this.drumroll?.stop();
    this.tension?.stop();
    this.suction?.stop();
    this.ballPop?.stop();
    this.celebrate?.stop();
    this.grandFanfare?.stop();
  }
}

export const soundManager = new SoundManager();
