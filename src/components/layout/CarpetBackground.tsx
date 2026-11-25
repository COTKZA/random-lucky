import { THEME_CONFIG } from "@/config/theme";
import { useLottery } from "@/context/LotteryContext";

export function CarpetBackground() {
  const { state } = useLottery();
  const isLight = state.settings.themeMode === "light";
  const hasCustomImage = Boolean(THEME_CONFIG.backgroundImageUrl.trim());

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Optional custom photograph background from theme config */}
      {hasCustomImage ? (
        <div
          className="absolute inset-0 scale-105 bg-cover bg-center blur-[4px]"
          style={{
            backgroundImage: `url(${THEME_CONFIG.backgroundImageUrl})`,
            opacity: isLight ? 0.2 : 0.28,
          }}
        />
      ) : (
        /* Built-in SVG luxury woven carpet motif blurred subtly */
        <div
          className="carpet-weave-backdrop absolute inset-0 scale-105 blur-[1.2px]"
          style={{ opacity: isLight ? 0.34 : 0.34 }}
        />
      )}

      {/* Radial spotlight stage vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? "radial-gradient(ellipse 84% 74% at 50% 30%, rgba(255,255,255,0.45) 0%, rgba(247,246,242,0.88) 68%, rgba(235,232,223,0.96) 100%)"
            : "radial-gradient(ellipse 82% 72% at 50% 30%, rgba(175,156,113,0.14) 0%, rgba(54,58,85,0.82) 58%, rgba(34,37,56,0.96) 100%)",
        }}
      />
    </div>
  );
}
