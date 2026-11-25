import { BRAND_COLORS } from "@/constants/brand";

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tiltPhase: number;
  tiltSpeed: number;
  shape: "rect" | "circle" | "diamond";
  opacity: number;
}

const CONFETTI_PALETTE: readonly string[] = [
  BRAND_COLORS.goldPrimary,
  BRAND_COLORS.goldLight,
  BRAND_COLORS.goldChampagne,
  BRAND_COLORS.christmasRedBright,
  BRAND_COLORS.christmasPineLight,
  BRAND_COLORS.white,
  BRAND_COLORS.navyHighlight,
];

/**
 * HiDPI + Delta-time normalized HTML5 Canvas confetti engine using brand colors.
 */
export class ConfettiEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private particles: ConfettiParticle[];
  private rafId: number | null;
  private lastTime: number;
  private width: number;
  private height: number;
  private resizeObserver: ResizeObserver | null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.particles = [];
    this.rafId = null;
    this.lastTime = 0;
    this.width = 0;
    this.height = 0;
    this.resizeObserver = null;

    this.resize();
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas);
    }
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(1, Math.floor(rect.height || window.innerHeight));

    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);

    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public burst(intensity = 1): void {
    this.resize();
    const count = Math.round(140 * intensity);
    const w = this.width;
    const h = this.height;

    const origins = [
      { x: w * 0.16, y: h * 0.78, angleMin: -1.35, angleMax: -0.45 },
      { x: w * 0.84, y: h * 0.78, angleMin: -2.7, angleMax: -1.78 },
      { x: w * 0.5, y: h * 0.36, angleMin: -Math.PI, angleMax: 0 },
    ];

    const shapes: Array<"rect" | "circle" | "diamond"> = [
      "rect",
      "rect",
      "diamond",
      "circle",
    ];

    for (let i = 0; i < count; i += 1) {
      const origin = origins[i % origins.length];
      const angle =
        origin.angleMin + Math.random() * (origin.angleMax - origin.angleMin);
      const speed = 420 + Math.random() * 680;
      this.particles.push({
        x: origin.x + (Math.random() - 0.5) * 44,
        y: origin.y + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        w: 7 + Math.random() * 7,
        h: 5 + Math.random() * 6,
        color:
          CONFETTI_PALETTE[
            Math.floor(Math.random() * CONFETTI_PALETTE.length)
          ],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 8,
        tiltPhase: Math.random() * Math.PI * 2,
        tiltSpeed: 4 + Math.random() * 6,
        shape: shapes[i % shapes.length],
        opacity: 1,
      });
    }

    if (this.rafId === null) {
      this.lastTime = performance.now();
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number): void => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateAndDraw(dt);

    if (this.particles.length > 0) {
      this.rafId = window.requestAnimationFrame(this.tick);
    } else {
      this.rafId = null;
      this.ctx?.clearRect(0, 0, this.width, this.height);
    }
  };

  private updateAndDraw(dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.width, this.height);

    const gravity = 820;
    const drag = Math.pow(0.985, dt * 60);
    const alive: ConfettiParticle[] = [];

    for (const p of this.particles) {
      p.vx *= drag;
      p.vy = p.vy * drag + gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotationSpeed * dt;
      p.tiltPhase += p.tiltSpeed * dt;

      if (p.y > this.height * 0.85) {
        p.opacity = Math.max(0, p.opacity - dt * 1.4);
      }

      if (p.y < this.height + 60 && p.opacity > 0.02) {
        alive.push(p);
        this.drawParticle(ctx, p);
      }
    }

    this.particles = alive;
  }

  private drawParticle(
    ctx: CanvasRenderingContext2D,
    p: ConfettiParticle,
  ): void {
    const tiltScale = Math.cos(p.tiltPhase);
    ctx.save();
    ctx.globalAlpha = p.opacity;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.scale(1, Math.abs(tiltScale) * 0.85 + 0.15);
    ctx.fillStyle = p.color;

    if (p.shape === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === "diamond") {
      ctx.beginPath();
      ctx.moveTo(0, -p.h * 0.7);
      ctx.lineTo(p.w * 0.65, 0);
      ctx.lineTo(0, p.h * 0.7);
      ctx.lineTo(-p.w * 0.65, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.restore();
  }

  public dispose(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.particles = [];
    this.ctx?.clearRect(0, 0, this.width, this.height);
  }
}
