import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router";
import { THEME_CONFIG } from "@/config/theme";
import { useLottery } from "@/context/LotteryContext";
import { useFullscreen } from "@/hooks/useFullscreen";
import { CarpetBackground } from "@/components/layout/CarpetBackground";

export function AppShell() {
  const { state, updateSettings, bigScreenMode } = useLottery();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const location = useLocation();

  const isWelcome = location.pathname === "/";
  const hideChrome = bigScreenMode && location.pathname === "/draw";
  const isLight = state.settings.themeMode === "light";

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all ${
      isActive
        ? isLight
          ? "bg-[#363a55] text-white shadow-[0_4px_16px_rgba(54,58,85,0.28)] ring-1 ring-[#af9c71]"
          : "bg-[var(--wl-accent)] text-[#1f2235] shadow-[0_0_20px_rgba(175,156,113,0.4)]"
        : "text-[var(--wl-text-muted)] hover:bg-[#af9c71]/15 hover:text-[var(--wl-text)]"
    }`;

  return (
    <div className="relative flex min-h-screen flex-col text-[var(--wl-text)]">
      <CarpetBackground />

      {/* Sample data warning bar */}
      {state.loadReport.usingSampleFallback && !hideChrome && (
        <div className="z-30 flex items-center justify-center gap-2 border-b border-amber-500/35 bg-amber-500/15 px-4 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md [html[data-theme='light']_&]:bg-amber-100/95 [html[data-theme='light']_&]:text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            กำลังใช้ข้อมูลตัวอย่าง — {state.loadReport.fallbackReason}
          </span>
        </div>
      )}

      {/* Top navigation header (hidden in Welcome full-stage & Big Screen mode) */}
      {!isWelcome && !hideChrome && (
        <header className="z-20 border-b border-[var(--wl-border)] bg-[var(--wl-surface)]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1860px] items-center justify-between gap-4 px-5 py-2.5">
            <NavLink to="/" className="flex items-center gap-3 group">
              <img
                src={THEME_CONFIG.logoUrl}
                alt={THEME_CONFIG.companyName}
                className="h-9 w-auto object-contain transition-transform group-hover:scale-105"
              />
              <div className="leading-tight">
                <div className="font-display text-base font-bold tracking-wide text-[var(--wl-accent-light)]">
                  {THEME_CONFIG.eventHeadline}
                </div>
                <div className="text-[11px] text-[var(--wl-text-muted)]">
                  {THEME_CONFIG.companyName}
                </div>
              </div>
            </NavLink>

            <nav className="flex items-center gap-1.5 rounded-full border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 p-1">
              <NavLink to="/draw" className={navLinkClass}>
                <Sparkles className="h-4 w-4" />
                <span>จับรางวัล</span>
              </NavLink>
              <NavLink to="/setup" className={navLinkClass}>
                <Settings className="h-4 w-4" />
                <span>ตั้งค่า ({state.participants.length})</span>
              </NavLink>
              <NavLink to="/results" className={navLinkClass}>
                <Trophy className="h-4 w-4" />
                <span>ผลรางวัล ({state.winners.length})</span>
              </NavLink>
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateSettings({ themeMode: isLight ? "dark" : "light" })
                }
                title={isLight ? "สลับเป็นธีมเข้ม (#363a55)" : "สลับเป็นธีมสว่าง (#363a55 / #af9c71)"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 text-[var(--wl-text)] transition hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)]"
              >
                {isLight ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ muted: !state.settings.muted })}
                title="เปิด/ปิดเสียง (M)"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 text-[var(--wl-text)] transition hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)]"
              >
                {state.settings.muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                title="เต็มหน้าจอ (F)"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 text-[var(--wl-text)] transition hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
