import * as THREE from "three";
import { BRAND_COLORS } from "@/constants/brand";
import type { MachineHudSnapshot } from "@/types/luckyDraw";

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy = 4,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCarpetEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer crest ring
  ctx.strokeStyle = BRAND_COLORS.goldPrimary;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(212, 195, 154, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 41, 0, Math.PI * 2);
  ctx.stroke();

  // Unrolled carpet drape
  ctx.fillStyle = "rgba(179, 159, 113, 0.25)";
  ctx.strokeStyle = BRAND_COLORS.goldLight;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-24, 18);
  ctx.lineTo(-10, -14);
  ctx.lineTo(24, -14);
  ctx.lineTo(10, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rolled cylinder top
  ctx.fillStyle = BRAND_COLORS.goldPrimary;
  ctx.strokeStyle = BRAND_COLORS.goldChampagne;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -14, -22, 38, 12, 6);
  ctx.fill();
  ctx.stroke();

  // Roll core
  ctx.fillStyle = BRAND_COLORS.goldChampagne;
  ctx.beginPath();
  ctx.arc(24, -16, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BRAND_COLORS.navyPrimary;
  ctx.beginPath();
  ctx.arc(24, -16, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Stand legs & base
  ctx.strokeStyle = BRAND_COLORS.goldPrimary;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-22, 26);
  ctx.lineTo(22, 26);
  ctx.moveTo(-14, 18);
  ctx.lineTo(-14, 26);
  ctx.moveTo(12, 18);
  ctx.lineTo(12, 26);
  ctx.stroke();

  ctx.restore();
}

let cachedLogoImage: HTMLImageElement | null = null;
let logoLoadStarted = false;
const logoLoadListeners: Array<() => void> = [];

function getBrandLogoImage(onReady: () => void): HTMLImageElement | null {
  if (typeof Image === "undefined") {
    return null;
  }
  if (cachedLogoImage && cachedLogoImage.complete && cachedLogoImage.naturalWidth > 0) {
    return cachedLogoImage;
  }
  logoLoadListeners.push(onReady);
  if (!logoLoadStarted) {
    logoLoadStarted = true;
    const img = new Image();
    img.onload = () => {
      cachedLogoImage = img;
      const listeners = logoLoadListeners.splice(0, logoLoadListeners.length);
      for (const cb of listeners) {
        cb();
      }
    };
    img.src = "/logo-tcm.png";
  }
  return null;
}

export interface RedrawableTexture {
  texture: THREE.CanvasTexture;
  redraw: () => void;
}

/**
 * Top marquee lightbox texture with diamond lattice, official brand logo,
 * THE CARPET MAKER / THAILAND, and ★ NEW YEAR LUCKY DRAW 2027 ★.
 */
export function createMarqueeTexture(anisotropy = 4): RedrawableTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, BRAND_COLORS.navyHighlight);
    bgGrad.addColorStop(0.5, BRAND_COLORS.navyPrimary);
    bgGrad.addColorStop(1, BRAND_COLORS.navyDark);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle diamond lattice pattern
    ctx.save();
    ctx.strokeStyle = "rgba(179, 159, 113, 0.14)";
    ctx.lineWidth = 1.5;
    const step = 42;
    for (let x = -h; x < w + h; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x + h, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle festive snowflakes across marquee background
    drawSnowflake(ctx, 880, 72, 20, "rgba(239, 230, 206, 0.25)");
    drawSnowflake(ctx, 940, 128, 15, "rgba(239, 230, 206, 0.2)");
    drawSnowflake(ctx, 760, 148, 13, "rgba(239, 230, 206, 0.18)");
    drawSnowflake(ctx, 76, 66, 14, "rgba(239, 230, 206, 0.22)");

    // Inner champagne gold frame
    ctx.strokeStyle = BRAND_COLORS.goldPrimary;
    ctx.lineWidth = 5;
    drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 22);
    ctx.stroke();

    ctx.strokeStyle = "rgba(239, 230, 206, 0.45)";
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 16);
    ctx.stroke();

    // Holly leaf accents at upper corners
    drawHollyCorner(ctx, 50, 48, 0.9, false);
    drawHollyCorner(ctx, w - 50, 48, 0.9, true);

    // Official brand logo
    const logoImg = getBrandLogoImage(() => draw());
    if (logoImg) {
      ctx.drawImage(logoImg, 48, 70, 176, 176);
    } else {
      drawCarpetEmblem(ctx, 138, 134, 1.38);
    }

    // Brand typography
    ctx.fillStyle = BRAND_COLORS.white;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = '700 54px "Playfair Display", Georgia, serif';
    ctx.fillText("THE CARPET MAKER", 238, 102);

    ctx.fillStyle = BRAND_COLORS.pearl;
    ctx.font = '600 28px "Playfair Display", Georgia, serif';
    ctx.fillText("T H A I L A N D", 242, 158);

    // Bottom gold ribbon strip
    const pillGrad = ctx.createLinearGradient(236, 0, 940, 0);
    pillGrad.addColorStop(0, BRAND_COLORS.goldDark);
    pillGrad.addColorStop(0.5, BRAND_COLORS.goldLight);
    pillGrad.addColorStop(1, BRAND_COLORS.goldDark);
    ctx.fillStyle = pillGrad;
    drawRoundedRect(ctx, 238, 200, 710, 58, 29);
    ctx.fill();

    ctx.fillStyle = BRAND_COLORS.navyDeepest;
    ctx.textAlign = "center";
    ctx.font = '700 24px "Prompt", sans-serif';
    ctx.fillText("★  MERRY CHRISTMAS & NEW YEAR 2027  ★", 593, 230);

    texture.needsUpdate = true;
  };

  draw();
  return { texture, redraw: draw };
}

/**
 * Glass chamber inner backdrop with subtle TCM watermark.
 */
export function createChamberBackdropTexture(
  anisotropy = 4,
): RedrawableTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);

  const draw = () => {
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createRadialGradient(
      w / 2,
      h * 0.42,
      80,
      w / 2,
      h / 2,
      w * 0.72,
    );
    grad.addColorStop(0, BRAND_COLORS.white);
    grad.addColorStop(0.65, BRAND_COLORS.pearl);
    grad.addColorStop(1, "#D8DAE3");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Diagonal watermark pattern
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 8);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 32px "Playfair Display", Georgia, serif';

    for (let y = -700; y <= 700; y += 135) {
      const offsetX = (Math.round(y / 135) % 2) * 260;
      for (let x = -900; x <= 900; x += 680) {
        ctx.fillStyle = "rgba(54, 58, 85, 0.085)";
        ctx.fillText(
          "THE CARPET MAKER THAILAND • NEW YEAR 2027",
          x + offsetX,
          y,
        );
      }
    }
    ctx.restore();

    // Subtle center logo watermark
    ctx.save();
    ctx.globalAlpha = 0.18;
    const logoImg = getBrandLogoImage(() => draw());
    if (logoImg) {
      ctx.drawImage(logoImg, w / 2 - 190, h / 2 - 190, 380, 380);
    } else {
      drawCarpetEmblem(ctx, w / 2, h / 2, 2.7);
    }
    ctx.restore();

    texture.needsUpdate = true;
  };

  draw();
  return { texture, redraw: draw };
}

export interface LedScreenController {
  texture: THREE.CanvasTexture;
  update: (snapshot: MachineHudSnapshot) => void;
  redraw: () => void;
  dispose: () => void;
}

function snapshotsEqual(a: MachineHudSnapshot, b: MachineHudSnapshot): boolean {
  return (
    a.prizeName === b.prizeName &&
    a.remainingCount === b.remainingCount &&
    a.totalCount === b.totalCount &&
    a.drawCount === b.drawCount &&
    a.isDrawing === b.isDrawing &&
    (a.prizeRemaining ?? null) === (b.prizeRemaining ?? null) &&
    (a.prizeTotal ?? null) === (b.prizeTotal ?? null)
  );
}

/**
 * Capsule-shaped center LED display showing prize, remaining count, and draw batch size.
 * Debounces non-urgent updates (e.g., typing) by 150ms to minimize GPU texture uploads.
 */
export function createLedScreenController(
  initialSnapshot: MachineHudSnapshot,
  anisotropy = 4,
): LedScreenController {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);
  let lastSnapshot: MachineHudSnapshot = { ...initialSnapshot };
  let renderedSnapshot: MachineHudSnapshot | null = null;
  let debounceTimer: number | null = null;

  const render = (snapshot: MachineHudSnapshot) => {
    lastSnapshot = { ...snapshot };
    renderedSnapshot = { ...snapshot };
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Dark capsule screen body
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "#1D2136");
    bgGrad.addColorStop(0.5, "#151829");
    bgGrad.addColorStop(1, "#101322");
    ctx.fillStyle = bgGrad;
    drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 114);
    ctx.fill();

    // Glowing gold border
    ctx.strokeStyle = snapshot.isDrawing
      ? BRAND_COLORS.goldChampagne
      : BRAND_COLORS.goldPrimary;
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 114);
    ctx.stroke();

    // Top status pill
    ctx.fillStyle = snapshot.isDrawing
      ? "rgba(212, 195, 154, 0.2)"
      : "rgba(52, 211, 153, 0.16)";
    drawRoundedRect(ctx, w / 2 - 140, 32, 280, 36, 18);
    ctx.fill();

    ctx.fillStyle = snapshot.isDrawing
      ? BRAND_COLORS.goldChampagne
      : BRAND_COLORS.ledReady;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 20px "Prompt", sans-serif';
    ctx.fillText(
      snapshot.isDrawing ? "● กำลังหมุนสุ่มรางวัล..." : "● พร้อมจับรางวัล",
      w / 2,
      50,
    );

    // Prize name (auto-shrink for long text)
    const prize = snapshot.prizeName.trim() || "New Year Lucky Draw 2027";
    let fontSize = 46;
    ctx.font = `700 ${fontSize}px "Prompt", sans-serif`;
    while (fontSize > 26 && ctx.measureText(prize).width > w - 150) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px "Prompt", sans-serif`;
    }
    ctx.fillStyle = BRAND_COLORS.white;
    ctx.fillText(prize, w / 2, 122);

    // Bottom info line
    ctx.fillStyle = BRAND_COLORS.goldLight;
    ctx.font = '500 24px "Prompt", sans-serif';
    const quotaSuffix =
      snapshot.prizeTotal !== undefined &&
      snapshot.prizeTotal !== null &&
      snapshot.prizeRemaining !== undefined &&
      snapshot.prizeRemaining !== null
        ? `   •   เหลือรางวัล ${snapshot.prizeRemaining}/${snapshot.prizeTotal}`
        : "";
    ctx.fillText(
      `เหลือสิทธิ์ ${snapshot.remainingCount.toLocaleString("th-TH")}/${snapshot.totalCount.toLocaleString("th-TH")} คน${quotaSuffix}   •   สุ่ม ${snapshot.drawCount} คน`,
      w / 2,
      190,
    );

    texture.needsUpdate = true;
  };

  render(initialSnapshot);

  const update = (snapshot: MachineHudSnapshot) => {
    if (snapshotsEqual(lastSnapshot, snapshot)) {
      return;
    }
    const isDrawingChanged =
      renderedSnapshot === null ||
      renderedSnapshot.isDrawing !== snapshot.isDrawing;
    lastSnapshot = { ...snapshot };

    if (debounceTimer !== null) {
      window.clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    if (isDrawingChanged) {
      render(snapshot);
      return;
    }

    debounceTimer = window.setTimeout(() => {
      debounceTimer = null;
      render(lastSnapshot);
    }, 150);
  };

  return {
    texture,
    update,
    redraw: () => render(lastSnapshot),
    dispose: () => {
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
        debounceTimer = null;
      }
    },
  };
}

/**
 * Rotary knob circular face with Champagne Gold turn arrows.
 */
export function createKnobFaceTexture(anisotropy = 4): RedrawableTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);

  const draw = () => {
    const c = 256;
    const grad = ctx.createRadialGradient(c - 30, c - 30, 20, c, c, 250);
    grad.addColorStop(0, BRAND_COLORS.navyHighlight);
    grad.addColorStop(0.7, BRAND_COLORS.navyPrimary);
    grad.addColorStop(1, BRAND_COLORS.navyDeepest);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Outer gold ring
    ctx.strokeStyle = BRAND_COLORS.goldPrimary;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(c, c, 214, 0, Math.PI * 2);
    ctx.stroke();

    // Circular gold turn arrows
    ctx.strokeStyle = BRAND_COLORS.goldLight;
    ctx.fillStyle = BRAND_COLORS.goldLight;
    ctx.lineWidth = 12;
    ctx.lineCap = "round";

    for (const baseAngle of [0, Math.PI]) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(baseAngle);

      ctx.beginPath();
      ctx.arc(0, 0, 152, -0.75, 0.8);
      ctx.stroke();

      const tipAngle = 0.86;
      const tipX = Math.cos(tipAngle) * 152;
      const tipY = Math.sin(tipAngle) * 152;
      ctx.translate(tipX, tipY);
      ctx.rotate(tipAngle + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(18, 12);
      ctx.lineTo(-18, 12);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    ctx.fillStyle = BRAND_COLORS.goldChampagne;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 34px "Playfair Display", Georgia, serif';
    ctx.fillText("TURN", c, c + 84);

    texture.needsUpdate = true;
  };

  draw();
  return { texture, redraw: draw };
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, radius * 0.11);
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.24, -radius * 0.78);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.24, -radius * 0.78);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawHollyCorner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  flipX = false,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flipX ? -scale : scale, scale);

  // Two pine-green holly leaves
  ctx.fillStyle = BRAND_COLORS.christmasPineLight;
  ctx.strokeStyle = BRAND_COLORS.goldLight;
  ctx.lineWidth = 1.4;
  for (const angle of [-0.45, 0.35]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(16, 0, 16, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Three festive red holly berries
  ctx.fillStyle = BRAND_COLORS.christmasRedBright;
  for (const [bx, by] of [
    [-2, -2],
    [5, -5],
    [3, 4],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Tilted festive MERRY X'MAS badge sticker for lower body.
 */
export function createNewYearStickerTexture(
  anisotropy = 4,
): RedrawableTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);

  const draw = () => {
    ctx.clearRect(0, 0, 512, 256);

    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, BRAND_COLORS.christmasRed);
    grad.addColorStop(0.55, "#8E1B28");
    grad.addColorStop(1, BRAND_COLORS.navyDark);
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, 18, 22, 476, 212, 34);
    ctx.fill();

    ctx.strokeStyle = BRAND_COLORS.goldLight;
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 18, 22, 476, 212, 34);
    ctx.stroke();

    drawSnowflake(ctx, 74, 82, 20, "rgba(239, 230, 206, 0.35)");
    drawSnowflake(ctx, 438, 174, 22, "rgba(239, 230, 206, 0.35)");

    ctx.fillStyle = BRAND_COLORS.goldChampagne;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 54px "Playfair Display", Georgia, serif';
    ctx.fillText("MERRY X'MAS", 256, 108);

    ctx.fillStyle = BRAND_COLORS.goldLight;
    ctx.font = '700 34px "Prompt", sans-serif';
    ctx.fillText("★ 2027 ★", 256, 178);

    texture.needsUpdate = true;
  };

  draw();
  return { texture, redraw: draw };
}

/**
 * 3D hinged chute flap texture with PUSH label and snowflakes.
 */
export function createPushFlapTexture(anisotropy = 4): RedrawableTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);

  const draw = () => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#3D425F");
    grad.addColorStop(1, "#23273B");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = BRAND_COLORS.goldPrimary;
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 16, 16, 480, 224, 24);
    ctx.stroke();

    drawSnowflake(ctx, 68, 68, 18, "rgba(212, 195, 154, 0.4)");
    drawSnowflake(ctx, 444, 68, 18, "rgba(212, 195, 154, 0.4)");

    ctx.fillStyle = BRAND_COLORS.goldChampagne;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '700 68px "Playfair Display", Georgia, serif';
    ctx.fillText("PUSH", 256, 114);

    // Down arrow
    ctx.fillStyle = BRAND_COLORS.goldPrimary;
    ctx.beginPath();
    ctx.moveTo(232, 168);
    ctx.lineTo(280, 168);
    ctx.lineTo(256, 202);
    ctx.closePath();
    ctx.fill();

    texture.needsUpdate = true;
  };

  draw();
  return { texture, redraw: draw };
}

/**
 * Vertical graphic panel texture: CHRISTMAS / LUCKY DRAW 2027.
 */
export function createEditionSideTexture(anisotropy = 4): RedrawableTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  const texture = configureTexture(canvas, anisotropy);

  const draw = () => {
    ctx.fillStyle = BRAND_COLORS.navyPrimary;
    ctx.fillRect(0, 0, 256, 768);

    ctx.strokeStyle = BRAND_COLORS.goldPrimary;
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 16, 16, 224, 736, 22);
    ctx.stroke();

    drawSnowflake(ctx, 128, 72, 24, "rgba(239, 230, 206, 0.42)");
    drawSnowflake(ctx, 128, 696, 24, "rgba(239, 230, 206, 0.42)");

    ctx.save();
    ctx.translate(128, 384);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = BRAND_COLORS.goldChampagne;
    ctx.font = '700 42px "Playfair Display", Georgia, serif';
    ctx.fillText("CHRISTMAS", 0, -24);

    ctx.fillStyle = BRAND_COLORS.goldLight;
    ctx.font = '600 26px "Prompt", sans-serif';
    ctx.fillText("LUCKY DRAW 2027", 0, 28);
    ctx.restore();

    texture.needsUpdate = true;
  };

  draw();
  return { texture, redraw: draw };
}
