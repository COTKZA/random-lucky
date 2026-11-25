import {
  Maximize2,
  Minimize2,
  Moon,
  Sun,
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
    `relative flex h-14 items-center gap-1.5 px-2.5 sm:px-4 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? "text-[var(--wl-text)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[var(--wl-accent)] [html[data-theme='light']_&]:after:bg-[#363a55]"
        : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
    }`;

  return (
    <div className="relative flex min-h-screen flex-col text-[var(--wl-text)]">
      <CarpetBackground />

      {/* Quiet architectural sample-data notice ribbon */}
      {/* {state.loadReport.usingSampleFallback && !hideChrome && (
        <div className="z-30 flex items-center justify-center gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-bg-secondary)] px-4 py-1.5 text-xs text-[var(--wl-text-muted)]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--wl-accent)]" />
          <span>
            <strong className="font-semibold text-[var(--wl-text)]">
              กำลังใช้ข้อมูลตัวอย่าง
            </strong>{" "}
            — {state.loadReport.fallbackReason}
          </span>
        </div>
      )} */}

      {/* Architectural top navigation bar */}
      {!isWelcome && !hideChrome && (
        <header className="z-20 border-b border-[var(--wl-border)] bg-[var(--wl-surface)]">
          <div className="mx-auto flex h-14 max-w-[1880px] items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6">
            <NavLink to="/" className="flex shrink-0 items-center gap-3">
              <img
                src={THEME_CONFIG.logoUrl}
                alt={THEME_CONFIG.companyName}
                className="h-7 w-auto object-contain sm:h-8"
              />
              <span className="hidden h-5 w-px bg-[var(--wl-border-strong)] md:inline-block" />
              <div className="hidden items-baseline gap-2 leading-none md:flex">
                <span className="font-display text-base font-semibold tracking-tight text-[var(--wl-text)]">
                  {THEME_CONFIG.projectName}
                </span>
                <span className="font-display text-sm italic text-[var(--wl-accent)]">
                  {THEME_CONFIG.eventYear}
                </span>
              </div>
            </NavLink>

            <nav className="flex h-full items-center gap-0.5 sm:gap-1" aria-label="เมนูหลัก">
              <NavLink to="/draw" className={navLinkClass}>
                <span>จับรางวัล</span>
              </NavLink>
              <NavLink to="/setup" className={navLinkClass}>
                <span>ตั้งค่า</span>
                <span className="tabular-nums hidden text-xs text-[var(--wl-text-muted)] sm:inline">
                  {state.participants.length}
                </span>
              </NavLink>
              <NavLink to="/results" className={navLinkClass}>
                <span>ผลรางวัล</span>
                <span className="tabular-nums hidden text-xs text-[var(--wl-text-muted)] sm:inline">
                  {state.winners.length}
                </span>
              </NavLink>
            </nav>

            <div className="flex items-center divide-x divide-[var(--wl-border)] border border-[var(--wl-border)] bg-[var(--wl-bg)]/45">
              <button
                type="button"
                onClick={() =>
                  updateSettings({ themeMode: isLight ? "dark" : "light" })
                }
                title={isLight ? "สลับเป็นธีมเข้ม" : "สลับเป็นธีมสว่าง"}
                className="flex h-8 w-9 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] transition-colors hover:bg-[var(--wl-accent)]/15 hover:text-[var(--wl-text)]"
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
                className="flex h-8 w-9 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] transition-colors hover:bg-[var(--wl-accent)]/15 hover:text-[var(--wl-text)]"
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
                className="flex h-8 w-9 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] transition-colors hover:bg-[var(--wl-accent)]/15 hover:text-[var(--wl-text)]"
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
