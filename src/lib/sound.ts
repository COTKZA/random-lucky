import { Howl, Howler } from "howler";

class SoundManager {
  private drumroll: Howl | null = null;
  private tension: Howl | null = null;
  private suction: Howl | null = null;
  private ballPop: Howl | null = null;
  private celebrate: Howl | null = null;
  private grandFanfare: Howl | null = null;
  private initialized = false;
  private muted = false;
  private volume = 0.85;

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
