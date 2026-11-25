import { THEME_CONFIG } from "@/config/theme";

interface HexRgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): HexRgb {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function shadeRgb({ r, g, b }: HexRgb, factor: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  if (factor >= 0) {
    return `rgb(${clamp(r + (255 - r) * factor)}, ${clamp(g + (255 - g) * factor)}, ${clamp(b + (255 - b) * factor)})`;
  }
  const f = 1 + factor;
  return `rgb(${clamp(r * f)}, ${clamp(g * f)}, ${clamp(b * f)})`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Renders a tactile wound wool/yarn ball texture onto an offscreen canvas.
 * Multiple crisscrossed bundles of twisted fibers + spherical lighting create
 * a recognizable yarn-ball look instead of a flat solid circle.
 */
function renderBaseYarnCanvas(
  baseHex: string,
  radiusPx: number,
  dpr: number,
  variant: number,
  isGold: boolean,
): HTMLCanvasElement {
  const size = Math.ceil(radiusPx * 2 * dpr);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const cx = size / 2;
  const cy = size / 2;
  const r = radiusPx * dpr - dpr;
  const rgb = hexToRgb(baseHex);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // 1. Spherical base gradient
  const baseGrad = ctx.createRadialGradient(
    cx - r * 0.32,
    cy - r * 0.34,
    r * 0.08,
    cx,
    cy,
    r * 1.05,
  );
  if (isGold) {
    baseGrad.addColorStop(0, "#F8F2E4");
    baseGrad.addColorStop(0.28, "#D4C59E");
    baseGrad.addColorStop(0.68, "#AF9C71");
    baseGrad.addColorStop(1, "#5F5237");
  } else {
    baseGrad.addColorStop(0, shadeRgb(rgb, 0.32));
    baseGrad.addColorStop(0.55, baseHex);
    baseGrad.addColorStop(1, shadeRgb(rgb, -0.42));
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // 2. Crisscrossing wound yarn strand bundles
  const angleSets = [
    [-0.58, 0.38, 1.32, -1.24, 0.08],
    [-0.25, 0.85, -1.05, 1.55, 0.42],
    [0.18, -0.78, 1.14, -1.45, -0.32],
  ];
  const angles = angleSets[variant % angleSets.length]!;
  const strandWidth = Math.max(1.2, r * 0.095);

  for (let b = 0; b < angles.length; b++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angles[b]!);

    const strandCount = 6;
    const bandSpread = r * 0.92;
    const curveBias = (b % 2 === 0 ? 1 : -1) * r * 0.28;

    for (let s = 0; s < strandCount; s++) {
      const t = (s / (strandCount - 1)) * 2 - 1;
      const yOff = t * bandSpread * 0.65;
      const ctrlY = yOff + curveBias * (1 - Math.abs(t) * 0.45);

      ctx.beginPath();
      ctx.moveTo(-r * 1.15, yOff + strandWidth * 0.45);
      ctx.quadraticCurveTo(0, ctrlY + strandWidth * 0.45, r * 1.15, yOff + strandWidth * 0.45);
      ctx.strokeStyle = isGold
        ? "rgba(84, 68, 36, 0.52)"
        : shadeRgb(rgb, -0.46);
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = strandWidth * 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 1.15, yOff);
      ctx.quadraticCurveTo(0, ctrlY, r * 1.15, yOff);
      ctx.strokeStyle = isGold
        ? s % 2 === 0
          ? "#E8DCBC"
          : "#9E8B60"
        : shadeRgb(rgb, s % 2 === 0 ? 0.16 : -0.14);
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = strandWidth;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 1.1, yOff - strandWidth * 0.25);
      ctx.quadraticCurveTo(0, ctrlY - strandWidth * 0.25, r * 1.1, yOff - strandWidth * 0.25);
      ctx.strokeStyle = isGold ? "#FAF5E8" : shadeRgb(rgb, 0.42);
      ctx.globalAlpha = isGold ? 0.55 : 0.3;
      ctx.lineWidth = Math.max(0.7, strandWidth * 0.34);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Spherical vignette shading over yarn bundles for 3D depth
  ctx.globalAlpha = 1;
  const depthGrad = ctx.createRadialGradient(
    cx - r * 0.32,
    cy - r * 0.32,
    r * 0.12,
    cx,
    cy,
    r,
  );
  depthGrad.addColorStop(
    0,
    isGold ? "rgba(255, 252, 240, 0.4)" : "rgba(255, 248, 236, 0.22)",
  );
  depthGrad.addColorStop(0.55, "rgba(0, 0, 0, 0)");
  depthGrad.addColorStop(0.84, "rgba(18, 20, 32, 0.28)");
  depthGrad.addColorStop(1, "rgba(14, 16, 26, 0.56)");
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, 0, size, size);

  // 4. Crisp outer yarn-ball contour
  ctx.beginPath();
  ctx.arc(cx, cy, r - dpr * 0.4, 0, Math.PI * 2);
  ctx.strokeStyle = isGold ? "rgba(239, 229, 206, 0.85)" : "rgba(24, 26, 40, 0.42)";
  ctx.lineWidth = Math.max(1, dpr * (isGold ? 1.45 : 0.9));
  ctx.stroke();

  ctx.restore();
  return canvas;
}

/**
 * Composites a pre-baked yarn base texture with a crisp woven number medallion
 * ONCE per ball so the render loop never calls fillText() 500+ times/frame.
 */
function renderLabeledYarnSprite(
  baseCanvas: HTMLCanvasElement,
  label: string,
  radiusPx: number,
  dpr: number,
  isGold: boolean,
): HTMLCanvasElement {
  const size = baseCanvas.width;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.drawImage(baseCanvas, 0, 0);

  const cx = size / 2;
  const cy = size / 2;
  const r = radiusPx * dpr;
  const badgeR = r * 0.54;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = isGold ? "rgba(38, 41, 62, 0.92)" : "rgba(248, 245, 238, 0.9)";
  ctx.fill();
  ctx.lineWidth = Math.max(1, dpr * 1.05);
  ctx.strokeStyle = isGold ? "#EFE5CE" : "rgba(42, 46, 68, 0.42)";
  ctx.stroke();

  const charCount = label.length;
  const fontScale =
    charCount <= 2 ? 0.56 : charCount === 3 ? 0.48 : charCount === 4 ? 0.41 : 0.35;
  const fontSize = Math.max(8, Math.round(r * fontScale));
  ctx.font = `700 ${fontSize}px 'Kanit', 'Prompt', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isGold ? "#FFFFFF" : "#26293d";
  ctx.fillText(label, cx, cy + dpr * 0.5);
  ctx.restore();

  return canvas;
}

export class YarnSpriteCache {
  private baseTextures = new Map<string, HTMLCanvasElement>();
  private ballSprites = new Map<string, HTMLCanvasElement>();
  private heroSprites = new Map<string, HTMLCanvasElement>();
  private cachedRadius = 0;
  private cachedDpr = 1;

  public configure(radiusPx: number, dpr: number): void {
    const quantizedRadius = Math.round(radiusPx * 2) / 2;
    const clampedDpr = Math.min(2, Math.max(1, dpr));
    if (
      Math.abs(quantizedRadius - this.cachedRadius) < 0.25 &&
      Math.abs(clampedDpr - this.cachedDpr) < 0.1
    ) {
      return;
    }
    this.cachedRadius = quantizedRadius;
    this.cachedDpr = clampedDpr;
    this.baseTextures.clear();
    this.ballSprites.clear();

    const regularColors = THEME_CONFIG.yarnBalls.regularColors;
    for (let c = 0; c < regularColors.length; c++) {
      const hex = regularColors[c]!;
      for (let v = 0; v < 3; v++) {
        this.baseTextures.set(
          `reg-${c}-${v}`,
          renderBaseYarnCanvas(hex, quantizedRadius, clampedDpr, v, false),
        );
      }
    }

    const goldHex = THEME_CONFIG.yarnBalls.goldColor;
    for (let v = 0; v < 2; v++) {
      this.baseTextures.set(
        `gold-${v}`,
        renderBaseYarnCanvas(goldHex, quantizedRadius, clampedDpr, v, true),
      );
    }
  }

  public getBallSprite(
    participantId: string,
    ballLabel: string,
    isGold: boolean,
  ): HTMLCanvasElement | undefined {
    const key = `${participantId}|${ballLabel}|${isGold ? "G" : "R"}`;
    const existing = this.ballSprites.get(key);
    if (existing) {
      return existing;
    }

    const h = hashString(participantId);
    const baseKey = isGold
      ? `gold-${h % 2}`
      : `reg-${h % THEME_CONFIG.yarnBalls.regularColors.length}-${(h >> 3) % 3}`;
    const base = this.baseTextures.get(baseKey);
    if (!base) {
      return undefined;
    }

    const sprite = renderLabeledYarnSprite(
      base,
      ballLabel,
      this.cachedRadius,
      this.cachedDpr,
      isGold,
    );
    this.ballSprites.set(key, sprite);
    return sprite;
  }

  /**
   * High-resolution (2x 96px radius) sprite rendered on-demand ONLY for the
   * winning ball(s) during the Mid-Air Number Tease & Glass Tube Shoot-Up so
   * the ball number stays razor-sharp when zoomed to ~96px diameter on 1080p.
   */
  public getHeroBallSprite(
    participantId: string,
    ballLabel: string,
    isGold: boolean,
  ): HTMLCanvasElement {
    const key = `hero|${participantId}|${ballLabel}|${isGold ? "G" : "R"}`;
    const existing = this.heroSprites.get(key);
    if (existing) {
      return existing;
    }

    // Keep hero sprite cache bounded across long events
    if (this.heroSprites.size > 30) {
      this.heroSprites.clear();
    }

    const h = hashString(participantId);
    const baseHex = isGold
      ? THEME_CONFIG.yarnBalls.goldColor
      : THEME_CONFIG.yarnBalls.regularColors[
          h % THEME_CONFIG.yarnBalls.regularColors.length
        ]!;
    const heroRadius = 64;
    const base = renderBaseYarnCanvas(baseHex, heroRadius, 2, h % 3, isGold);
    const sprite = renderLabeledYarnSprite(base, ballLabel, heroRadius, 2, isGold);
    this.heroSprites.set(key, sprite);
    return sprite;
  }

  public clear(): void {
    this.baseTextures.clear();
    this.ballSprites.clear();
    this.heroSprites.clear();
  }
}
