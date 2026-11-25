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
  teaseX: number;
  teaseY: number;
  tubeEntryY: number;
  tubeExitY: number;
  startAngle: number;
  startTime: number;
  teaseDurationMs: number;
  shootDurationMs: number;
  isSpecialGlow: boolean;
  isSingleHero: boolean;
  currentX: number;
  currentY: number;
  currentAngle: number;
  currentRadius: number;
  inTube: boolean;
  suctionSoundFired: boolean;
  dockedNotified: boolean;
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

interface WindRibbon {
  x: number;
  y: number;
  speedY: number;
  length: number;
  phase: number;
  alpha: number;
}

export interface SetPhaseOptions {
  isGrand?: boolean;
  windDurationMs?: number;
  targetWinnerIds?: readonly string[];
  spotlightDurationMs?: number;
}

export interface DockedBallEvent {
  participantId: string;
  ballLabel: string;
  isGold: boolean;
}

export interface LoomEngineCallbacks {
  onFpsUpdate?: (fps: number) => void;
  onBallShootStart?: () => void;
  onBallDocked?: (ball: DockedBallEvent) => void;
  onExtractionComplete?: () => void;
}

const WALL_THICKNESS = 140;
const FIXED_DT_MS = 1000 / 60;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

export class LoomEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine: Matter.Engine;
  private walls: Matter.Body[] = [];
  private balls = new Map<string, BallRecord>();
  private extracting: ExtractingBall[] = [];
  private sparks: SparkMote[] = [];
  private windRibbons: WindRibbon[] = [];
  private sprites = new YarnSpriteCache();

  private width = 900;
  private height = 560;
  private dpr = 1;
  private ballRadius = 15;

  private phase: DrawPhase = "idle";
  private windStrength = 0; // 0..1
  private vortexBlend = 0; // 0..1 (transitions burst chaos -> swirling vortex)
  private spotlightAlpha = 0; // 0..1
  private elapsedSec = 0;
  private phaseStartTime = 0;
  private windDurationMs = 6000;
  private spotlightDurationMs = 1500;
  private targetWinnerIds: string[] = [];

  // Hunting spotlight current world coordinates
  private spotX = 450;
  private spotY = 280;
  private spotlightLocked = false;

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
    this.seedWindRibbons();
  }

  private nextAnimRand(): number {
    this.animSeed = (Math.imul(this.animSeed, 1664525) + 1013904223) >>> 0;
    return this.animSeed / 0x100000000;
  }

  private getTubeMetrics() {
    const boreWidth = Math.max(46, Math.min(62, this.ballRadius * 3.5));
    const tubeHeight = Math.max(88, Math.min(132, Math.round(this.height * 0.21)));
    return {
      centerX: this.width / 2,
      boreWidth,
      tubeHeight,
    };
  }

  private seedWindRibbons(): void {
    this.windRibbons = [];
    for (let i = 0; i < 16; i++) {
      this.windRibbons.push({
        x: this.width * (0.08 + this.nextAnimRand() * 0.84),
        y: this.height * this.nextAnimRand(),
        speedY: 4.5 + this.nextAnimRand() * 5.5,
        length: 48 + this.nextAnimRand() * 72,
        phase: this.nextAnimRand() * Math.PI * 2,
        alpha: 0.14 + this.nextAnimRand() * 0.22,
      });
    }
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
    this.windRibbons = [];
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
    this.spotX = safeW / 2;
    this.spotY = safeH * 0.55;

    this.canvas.width = Math.round(safeW * dpr);
    this.canvas.height = Math.round(safeH * dpr);

    this.rebuildWalls();
    this.seedWindRibbons();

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

    const cornerSize = Math.min(72, w * 0.075);
    const leftCorner = Bodies.rectangle(
      cornerSize * 0.25,
      h - cornerSize * 0.25,
      cornerSize,
      26,
      { ...wallOpts, angle: Math.PI / 5 },
    );
    const rightCorner = Bodies.rectangle(
      w - cornerSize * 0.25,
      h - cornerSize * 0.25,
      cornerSize,
      26,
      { ...wallOpts, angle: -Math.PI / 5 },
    );

    this.walls = [floor, ceiling, leftWall, rightWall, leftCorner, rightCorner];
    Composite.add(this.engine.world, this.walls);
  }

  private computeIdealRadius(ballCount: number): number {
    const count = Math.max(1, ballCount);
    const chamberArea = this.width * this.height;
    const packingEfficiency = 0.78;
    const targetFill = 0.56;
    const maxRadius = Math.sqrt(
      (chamberArea * targetFill * packingEfficiency) / (count * Math.PI),
    );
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

  public syncParticipants(
    eligible: readonly Participant[],
    goldenIds: ReadonlySet<string>,
  ): void {
    const desiredIds = new Set(eligible.map((p) => p.id));

    for (const [id, rec] of this.balls.entries()) {
      if (!desiredIds.has(id)) {
        Composite.remove(this.engine.world, rec.body);
        this.balls.delete(id);
      }
    }

    this.ballRadius = this.computeIdealRadius(eligible.length);
    this.sprites.configure(this.ballRadius, this.dpr);

    const needsFreshSpawn =
      this.balls.size > 0 &&
      Math.abs(
        (this.balls.values().next().value?.body.circleRadius ?? this.ballRadius) -
          this.ballRadius,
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
      this.sprites.getBallSprite(p.id, p.ballLabel, goldenIds.has(p.id));
    }

    Composite.add(this.engine.world, newBodies);
  }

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

  public setPhase(phase: DrawPhase, options?: SetPhaseOptions): void {
    this.phase = phase;
    this.phaseStartTime = performance.now();

    if (options?.isGrand !== undefined) {
      this.isGrandSpotlight = options.isGrand;
    }
    if (options?.windDurationMs !== undefined) {
      this.windDurationMs = Math.max(3000, options.windDurationMs);
    }
    if (options?.spotlightDurationMs !== undefined) {
      this.spotlightDurationMs = Math.max(800, options.spotlightDurationMs);
    }
    if (options?.targetWinnerIds !== undefined) {
      this.targetWinnerIds = [...options.targetWinnerIds];
    }

    if (phase === "spotlight") {
      this.spotlightLocked = false;
    }

    if (phase === "idle") {
      this.extracting = [];
      this.extractionNotified = false;
      this.isGrandSpotlight = false;
      this.targetWinnerIds = [];
      this.spotlightLocked = false;
      this.vortexBlend = 0;
    }
  }

  /**
   * 2-Phase Theatrical Extraction:
   * - Phase A: Winning ball levitates to center stage & enlarges upright so the entire hall
   *   can read its ball number (#252) and erupt in anticipation!
   * - Phase B: Ball aligns under the clear glass pneumatic tube and rockets straight up
   *   THROUGH the transparent tube into the top brass receiver!
   */
  public startExtraction(winnerIds: readonly string[], isGrandPrize: boolean): void {
    this.phase = "ascending";
    this.phaseStartTime = performance.now();
    this.isGrandSpotlight = isGrandPrize;
    this.targetWinnerIds = [...winnerIds];
    this.extracting = [];
    this.extractionNotified = false;

    const now = performance.now();
    const { centerX, tubeHeight } = this.getTubeMetrics();
    const isSingle = winnerIds.length === 1;
    const staggerMs = winnerIds.length <= 5 ? 360 : 240;

    winnerIds.forEach((id, idx) => {
      const rec = this.balls.get(id);
      const startX = rec
        ? rec.body.position.x
        : centerX + (idx - winnerIds.length / 2) * 32;
      const startY = rec ? rec.body.position.y : this.height * 0.62;
      const startAngle = rec ? rec.body.angle : 0;
      const isGold = rec?.isGold ?? false;
      const label = rec?.ballLabel ?? id;

      if (rec) {
        Composite.remove(this.engine.world, rec.body);
        this.balls.delete(id);
      }

      // Pre-warm high-res hero sprite so zoomed ball number is crystal clear
      this.sprites.getHeroBallSprite(id, label, isGold || isGrandPrize);

      this.extracting.push({
        participantId: id,
        ballLabel: label,
        isGold,
        startX,
        startY,
        teaseX: centerX,
        teaseY: isSingle ? Math.max(tubeHeight + 92, this.height * 0.45) : tubeHeight + 68,
        tubeEntryY: tubeHeight,
        tubeExitY: -this.ballRadius * 2.6,
        startAngle,
        startTime: now + idx * staggerMs,
        teaseDurationMs: isSingle ? (isGrandPrize ? 1450 : 1220) : 560,
        shootDurationMs: isSingle ? 640 : 480,
        isSpecialGlow: isGrandPrize || isGold,
        isSingleHero: isSingle,
        currentX: startX,
        currentY: startY,
        currentAngle: startAngle,
        currentRadius: this.ballRadius,
        inTube: false,
        suctionSoundFired: false,
        dockedNotified: false,
        done: false,
      });
    });

    if (this.extracting.length === 0) {
      this.extractionNotified = true;
      this.callbacks.onExtractionComplete?.();
    }
  }

  private getPrimaryTargetPos(): { x: number; y: number } | null {
    const primaryId = this.targetWinnerIds[0];
    if (!primaryId) return null;
    const rec = this.balls.get(primaryId);
    if (rec) {
      return { x: rec.body.position.x, y: rec.body.position.y };
    }
    const ext = this.extracting[0];
    if (ext && !ext.done) {
      return { x: ext.currentX, y: ext.currentY };
    }
    return null;
  }

  private stepSimulation(rawDtMs: number, now: number): void {
    // 1. Wind & vortex progression
    const targetWind = this.phase === "agitating" ? 1 : 0;
    const windLerp = this.phase === "agitating" ? 0.08 : 0.065;
    this.windStrength += (targetWind - this.windStrength) * windLerp;

    if (this.phase === "agitating") {
      const agitateP = Math.min(1, (now - this.phaseStartTime) / this.windDurationMs);
      // Transition cleanly from chaotic multi-jet bounce (0..0.52) -> dramatic cyclone vortex (0.52..1.0)
      const desiredVortex = agitateP > 0.5 ? Math.min(1, (agitateP - 0.5) / 0.25) : 0;
      this.vortexBlend += (desiredVortex - this.vortexBlend) * 0.08;
    } else {
      this.vortexBlend += (0 - this.vortexBlend) * 0.1;
    }

    // 2. Hunting Spotlight sweep & real coordinate lock-on
    const targetSpotAlpha =
      this.phase === "spotlight" || this.phase === "ascending" ? 1 : 0;
    this.spotlightAlpha += (targetSpotAlpha - this.spotlightAlpha) * 0.085;

    if (this.phase === "spotlight") {
      const p = Math.min(1, (now - this.phaseStartTime) / this.spotlightDurationMs);
      const target = this.getPrimaryTargetPos() ?? {
        x: this.width / 2,
        y: this.height * 0.58,
      };
      if (p < 0.58) {
        // Active sweep searching across the chamber
        const sweepP = p / 0.58;
        const sweepX =
          this.width / 2 + Math.sin(sweepP * Math.PI * 2.5) * (this.width * 0.34);
        const sweepY =
          this.height * 0.58 + Math.cos(sweepP * Math.PI * 2) * (this.height * 0.14);
        this.spotX += (sweepX - this.spotX) * 0.22;
        this.spotY += (sweepY - this.spotY) * 0.22;
      } else {
        // Snap smoothly onto the cryptographically pre-selected winner ball
        const lockP = easeOutCubic((p - 0.58) / 0.42);
        this.spotX += (target.x - this.spotX) * (0.14 + lockP * 0.28);
        this.spotY += (target.y - this.spotY) * (0.14 + lockP * 0.28);
        if (lockP > 0.55) {
          this.spotlightLocked = true;
        }
      }
    } else if (this.phase === "ascending") {
      const target = this.getPrimaryTargetPos() ?? {
        x: this.width / 2,
        y: this.height * 0.35,
      };
      this.spotX += (target.x - this.spotX) * 0.2;
      this.spotY += (target.y - this.spotY) * 0.2;
      this.spotlightLocked = true;
    }

    // 3. Fixed-timestep physics accumulator
    this.accumulatorMs += rawDtMs;
    let subSteps = 0;
    while (this.accumulatorMs >= FIXED_DT_MS && subSteps < 3) {
      this.applyChamberForces();
      Engine.update(this.engine, FIXED_DT_MS);
      this.enforceSafetyBounds();
      this.accumulatorMs -= FIXED_DT_MS;
      subSteps++;
    }

    // 4. Update rising air streamlines during agitation
    if (this.windStrength > 0.05) {
      for (const rib of this.windRibbons) {
        rib.y -= rib.speedY * (0.6 + this.windStrength * 1.1);
        rib.x += Math.sin(this.elapsedSec * 4 + rib.phase) * (1.2 + this.vortexBlend * 2.2);
        if (rib.y + rib.length < 0) {
          rib.y = this.height + 20;
          rib.x = this.width * (0.08 + this.nextAnimRand() * 0.84);
        }
      }
    }

    // 5. Update 2-phase extracting winner balls (Levitate & Tease -> Glass Tube Shoot-Up)
    if (this.extracting.length > 0) {
      const { boreWidth } = this.getTubeMetrics();
      const tubeFitRadius = Math.min(this.ballRadius * 1.45, boreWidth * 0.42);
      const heroTeaseRadius = Math.min(
        50,
        Math.max(this.ballRadius * 2.6, Math.min(this.width, this.height) * 0.088),
      );

      let allDone = true;
      for (const eb of this.extracting) {
        if (now < eb.startTime) {
          allDone = false;
          continue;
        }

        const elapsed = now - eb.startTime;
        const totalDur = eb.teaseDurationMs + eb.shootDurationMs;

        if (elapsed < eb.teaseDurationMs) {
          // Sub-phase A: Levitate from pile to center showcase & enlarge upright for crowd tease
          allDone = false;
          eb.inTube = false;
          const p = elapsed / eb.teaseDurationMs;

          if (eb.isSingleHero) {
            // 0..0.52 lift & enlarge to hero size, 0.52..1.0 dramatic mid-air hover showing #number!
            const liftP = Math.min(1, p / 0.52);
            const easedLift = easeOutCubic(liftP);
            const hoverBob =
              p > 0.52 ? Math.sin(((p - 0.52) / 0.48) * Math.PI * 2) * 5 : 0;

            eb.currentX = eb.startX + (eb.teaseX - eb.startX) * easedLift;
            eb.currentY =
              eb.startY + (eb.teaseY - eb.startY) * easedLift + hoverBob;
            eb.currentRadius =
              this.ballRadius + (heroTeaseRadius - this.ballRadius) * easedLift;
            // Smoothly unwind spin to 0 rad so the ball number reads completely upright!
            const targetAngle = Math.round(eb.startAngle / (Math.PI * 2)) * (Math.PI * 2);
            eb.currentAngle =
              eb.startAngle + (targetAngle - eb.startAngle) * easedLift;
          } else {
            // Batch mode: crisp glide toward mouth of tube while enlarging cleanly
            const eased = easeOutCubic(p);
            eb.currentX = eb.startX + (eb.teaseX - eb.startX) * eased;
            eb.currentY = eb.startY + (eb.teaseY - eb.startY) * eased;
            eb.currentRadius =
              this.ballRadius + (tubeFitRadius * 1.15 - this.ballRadius) * eased;
            const targetAngle = Math.round(eb.startAngle / (Math.PI * 2)) * (Math.PI * 2);
            eb.currentAngle = eb.startAngle + (targetAngle - eb.startAngle) * eased;
          }
        } else if (elapsed < totalDur) {
          // Sub-phase B: High-speed Pneumatic Shoot straight up THROUGH the transparent glass tube!
          allDone = false;
          if (!eb.suctionSoundFired) {
            eb.suctionSoundFired = true;
            this.callbacks.onBallShootStart?.();
          }

          const shootP = (elapsed - eb.teaseDurationMs) / eb.shootDurationMs;
          const easedShoot = easeInOutQuart(shootP);

          eb.currentX = eb.teaseX;
          eb.currentY = eb.teaseY + (eb.tubeExitY - eb.teaseY) * easedShoot;
          eb.inTube = eb.currentY <= eb.tubeEntryY + eb.currentRadius;

          const startRad = eb.isSingleHero ? heroTeaseRadius : tubeFitRadius * 1.15;
          const shrinkP = Math.min(1, shootP / 0.35);
          eb.currentRadius = startRad + (tubeFitRadius - startRad) * easeOutCubic(shrinkP);
          eb.currentAngle += 0.08 * shootP;

          // Emit golden pneumatic trail sparks inside tube
          if (!this.lowPerfMode && this.sparks.length < 130) {
            const count = eb.isSpecialGlow ? 2 : 1;
            for (let s = 0; s < count; s++) {
              this.sparks.push({
                x: eb.currentX + (this.nextAnimRand() - 0.5) * eb.currentRadius * 0.9,
                y: eb.currentY + eb.currentRadius * 0.7,
                vx: (this.nextAnimRand() - 0.5) * 1.2,
                vy: 1.8 + this.nextAnimRand() * 2.6,
                alpha: 0.92,
                size: 1.8 + this.nextAnimRand() * 3,
                gold: true,
              });
            }
          }
        } else {
          // Exited top of glass tube -> dock into showcase tray!
          eb.done = true;
          eb.inTube = false;
          if (!eb.dockedNotified) {
            eb.dockedNotified = true;
            this.callbacks.onBallDocked?.({
              participantId: eb.participantId,
              ballLabel: eb.ballLabel,
              isGold: eb.isGold,
            });
          }
        }
      }

      if (allDone && !this.extractionNotified) {
        this.extractionNotified = true;
        this.callbacks.onExtractionComplete?.();
      }
    }

    // 6. Ambient air motes while wind blows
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
        alpha: 0.5,
        size: 1.4 + this.nextAnimRand() * 2.2,
        gold: this.nextAnimRand() > 0.35,
      });
    }

    // Update spark particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i]!;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= 0.025;
      if (sp.alpha <= 0 || sp.y < -30 || sp.y > this.height + 20) {
        this.sparks.splice(i, 1);
      }
    }
  }

  private applyChamberForces(): void {
    const w = this.width;
    const h = this.height;
    const t = this.elapsedSec;

    if (this.windStrength > 0.02) {
      const nozzle1X = w * (0.24 + 0.08 * Math.sin(t * 2.7));
      const nozzle2X = w * (0.5 + 0.12 * Math.cos(t * 2.1));
      const nozzle3X = w * (0.76 + 0.08 * Math.sin(t * 3.1 + 1.4));
      const jetRadius = w * 0.22;
      const cx = w / 2;
      const cy = h * 0.5;

      for (const rec of this.balls.values()) {
        const body = rec.body;
        const { x, y } = body.position;
        const mass = body.mass;

        const floorProximity = Math.max(0.18, (y / h) * (y / h));
        const d1 = Math.abs(x - nozzle1X);
        const d2 = Math.abs(x - nozzle2X);
        const d3 = Math.abs(x - nozzle3X);
        const nearNozzle =
          Math.max(0, 1 - d1 / jetRadius) +
          Math.max(0, 1 - d2 / jetRadius) * 1.15 +
          Math.max(0, 1 - d3 / jetRadius);

        // Stage A: Multi-jet chaotic upward bounce
        const burstUp = -(0.0031 + nearNozzle * 0.0046) * floorProximity;
        const burstX =
          -((y - cy) / (h / 2)) * 0.0016 * Math.sin(t * 1.6) +
          (this.nextAnimRand() - 0.5) * 0.003;
        const burstY = burstUp + (this.nextAnimRand() - 0.54) * 0.0022;

        // Stage B: Dramatic Cyclone Vortex swirling around center of vitrine
        const rx = (x - cx) / (w * 0.5);
        const ry = (y - cy) / (h * 0.5);
        const dist = Math.max(0.15, Math.hypot(rx, ry));
        // Tangential spin (-ry, rx) + anti-gravity lift + gentle inward cohesion
        const vortexX = (-ry / dist) * 0.0042 - rx * 0.0014;
        const vortexY = (rx / dist) * 0.0032 - 0.0029 * floorProximity - ry * 0.0009;

        const vb = this.vortexBlend;
        const fx = burstX * (1 - vb * 0.6) + vortexX * vb;
        const fy = burstY * (1 - vb * 0.5) + vortexY * vb;

        Body.applyForce(body, body.position, {
          x: fx * mass * this.windStrength,
          y: fy * mass * this.windStrength,
        });

        if (Math.abs(body.angularVelocity) < 0.22) {
          Body.setAngularVelocity(
            body,
            body.angularVelocity +
              (this.nextAnimRand() - 0.5) * (0.035 + vb * 0.03) * this.windStrength,
          );
        }
      }
    } else if (this.phase === "spotlight" || this.phase === "ascending") {
      for (const rec of this.balls.values()) {
        Body.setVelocity(rec.body, {
          x: rec.body.velocity.x * 0.96,
          y: rec.body.velocity.y * 0.96,
        });
      }
    }
  }

  private enforceSafetyBounds(): void {
    const r = this.ballRadius;
    const minX = r + 1;
    const maxX = this.width - r - 1;
    const minY = r + 1;
    const maxY = this.height - r - 1;
    const maxSpeed = Math.min(r * 0.92, 14.8);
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

  private drawGlassTubeBack(ctx: CanvasRenderingContext2D, active: boolean): void {
    const { centerX, boreWidth, tubeHeight } = this.getTubeMetrics();
    const left = centerX - boreWidth / 2;

    ctx.save();
    // Recessed transparent glass cylinder interior
    const backGrad = ctx.createLinearGradient(left, 0, left + boreWidth, 0);
    backGrad.addColorStop(0, "rgba(24, 27, 44, 0.42)");
    backGrad.addColorStop(0.5, active ? "rgba(223, 210, 178, 0.16)" : "rgba(255, 255, 255, 0.06)");
    backGrad.addColorStop(1, "rgba(24, 27, 44, 0.42)");
    ctx.fillStyle = backGrad;
    ctx.fillRect(left, 0, boreWidth, tubeHeight);

    // Subtle rising vacuum suction streamlines inside glass tube when active
    if (active) {
      ctx.strokeStyle = "rgba(239, 229, 206, 0.35)";
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 3; i++) {
        const sx = centerX + (i - 1) * (boreWidth * 0.24);
        const offset = ((this.elapsedSec * 190 + i * 38) % tubeHeight);
        const yBottom = tubeHeight - offset;
        ctx.beginPath();
        ctx.moveTo(sx, yBottom);
        ctx.lineTo(sx, Math.max(0, yBottom - 26));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawGlassTubeFront(ctx: CanvasRenderingContext2D, active: boolean): void {
    const { centerX, boreWidth, tubeHeight } = this.getTubeMetrics();
    const left = centerX - boreWidth / 2;
    const right = centerX + boreWidth / 2;

    ctx.save();
    // Curved front glass specular highlight strips (ball passes visibly BEHIND these!)
    const leftSpec = ctx.createLinearGradient(left, 0, left + boreWidth * 0.3, 0);
    leftSpec.addColorStop(0, "rgba(255, 255, 255, 0.26)");
    leftSpec.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = leftSpec;
    ctx.fillRect(left + 2, 0, boreWidth * 0.26, tubeHeight);

    const rightSpec = ctx.createLinearGradient(right - boreWidth * 0.2, 0, right, 0);
    rightSpec.addColorStop(0, "rgba(255, 255, 255, 0)");
    rightSpec.addColorStop(1, "rgba(255, 255, 255, 0.16)");
    ctx.fillStyle = rightSpec;
    ctx.fillRect(right - boreWidth * 0.2, 0, boreWidth * 0.18, tubeHeight);

    // Crisp vertical glass walls
    ctx.strokeStyle = active
      ? "rgba(239, 229, 206, 0.78)"
      : "rgba(175, 156, 113, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left, 0);
    ctx.lineTo(left, tubeHeight);
    ctx.moveTo(right, 0);
    ctx.lineTo(right, tubeHeight);
    ctx.stroke();

    // Machined brushed-brass support collar rings along the glass tube
    const ringYs = [6, Math.round(tubeHeight * 0.5), tubeHeight - 5];
    for (let i = 0; i < ringYs.length; i++) {
      const ry = ringYs[i]!;
      const isBellMouth = i === ringYs.length - 1;
      const ringW = isBellMouth ? boreWidth + 14 : boreWidth + 6;
      const ringH = isBellMouth ? 8 : 5;
      const rx = centerX - ringW / 2;

      const brassGrad = ctx.createLinearGradient(rx, ry, rx + ringW, ry);
      brassGrad.addColorStop(0, "#6f6041");
      brassGrad.addColorStop(0.28, "#c9ba94");
      brassGrad.addColorStop(0.5, active ? "#fbf6e9" : "#e5d8b8");
      brassGrad.addColorStop(0.75, "#af9c71");
      brassGrad.addColorStop(1, "#5e5035");

      ctx.fillStyle = brassGrad;
      ctx.fillRect(rx, ry, ringW, ringH);
      ctx.strokeStyle = active ? "rgba(255,255,255,0.6)" : "rgba(42,46,68,0.45)";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(rx, ry, ringW, ringH);
    }

    ctx.restore();
  }

  private render(now: number): void {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const w = this.width;
    const h = this.height;
    const tubeActive =
      this.phase === "spotlight" ||
      this.phase === "ascending" ||
      this.phase === "revealing";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 1. Subtle interior glass depth
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "rgba(255, 255, 255, 0.05)");
    bgGrad.addColorStop(0.6, "rgba(54, 58, 85, 0.04)");
    bgGrad.addColorStop(1, "rgba(34, 37, 56, 0.14)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Wind air-streamlines & vortex energy cues during agitation
    if (this.windStrength > 0.05) {
      ctx.save();
      const jetGrad = ctx.createLinearGradient(0, h, 0, h * 0.42);
      jetGrad.addColorStop(0, `rgba(212, 197, 158, ${0.26 * this.windStrength})`);
      jetGrad.addColorStop(0.55, `rgba(175, 156, 113, ${0.08 * this.windStrength})`);
      jetGrad.addColorStop(1, "rgba(175, 156, 113, 0)");
      ctx.fillStyle = jetGrad;
      ctx.fillRect(0, h * 0.42, w, h * 0.58);

      if (!this.lowPerfMode) {
        ctx.lineWidth = 1.2;
        for (const rib of this.windRibbons) {
          ctx.strokeStyle = `rgba(239, 229, 206, ${rib.alpha * this.windStrength})`;
          ctx.beginPath();
          ctx.moveTo(rib.x, rib.y);
          ctx.quadraticCurveTo(
            rib.x + Math.sin(this.elapsedSec * 5 + rib.phase) * 14,
            rib.y + rib.length * 0.5,
            rib.x,
            rib.y + rib.length,
          );
          ctx.stroke();
        }
      }

      // Subtle swirling cyclone ring indicator when Vortex ramps up in final 2.5s
      if (this.vortexBlend > 0.05) {
        const vr = Math.min(w, h) * 0.34;
        ctx.translate(w / 2, h * 0.5);
        ctx.rotate(this.elapsedSec * 2.8);
        ctx.strokeStyle = `rgba(223, 210, 178, ${0.24 * this.vortexBlend})`;
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 3; a++) {
          const startA = (a * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, vr, startA, startA + 1.15);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. Back layer of transparent Glass Pneumatic Suction Tube
    this.drawGlassTubeBack(ctx, tubeActive);

    // 4. Batched 60fps draw of all 534 yarn balls (ZERO fillText per frame!)
    const r = this.ballRadius;
    const diam = r * 2;
    const lockedPrimaryId =
      this.phase === "spotlight" && this.spotlightLocked
        ? this.targetWinnerIds[0]
        : null;
    let lockedRec: BallRecord | null = null;

    for (const rec of this.balls.values()) {
      if (lockedPrimaryId && rec.participantId === lockedPrimaryId) {
        lockedRec = rec;
        continue; // Draw the locked winner ON TOP of the dim layer!
      }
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

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 5. Hunting Spotlight Beam + Stage Dimming over the 533 non-selected balls
    if (this.spotlightAlpha > 0.02) {
      const { centerX, tubeHeight } = this.getTubeMetrics();
      ctx.save();

      // Dim the surrounding 533 balls so the locked winner leaps out dramatically
      const dimOpacity =
        this.phase === "ascending"
          ? 0.58 * this.spotlightAlpha
          : (this.spotlightLocked ? 0.52 : 0.36) * this.spotlightAlpha;
      ctx.fillStyle = `rgba(22, 25, 42, ${dimOpacity})`;
      ctx.fillRect(0, 0, w, h);

      // Volumetric champagne-brass spotlight cone tracking (spotX, spotY) from the glass tube bell-mouth
      const coneHalfW = this.spotlightLocked ? 72 : 115;
      const beamGrad = ctx.createLinearGradient(
        centerX,
        tubeHeight,
        this.spotX,
        this.spotY + 60,
      );
      beamGrad.addColorStop(
        0,
        this.isGrandSpotlight
          ? `rgba(248, 240, 218, ${0.46 * this.spotlightAlpha})`
          : `rgba(223, 210, 178, ${0.34 * this.spotlightAlpha})`,
      );
      beamGrad.addColorStop(0.7, `rgba(175, 156, 113, ${0.15 * this.spotlightAlpha})`);
      beamGrad.addColorStop(1, "rgba(175, 156, 113, 0)");

      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(centerX - 24, tubeHeight);
      ctx.lineTo(centerX + 24, tubeHeight);
      ctx.lineTo(this.spotX + coneHalfW, Math.min(h, this.spotY + 70));
      ctx.lineTo(this.spotX - coneHalfW, Math.min(h, this.spotY + 70));
      ctx.closePath();
      ctx.fill();

      // Soft circular pool of light at the spotlight's focus point
      const poolR = this.spotlightLocked ? 82 : 96;
      const poolGrad = ctx.createRadialGradient(
        this.spotX,
        this.spotY,
        4,
        this.spotX,
        this.spotY,
        poolR,
      );
      poolGrad.addColorStop(0, `rgba(248, 240, 218, ${0.45 * this.spotlightAlpha})`);
      poolGrad.addColorStop(0.5, `rgba(175, 156, 113, ${0.18 * this.spotlightAlpha})`);
      poolGrad.addColorStop(1, "rgba(175, 156, 113, 0)");
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.arc(this.spotX, this.spotY, poolR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Highlight the locked-on winning ball ABOVE the dim overlay before it lifts!
    if (lockedRec) {
      const { x, y } = lockedRec.body.position;
      const pulse = 1 + Math.sin(now * 0.014) * 0.09;
      const ringR = r * 1.9 * pulse;

      ctx.save();
      ctx.strokeStyle = "rgba(239, 229, 206, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(175, 156, 113, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, ringR + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const heroSprite = this.sprites.getHeroBallSprite(
        lockedRec.participantId,
        lockedRec.ballLabel,
        lockedRec.isGold || this.isGrandSpotlight,
      );
      const drawR = r * 1.22;
      const cos = Math.cos(lockedRec.body.angle);
      const sin = Math.sin(lockedRec.body.angle);
      ctx.setTransform(cos * dpr, sin * dpr, -sin * dpr, cos * dpr, x * dpr, y * dpr);
      ctx.drawImage(heroSprite, -drawR, -drawR, drawR * 2, drawR * 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 7. Golden spark & wool-mote particles
    if (this.sparks.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const sp of this.sparks) {
        ctx.globalAlpha = Math.max(0, sp.alpha);
        ctx.fillStyle = sp.gold ? "#efe5ce" : "#ffffff";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Extracting Winner Ball(s): Mid-Air Number Tease + Shooting INSIDE the Glass Tube!
    for (const eb of this.extracting) {
      if (eb.done || now < eb.startTime) continue;

      const drawR = eb.currentRadius;

      // Soft brass aura ring behind the ascending/teasing ball
      ctx.save();
      const auraR = drawR * (eb.isSpecialGlow ? 2.15 : 1.75);
      const auraGrad = ctx.createRadialGradient(
        eb.currentX,
        eb.currentY,
        drawR * 0.4,
        eb.currentX,
        eb.currentY,
        auraR,
      );
      auraGrad.addColorStop(0, "rgba(248, 240, 218, 0.72)");
      auraGrad.addColorStop(0.45, "rgba(175, 156, 113, 0.34)");
      auraGrad.addColorStop(1, "rgba(175, 156, 113, 0)");
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(eb.currentX, eb.currentY, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Architectural double reticle ring around the ball during mid-air tease!
      if (!eb.inTube && eb.isSingleHero && drawR > this.ballRadius * 1.8) {
        ctx.save();
        ctx.strokeStyle = "rgba(239, 229, 206, 0.72)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(eb.currentX, eb.currentY, drawR + 10, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = "rgba(175, 156, 113, 0.65)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(eb.currentX, eb.currentY, drawR + 20, now * 0.0015, now * 0.0015 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Razor-sharp Hero Yarn Ball Sprite
      const heroSprite = this.sprites.getHeroBallSprite(
        eb.participantId,
        eb.ballLabel,
        eb.isGold || eb.isSpecialGlow,
      );
      const cos = Math.cos(eb.currentAngle);
      const sin = Math.sin(eb.currentAngle);
      ctx.setTransform(
        cos * dpr,
        sin * dpr,
        -sin * dpr,
        cos * dpr,
        eb.currentX * dpr,
        eb.currentY * dpr,
      );
      ctx.drawImage(heroSprite, -drawR, -drawR, drawR * 2, drawR * 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 9. Front layer of transparent Glass Pneumatic Tube (drawn OVER the ball so ball passes INSIDE!)
    this.drawGlassTubeFront(ctx, tubeActive);

    // 10. Subtle curved glass reflection along left & right vitrine edges
    ctx.save();
    const glossLeft = ctx.createLinearGradient(0, 0, 38, 0);
    glossLeft.addColorStop(0, "rgba(255, 255, 255, 0.09)");
    glossLeft.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glossLeft;
    ctx.fillRect(0, 0, 38, h);

    const glossRight = ctx.createLinearGradient(w - 28, 0, w, 0);
    glossRight.addColorStop(0, "rgba(255, 255, 255, 0)");
    glossRight.addColorStop(1, "rgba(255, 255, 255, 0.07)");
    ctx.fillStyle = glossRight;
    ctx.fillRect(w - 28, 0, 28, h);
    ctx.restore();
  }
}
