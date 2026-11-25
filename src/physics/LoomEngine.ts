import Matter from "matter-js";
import type { DrawPhase, Participant } from "@/types/lottery";
import { YarnSpriteCache } from "@/physics/yarnSprites";

const { Bodies, Body, Composite, Engine } = Matter;

interface BallRecord {
  participantId: string;
  ballLabel: string;
  isGold: boolean;
  body: Matter.Body;
}

interface ExtractingBall {
  participantId: string;
  ballLabel: string;
  isGold: boolean;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  angle: number;
  startTime: number;
  durationMs: number;
  isSpecialGlow: boolean;
  currentX: number;
  currentY: number;
  progress: number;
  done: boolean;
}

interface SparkMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  gold: boolean;
}

export interface LoomEngineCallbacks {
  onFpsUpdate?: (fps: number) => void;
  onExtractionComplete?: () => void;
}

const WALL_THICKNESS = 140;
const FIXED_DT_MS = 1000 / 60;

export class LoomEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine: Matter.Engine;
  private walls: Matter.Body[] = [];
  private balls = new Map<string, BallRecord>();
  private extracting: ExtractingBall[] = [];
  private sparks: SparkMote[] = [];
  private sprites = new YarnSpriteCache();

  private width = 900;
  private height = 560;
  private dpr = 1;
  private ballRadius = 15;

  private phase: DrawPhase = "idle";
  private windStrength = 0; // 0..1
  private spotlightAlpha = 0; // 0..1
  private elapsedSec = 0;
  private rafId: number | null = null;
  private lastFrameTime = 0;
  private accumulatorMs = 0;

  // FPS telemetry
  private frameCounter = 0;
  private fpsWindowStart = 0;
  private currentFps = 60;
  private lowPerfMode = false;

  private callbacks: LoomEngineCallbacks;
  private extractionNotified = false;
  private isGrandSpotlight = false;

  // Deterministic animation phase noise (strictly visual/physics turbulence — NEVER used for winner selection)
  private animSeed = 0x517cc1b7;

  constructor(canvas: HTMLCanvasElement, callbacks: LoomEngineCallbacks = {}) {
    this.canvas = canvas;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) {
      throw new Error("Could not initialize 2D rendering context for LoomEngine");
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.engine = Engine.create({
      gravity: { x: 0, y: 1.12, scale: 0.001 },
      positionIterations: 4,
      velocityIterations: 3,
      enableSleeping: false,
    });

    this.resize(canvas.clientWidth || 900, canvas.clientHeight || 560);
  }

  private nextAnimRand(): number {
    this.animSeed = (Math.imul(this.animSeed, 1664525) + 1013904223) >>> 0;
    return this.animSeed / 0x100000000;
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    this.fpsWindowStart = this.lastFrameTime;
    this.frameCounter = 0;

    const loop = (now: number) => {
      const rawDt = Math.min(34, Math.max(0, now - this.lastFrameTime));
      this.lastFrameTime = now;
      this.elapsedSec += rawDt / 1000;

      // Update FPS every 600ms
      this.frameCounter++;
      if (now - this.fpsWindowStart >= 600) {
        const fps = Math.round((this.frameCounter * 1000) / (now - this.fpsWindowStart));
        this.currentFps = fps;
        this.lowPerfMode = fps < 28;
        this.callbacks.onFpsUpdate?.(fps);
        this.frameCounter = 0;
        this.fpsWindowStart = now;
      }

      this.stepSimulation(rawDt, now);
      this.render(now);

      this.rafId = window.requestAnimationFrame(loop);
    };

    this.rafId = window.requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
    this.balls.clear();
    this.extracting = [];
    this.sparks = [];
    this.sprites.clear();
  }

  public getBallRadius(): number {
    return this.ballRadius;
  }

  public getCurrentFps(): number {
    return this.currentFps;
  }

  public resize(cssWidth: number, cssHeight: number): void {
    const safeW = Math.max(240, Math.round(cssWidth));
    const safeH = Math.max(240, Math.round(cssHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (safeW === this.width && safeH === this.height && dpr === this.dpr) {
      return;
    }

    const oldW = this.width;
    const oldH = this.height;
    this.width = safeW;
    this.height = safeH;
    this.dpr = dpr;

    this.canvas.width = Math.round(safeW * dpr);
    this.canvas.height = Math.round(safeH * dpr);

    this.rebuildWalls();

    // Scale existing ball positions proportionally into the new chamber bounds
    if (this.balls.size > 0 && oldW > 0 && oldH > 0) {
      const scaleX = safeW / oldW;
      const scaleY = safeH / oldH;
      for (const rec of this.balls.values()) {
        const nx = Math.max(
          this.ballRadius + 4,
          Math.min(safeW - this.ballRadius - 4, rec.body.position.x * scaleX),
        );
        const ny = Math.max(
          this.ballRadius + 4,
          Math.min(safeH - this.ballRadius - 4, rec.body.position.y * scaleY),
        );
        Body.setPosition(rec.body, { x: nx, y: ny });
      }
      this.recomputeRadiusForCount(this.balls.size);
    } else {
      this.sprites.configure(this.ballRadius, this.dpr);
    }
  }

  private rebuildWalls(): void {
    if (this.walls.length > 0) {
      Composite.remove(this.engine.world, this.walls);
      this.walls = [];
    }

    const w = this.width;
    const h = this.height;
    const t = WALL_THICKNESS;
    const wallOpts: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      restitution: 0.72,
      friction: 0.04,
      frictionStatic: 0.08,
      slop: 0.02,
    };

    const floor = Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, wallOpts);
    const ceiling = Bodies.rectangle(w / 2, -t / 2, w + t * 2, t, wallOpts);
    const leftWall = Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, wallOpts);
    const rightWall = Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, wallOpts);

    // Angled bottom corner deflectors so balls slide toward the bottom air nozzles
    const cornerSize = Math.min(72, w * 0.075);
    const leftCorner = Bodies.rectangle(cornerSize * 0.25, h - cornerSize * 0.25, cornerSize, 26, {
      ...wallOpts,
      angle: Math.PI / 5,
    });
    const rightCorner = Bodies.rectangle(w - cornerSize * 0.25, h - cornerSize * 0.25, cornerSize, 26, {
      ...wallOpts,
      angle: -Math.PI / 5,
    });

    this.walls = [floor, ceiling, leftWall, rightWall, leftCorner, rightCorner];
    Composite.add(this.engine.world, this.walls);
  }

  private computeIdealRadius(ballCount: number): number {
    const count = Math.max(1, ballCount);
    // Target ~56% pile fill so 500 balls have generous bouncing airspace above
    const chamberArea = this.width * this.height;
    const packingEfficiency = 0.78;
    const targetFill = 0.56;
    const maxRadius = Math.sqrt(
      (chamberArea * targetFill * packingEfficiency) / (count * Math.PI),
    );
    // Keep diameter near 28-34px (radius 14-17px) on 1080p, scaling down gracefully on smaller viewports
    return Math.max(8.5, Math.min(17, Math.floor(maxRadius * 2) / 2));
  }

  private recomputeRadiusForCount(ballCount: number): void {
    const ideal = this.computeIdealRadius(ballCount);
    if (Math.abs(ideal - this.ballRadius) < 0.75) {
      this.sprites.configure(this.ballRadius, this.dpr);
      return;
    }

    const ratio = ideal / this.ballRadius;
    this.ballRadius = ideal;
    this.sprites.configure(this.ballRadius, this.dpr);

    for (const rec of this.balls.values()) {
      Body.scale(rec.body, ratio, ratio);
    }
  }

  /**
   * Synchronizes the physics world with the currently eligible participants.
   * Only spawns new balls and removes eliminated/confirmed ones.
   */
  public syncParticipants(
    eligible: readonly Participant[],
    goldenIds: ReadonlySet<string>,
  ): void {
    const desiredIds = new Set(eligible.map((p) => p.id));

    // Remove balls no longer eligible
    for (const [id, rec] of this.balls.entries()) {
      if (!desiredIds.has(id)) {
        Composite.remove(this.engine.world, rec.body);
        this.balls.delete(id);
      }
    }

    // Update target radius for the new count
    this.ballRadius = this.computeIdealRadius(eligible.length);
    this.sprites.configure(this.ballRadius, this.dpr);

    // If radius changed significantly on existing bodies, rebuild cleanly
    const needsFreshSpawn =
      this.balls.size > 0 &&
      Math.abs(
        ((this.balls.values().next().value?.body.circleRadius ?? this.ballRadius) -
          this.ballRadius),
      ) > 1.25;

    if (needsFreshSpawn) {
      for (const rec of this.balls.values()) {
        Composite.remove(this.engine.world, rec.body);
      }
      this.balls.clear();
    }

    const toAdd: Participant[] = [];
    for (const p of eligible) {
      const existing = this.balls.get(p.id);
      if (existing) {
        existing.ballLabel = p.ballLabel;
        existing.isGold = goldenIds.has(p.id);
      } else {
        toAdd.push(p);
      }
    }

    if (toAdd.length === 0) return;

    const r = this.ballRadius;
    const usableW = Math.max(r * 4, this.width - r * 4);
    const cols = Math.max(4, Math.floor(usableW / (r * 2.15)));
    const newBodies: Matter.Body[] = [];

    for (let i = 0; i < toAdd.length; i++) {
      const p = toAdd[i]!;
      const col = i % cols;
      const row = Math.floor(i / cols);

      const jitterX = (this.nextAnimRand() - 0.5) * r * 0.7;
      const x = Math.max(
        r + 8,
        Math.min(
          this.width - r - 8,
          r * 2 + (col + 0.5) * (usableW / cols) + jitterX,
        ),
      );
      const y = Math.max(
        r + 6,
        Math.min(
          this.height - r - 12,
          this.height - r * 2 - row * (r * 1.92) - this.nextAnimRand() * r * 0.4,
        ),
      );

      const body = Bodies.circle(x, y, r, {
        restitution: 0.78,
        friction: 0.03,
        frictionAir: 0.008,
        density: 0.0022,
        slop: 0.02,
      });

      this.balls.set(p.id, {
        participantId: p.id,
        ballLabel: p.ballLabel,
        isGold: goldenIds.has(p.id),
        body,
      });
      newBodies.push(body);

      // Warm up sprite cache incrementally
      this.sprites.getBallSprite(p.id, p.ballLabel, goldenIds.has(p.id));
    }

    Composite.add(this.engine.world, newBodies);
  }

  /**
   * Stage 1 Cascade: Drops all 500 yarn balls from upper hopper bands so they
   * tumble down and pile onto the carpet base dramatically.
   */
  public triggerCascadeDrop(): void {
    const records = Array.from(this.balls.values());
    if (records.length === 0) return;

    const r = this.ballRadius;
    const usableW = Math.max(r * 4, this.width - r * 4);
    const cols = Math.max(6, Math.floor(usableW / (r * 2.08)));

    for (let i = 0; i < records.length; i++) {
      const rec = records[i]!;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = Math.max(
        r + 8,
        Math.min(
          this.width - r - 8,
          r * 2 + (col + 0.5) * (usableW / cols) + (this.nextAnimRand() - 0.5) * r,
        ),
      );
      // Pack cleanly in upper 58% of the chamber so they fall & pile energetically
      const y = Math.max(
        r + 4,
        Math.min(
          this.height * 0.62,
          r * 1.4 + row * (r * 1.35) + this.nextAnimRand() * r * 0.6,
        ),
      );

      Body.setPosition(rec.body, { x, y });
      Body.setVelocity(rec.body, {
        x: (this.nextAnimRand() - 0.5) * 4.5,
        y: 1.5 + this.nextAnimRand() * 3.5,
      });
      Body.setAngularVelocity(rec.body, (this.nextAnimRand() - 0.5) * 0.18);
    }
  }

  public setPhase(phase: DrawPhase, options?: { isGrand?: boolean }): void {
    this.phase = phase;
    if (options?.isGrand !== undefined) {
      this.isGrandSpotlight = options.isGrand;
    }
    if (phase === "idle") {
      this.extracting = [];
      this.extractionNotified = false;
      this.isGrandSpotlight = false;
    }
  }

  /**
   * Stage 4 Extraction: Pulls the cryptographically pre-selected winner ball(s)
   * out of the pile, lights them with golden aura, and glides them into the top golden suction tube.
   */
  public startExtraction(winnerIds: readonly string[], isGrandPrize: boolean): void {
    this.phase = "ascending";
    this.isGrandSpotlight = isGrandPrize;
    this.extracting = [];
    this.extractionNotified = false;

    const now = performance.now();
    const tubeX = this.width / 2;
    const tubeY = -this.ballRadius * 2.4;

    winnerIds.forEach((id, idx) => {
      const rec = this.balls.get(id);
      const startX = rec ? rec.body.position.x : tubeX + (idx - winnerIds.length / 2) * 32;
      const startY = rec ? rec.body.position.y : this.height * 0.62;
      const angle = rec ? rec.body.angle : 0;
      const isGold = rec?.isGold ?? false;
      const label = rec?.ballLabel ?? id;

      if (rec) {
        Composite.remove(this.engine.world, rec.body);
        this.balls.delete(id);
      }

      // Curved suction trajectory sweeping toward center vortex then shooting up the tube
      const sideBias = startX < tubeX ? -1 : 1;
      const ctrlX = tubeX + sideBias * Math.min(120, Math.abs(startX - tubeX) * 0.55);
      const ctrlY = Math.min(startY - 90, this.height * 0.28);

      this.extracting.push({
        participantId: id,
        ballLabel: label,
        isGold,
        startX,
        startY,
        ctrlX,
        ctrlY,
        endX: tubeX,
        endY: tubeY,
        angle,
        startTime: now + idx * 230,
        durationMs: 1380,
        isSpecialGlow: isGrandPrize || isGold,
        currentX: startX,
        currentY: startY,
        progress: 0,
        done: false,
      });
    });

    if (this.extracting.length === 0) {
      this.extractionNotified = true;
      this.callbacks.onExtractionComplete?.();
    }
  }

  private stepSimulation(rawDtMs: number, now: number): void {
    // Smooth transitions for wind & spotlight
    const targetWind = this.phase === "agitating" ? 1 : 0;
    const windLerp = this.phase === "agitating" ? 0.08 : 0.06;
    this.windStrength += (targetWind - this.windStrength) * windLerp;

    const targetSpot =
      this.phase === "spotlight" || this.phase === "ascending" ? 1 : 0;
    this.spotlightAlpha += (targetSpot - this.spotlightAlpha) * 0.075;

    // Fixed-timestep physics accumulator
    this.accumulatorMs += rawDtMs;
    let subSteps = 0;
    while (this.accumulatorMs >= FIXED_DT_MS && subSteps < 3) {
      this.applyChamberForces();
      Engine.update(this.engine, FIXED_DT_MS);
      this.enforceSafetyBounds();
      this.accumulatorMs -= FIXED_DT_MS;
      subSteps++;
    }

    // Update extracting winner balls along smooth quadratic bezier spline
    if (this.extracting.length > 0) {
      let allDone = true;
      for (const eb of this.extracting) {
        if (now < eb.startTime) {
          allDone = false;
          continue;
        }
        const tRaw = Math.min(1, (now - eb.startTime) / eb.durationMs);
        // Dramatic ease: brief magnetic hover/glow then swift suction upward
        const t =
          tRaw < 0.25
            ? 0.08 * (tRaw / 0.25)
            : 0.08 + 0.92 * Math.pow((tRaw - 0.25) / 0.75, 2.15);

        const inv = 1 - t;
        eb.currentX = inv * inv * eb.startX + 2 * inv * t * eb.ctrlX + t * t * eb.endX;
        eb.currentY = inv * inv * eb.startY + 2 * inv * t * eb.ctrlY + t * t * eb.endY;
        eb.angle += 0.14;
        eb.progress = tRaw;
        eb.done = tRaw >= 1;

        if (!eb.done) {
          allDone = false;
          // Emit golden sparkle trail during suction
          if (!this.lowPerfMode && this.sparks.length < 140) {
            const count = eb.isSpecialGlow ? 2 : 1;
            for (let s = 0; s < count; s++) {
              this.sparks.push({
                x: eb.currentX + (this.nextAnimRand() - 0.5) * this.ballRadius,
                y: eb.currentY + (this.nextAnimRand() - 0.5) * this.ballRadius,
                vx: (this.nextAnimRand() - 0.5) * 1.8,
                vy: 0.6 + this.nextAnimRand() * 2.2,
                alpha: 0.95,
                size: 2 + this.nextAnimRand() * 3.5,
                gold: true,
              });
            }
          }
        }
      }

      if (allDone && !this.extractionNotified) {
        this.extractionNotified = true;
        this.callbacks.onExtractionComplete?.();
      }
    }

    // Ambient golden air motes while wind is blowing
    if (
      this.windStrength > 0.25 &&
      !this.lowPerfMode &&
      this.sparks.length < 65 &&
      this.nextAnimRand() < 0.45
    ) {
      this.sparks.push({
        x: this.width * (0.1 + this.nextAnimRand() * 0.8),
        y: this.height - 6,
        vx: (this.nextAnimRand() - 0.5) * 2.5,
        vy: -(4 + this.nextAnimRand() * 6),
        alpha: 0.55,
        size: 1.5 + this.nextAnimRand() * 2.5,
        gold: this.nextAnimRand() > 0.35,
      });
    }

    // Update spark particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i]!;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= 0.024;
      if (sp.alpha <= 0 || sp.y < -20 || sp.y > this.height + 20) {
        this.sparks.splice(i, 1);
      }
    }
  }

  private applyChamberForces(): void {
    const w = this.width;
    const h = this.height;
    const t = this.elapsedSec;

    if (this.windStrength > 0.02) {
      // Three oscillating bottom air nozzles + swirling cross-current
      const nozzle1X = w * (0.24 + 0.08 * Math.sin(t * 2.7));
      const nozzle2X = w * (0.5 + 0.12 * Math.cos(t * 2.1));
      const nozzle3X = w * (0.76 + 0.08 * Math.sin(t * 3.1 + 1.4));
      const jetRadius = w * 0.22;

      for (const rec of this.balls.values()) {
        const body = rec.body;
        const { x, y } = body.position;
        const mass = body.mass;

        // Height factor: strongest jet impulse near the carpet floor
        const floorProximity = Math.max(0.15, (y / h) * (y / h));

        const d1 = Math.abs(x - nozzle1X);
        const d2 = Math.abs(x - nozzle2X);
        const d3 = Math.abs(x - nozzle3X);
        const nearNozzle =
          Math.max(0, 1 - d1 / jetRadius) +
          Math.max(0, 1 - d2 / jetRadius) * 1.15 +
          Math.max(0, 1 - d3 / jetRadius);

        // Swirling vortex: lift in center/jets, gently roll down edges for continuous churn
        const dxCenter = (x - w / 2) / (w / 2); // -1..1
        const dyCenter = (y - h / 2) / (h / 2); // -1..1

        const upwardJet = -(0.0029 + nearNozzle * 0.0044) * floorProximity;
        const swirlX =
          (-dyCenter * 0.0018 * Math.sin(t * 1.6) - dxCenter * 0.0009) +
          (this.nextAnimRand() - 0.5) * 0.0028;
        const gustY = (this.nextAnimRand() - 0.54) * 0.0022;

        Body.applyForce(body, body.position, {
          x: swirlX * mass * this.windStrength,
          y: (upwardJet + gustY) * mass * this.windStrength,
        });

        // Subtle spin boost during turbulence
        if (Math.abs(body.angularVelocity) < 0.2) {
          Body.setAngularVelocity(
            body,
            body.angularVelocity + (this.nextAnimRand() - 0.5) * 0.035 * this.windStrength,
          );
        }
      }
    } else if (this.phase === "spotlight" || this.phase === "ascending") {
      // Gentle calm damping during dramatic suspense
      for (const rec of this.balls.values()) {
        Body.setVelocity(rec.body, {
          x: rec.body.velocity.x * 0.965,
          y: rec.body.velocity.y * 0.965,
        });
      }
    }
  }

  /**
   * Anti-tunneling guarantee: caps max speed and hard-clamps coordinates
   * strictly inside the visible chamber bounds.
   */
  private enforceSafetyBounds(): void {
    const r = this.ballRadius;
    const minX = r + 1;
    const maxX = this.width - r - 1;
    const minY = r + 1;
    const maxY = this.height - r - 1;
    const maxSpeed = Math.min(r * 0.88, 14.2);
    const maxSpeedSq = maxSpeed * maxSpeed;

    for (const rec of this.balls.values()) {
      const b = rec.body;
      const vx = b.velocity.x;
      const vy = b.velocity.y;
      const speedSq = vx * vx + vy * vy;

      if (speedSq > maxSpeedSq) {
        const scale = maxSpeed / Math.sqrt(speedSq);
        Body.setVelocity(b, { x: vx * scale, y: vy * scale });
      }

      let px = b.position.x;
      let py = b.position.y;
      let clamped = false;
      if (px < minX) {
        px = minX;
        clamped = true;
      } else if (px > maxX) {
        px = maxX;
        clamped = true;
      }
      if (py < minY) {
        py = minY;
        clamped = true;
      } else if (py > maxY) {
        py = maxY;
        clamped = true;
      }
      if (clamped) {
        Body.setPosition(b, { x: px, y: py });
      }
    }
  }

  private render(now: number): void {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const w = this.width;
    const h = this.height;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 1. Subtle interior glass depth (stays crisp on both dark & light themes)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "rgba(255, 255, 255, 0.05)");
    bgGrad.addColorStop(0.6, "rgba(54, 58, 85, 0.04)");
    bgGrad.addColorStop(1, "rgba(34, 37, 56, 0.14)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle bottom air jet glow lines during agitation
    if (this.windStrength > 0.05) {
      ctx.save();
      ctx.globalAlpha = this.windStrength * 0.28;
      const jetGrad = ctx.createLinearGradient(0, h, 0, h * 0.45);
      jetGrad.addColorStop(0, "rgba(212, 197, 158, 0.68)");
      jetGrad.addColorStop(0.5, "rgba(175, 156, 113, 0.18)");
      jetGrad.addColorStop(1, "rgba(175, 156, 113, 0)");
      ctx.fillStyle = jetGrad;
      ctx.fillRect(0, h * 0.45, w, h * 0.55);
      ctx.restore();
    }

    // 3. Fast batched draw of all 500 yarn balls using cached offscreen sprites (ZERO fillText)
    const r = this.ballRadius;
    const diam = r * 2;
    for (const rec of this.balls.values()) {
      const sprite = this.sprites.getBallSprite(
        rec.participantId,
        rec.ballLabel,
        rec.isGold,
      );
      if (!sprite) continue;

      const { x, y } = rec.body.position;
      const angle = rec.body.angle;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      ctx.setTransform(cos * dpr, sin * dpr, -sin * dpr, cos * dpr, x * dpr, y * dpr);
      ctx.drawImage(sprite, -r, -r, diam, diam);
    }

    // Reset transform to logical CSS space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 4. Dramatic champagne-gold spotlight beam during suspense & extraction
    if (this.spotlightAlpha > 0.02) {
      ctx.save();
      // Dim outer chamber edges to focus attention
      ctx.fillStyle = `rgba(22, 25, 42, ${0.46 * this.spotlightAlpha})`;
      ctx.fillRect(0, 0, w, h);

      // Volumetric champagne-gold cone descending from suction tube mouth
      const sway = Math.sin(now * 0.0022) * (w * 0.035);
      const beamGrad = ctx.createLinearGradient(w / 2, 0, w / 2, h);
      beamGrad.addColorStop(
        0,
        this.isGrandSpotlight
          ? `rgba(242, 232, 206, ${0.52 * this.spotlightAlpha})`
          : `rgba(212, 197, 158, ${0.4 * this.spotlightAlpha})`,
      );
      beamGrad.addColorStop(0.65, `rgba(175, 156, 113, ${0.18 * this.spotlightAlpha})`);
      beamGrad.addColorStop(1, "rgba(175, 156, 113, 0)");

      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 44, 0);
      ctx.lineTo(w / 2 + 44, 0);
      ctx.lineTo(w / 2 + w * 0.36 + sway, h);
      ctx.lineTo(w / 2 - w * 0.36 + sway, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Golden spark & wool-mote particles
    if (this.sparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const sp of this.sparks) {
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.fillStyle = sp.gold ? "#F5D984" : "#F5EFE6";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Glowing ascending winner ball(s) gliding into the top golden tube
    for (const eb of this.extracting) {
      if (eb.done || now < eb.startTime) continue;

      const scale = 1.05 + eb.progress * 0.45;
      const drawR = r * scale;

      // Radiant golden aura around the winning ball
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glowRadius = drawR * (eb.isSpecialGlow ? 3.4 : 2.5);
      const glow = ctx.createRadialGradient(
        eb.currentX,
        eb.currentY,
        drawR * 0.3,
        eb.currentX,
        eb.currentY,
        glowRadius,
      );
      glow.addColorStop(0, "rgba(255, 246, 200, 0.95)");
      glow.addColorStop(0.35, "rgba(201, 162, 77, 0.65)");
      glow.addColorStop(1, "rgba(201, 162, 77, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(eb.currentX, eb.currentY, glowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Render winning ball sprite (switches to radiant gold sprite for special/grand highlight)
      const sprite = this.sprites.getBallSprite(
        eb.participantId,
        eb.ballLabel,
        eb.isGold || eb.isSpecialGlow,
      );
      if (sprite) {
        const cos = Math.cos(eb.angle);
        const sin = Math.sin(eb.angle);
        ctx.setTransform(
          cos * dpr,
          sin * dpr,
          -sin * dpr,
          cos * dpr,
          eb.currentX * dpr,
          eb.currentY * dpr,
        );
        ctx.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    // 7. Subtle curved glass reflection highlight on left & right interior walls
    ctx.save();
    const glossLeft = ctx.createLinearGradient(0, 0, 44, 0);
    glossLeft.addColorStop(0, "rgba(255, 248, 232, 0.11)");
    glossLeft.addColorStop(1, "rgba(255, 248, 232, 0)");
    ctx.fillStyle = glossLeft;
    ctx.fillRect(0, 0, 44, h);

    const glossRight = ctx.createLinearGradient(w - 32, 0, w, 0);
    glossRight.addColorStop(0, "rgba(255, 248, 232, 0)");
    glossRight.addColorStop(1, "rgba(255, 248, 232, 0.08)");
    ctx.fillStyle = glossRight;
    ctx.fillRect(w - 32, 0, 32, h);
    ctx.restore();
  }
}
