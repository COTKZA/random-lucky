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
      {/* Optional custom carpet photograph from theme config */}
      {hasCustomImage ? (
        <div
          className="absolute inset-0 scale-105 bg-cover bg-center blur-[3px]"
          style={{
            backgroundImage: `url(${THEME_CONFIG.backgroundImageUrl})`,
            opacity: isLight ? 0.14 : 0.22,
          }}
        />
      ) : (
        /* Quiet tactile woven linen grid — felt as material, never distracting */
        <div
          className="atelier-weave-surface absolute inset-0"
          style={{ opacity: isLight ? 0.45 : 0.32 }}
        />
      )}

      {/* Subtle architectural vignette framing the stage */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? "linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(247,246,242,0.72) 55%, rgba(238,235,227,0.92) 100%)"
            : "linear-gradient(180deg, rgba(44,48,71,0.35) 0%, rgba(54,58,85,0.78) 55%, rgba(36,39,58,0.94) 100%)",
        }}
      />
    </div>
  );
}
