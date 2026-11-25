import confetti from "canvas-confetti";
import { THEME_CONFIG } from "@/config/theme";

const STANDARD_COLORS = [
  ...THEME_CONFIG.yarnBalls.regularColors,
  THEME_CONFIG.yarnBalls.goldColor,
  "#FFFFFF",
];

const GRAND_GOLD_COLORS = [
  "#af9c71",
  "#d4c59e",
  "#ffffff",
  "#D9C5A3",
  "#B5654A",
  "#8A9A7B",
];

let cachedRibbonShapes: confetti.Shape[] | null = null;

function getYarnRibbonShapes(): confetti.Shape[] {
  if (cachedRibbonShapes) {
    return cachedRibbonShapes;
  }
  try {
    if (typeof confetti.shapeFromPath === "function") {
      // Wavy yarn thread strand + diamond carpet motif
      const yarnWave = confetti.shapeFromPath({
        path: "M0 2 C4 0, 8 4, 12 2 C16 0, 20 4, 24 2 L24 5 C20 7, 16 3, 12 5 C8 7, 4 3, 0 5 Z",
      });
      const carpetMotif = confetti.shapeFromPath({
        path: "M6 0 L12 6 L6 12 L0 6 Z",
      });
      cachedRibbonShapes = [yarnWave, carpetMotif, "square"];
      return cachedRibbonShapes;
    }
  } catch {
    // Fallback to built-in shapes if shapeFromPath is unsupported
  }
  cachedRibbonShapes = ["square", "circle"];
  return cachedRibbonShapes;
}

/**
 * Fires yarn-ribbon confetti bursts in the Carpet Maker palette.
 * Returns a cleanup callback to cancel delayed waves if overlay closes early.
 */
export function fireYarnConfetti(isGrandOrGold: boolean): () => void {
  const timers: number[] = [];
  const shapes = getYarnRibbonShapes();
  const colors = isGrandOrGold ? GRAND_GOLD_COLORS : STANDARD_COLORS;

  const burst = (opts: confetti.Options) => {
    void confetti({
      shapes,
      colors,
      disableForReducedMotion: true,
      zIndex: 120,
      ...opts,
    });
  };

  // Immediate dual ribbon cannon from left & right stage wings
  burst({
    particleCount: isGrandOrGold ? 90 : 55,
    angle: 60,
    spread: 62,
    startVelocity: isGrandOrGold ? 58 : 48,
    scalar: 1.25,
    origin: { x: 0.04, y: 0.72 },
  });
  burst({
    particleCount: isGrandOrGold ? 90 : 55,
    angle: 120,
    spread: 62,
    startVelocity: isGrandOrGold ? 58 : 48,
    scalar: 1.25,
    origin: { x: 0.96, y: 0.72 },
  });

  // Top center woven-ribbon shower
  timers.push(
    window.setTimeout(() => {
      burst({
        particleCount: isGrandOrGold ? 85 : 45,
        spread: 110,
        startVelocity: 32,
        gravity: 0.85,
        ticks: 260,
        scalar: 1.35,
        origin: { x: 0.5, y: 0.24 },
      });
    }, 280),
  );

  if (isGrandOrGold) {
    // Extended luxury golden waves for Grand Prize / Golden Yarn Ball
    const waveTimes = [680, 1180, 1750];
    for (const delay of waveTimes) {
      timers.push(
        window.setTimeout(() => {
          burst({
            particleCount: 55,
            angle: 68,
            spread: 58,
            startVelocity: 52,
            scalar: 1.4,
            colors: ["#af9c71", "#d4c59e", "#ffffff", "#D9C5A3"],
            origin: { x: 0.1, y: 0.78 },
          });
          burst({
            particleCount: 55,
            angle: 112,
            spread: 58,
            startVelocity: 52,
            scalar: 1.4,
            colors: ["#af9c71", "#d4c59e", "#ffffff", "#D9C5A3"],
            origin: { x: 0.9, y: 0.78 },
          });
        }, delay),
      );
    }
  }

  return () => {
    for (const id of timers) {
      window.clearTimeout(id);
    }
  };
}
