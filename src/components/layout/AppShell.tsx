import {
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { THEME_CONFIG } from "@/config/theme";
import { useAdminAuth } from "@/context/adminAuthStore";
import { useLottery } from "@/context/LotteryContext";
import { useFullscreen } from "@/hooks/useFullscreen";
import { CarpetBackground } from "@/components/layout/CarpetBackground";

export function AppShell() {
  const { state, updateSettings, bigScreenMode } = useLottery();
  const { isAdmin, logoutAdmin } = useAdminAuth();
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const location = useLocation();
  const navigate = useNavigate();

  const isWelcome = location.pathname === "/";
  const hideChrome = bigScreenMode && location.pathname === "/draw";
  const isLight = state.settings.themeMode === "light";

  const handleLockAdmin = () => {
    if (location.pathname === "/draw") {
      // Navigate first so DrawPage's useBlocker asks for confirmation before locking out
      void navigate("/", {
        replace: true,
        state: { lockAdminOnArrive: true },
      });
      return;
    }
    logoutAdmin();
    void navigate("/", { replace: true });
  };

  useEffect(() => {
    const navState = location.state as { lockAdminOnArrive?: boolean } | null;
    if (location.pathname === "/" && navState?.lockAdminOnArrive) {
      logoutAdmin();
      void navigate("/", { replace: true, state: null });
    }
  }, [location.pathname, location.state, logoutAdmin, navigate]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative flex h-14 items-center gap-1.5 px-2.5 sm:px-4 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? "text-[var(--wl-text)] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[var(--wl-accent)] [html[data-theme='light']_&]:after:bg-[#343b53]"
        : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
    }`;

  return (
    <div className="relative flex min-h-screen flex-col text-[var(--wl-text)]">
      <CarpetBackground />

      {/* Architectural top navigation bar */}
      {!isWelcome && !hideChrome && (
        <header className="z-20 border-b border-[var(--wl-border)] bg-[var(--wl-surface)]">
          <div className="mx-auto flex h-14 max-w-[1880px] items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6">
            <NavLink
              to="/"
              className="flex shrink-0 items-center gap-3"
            >
              <img
                src={THEME_CONFIG.logoUrl}
                alt={THEME_CONFIG.companyName}
                className="h-7 w-auto object-contain sm:h-8"
              />
              <span
                className={`hidden h-5 w-px bg-[var(--wl-border-strong)] ${
                  isAdmin ? "lg:inline-block" : "sm:inline-block"
                }`}
              />
              <div
                className={`hidden min-w-0 items-baseline gap-2 leading-none ${
                  isAdmin ? "lg:flex" : "sm:flex"
                }`}
              >
                <span className="font-display max-w-[190px] truncate text-sm font-semibold tracking-tight text-[var(--wl-text)] xl:max-w-[290px] xl:text-base">
                  {THEME_CONFIG.projectName}
                </span>
                <span className="font-display shrink-0 text-sm italic text-[var(--wl-accent-text)]">
                  {THEME_CONFIG.eventYear}
                </span>
              </div>
            </NavLink>

            {/* Navigation: Admin gets full tabs; public employees only see Home & Directory */}
            {isAdmin ? (
              <nav
                className="flex h-full items-center gap-0.5 sm:gap-1"
                aria-label="เมนูหลักผู้จัดงาน"
              >
                <NavLink to="/draw" className={navLinkClass}>
                  <span>จับรางวัล</span>
                </NavLink>
                <NavLink to="/participants" className={navLinkClass}>
                  <span>รายชื่อ</span>
                </NavLink>
                <NavLink to="/setup" className={navLinkClass}>
                  <span>ตั้งค่า</span>
                  <span className="tabular-nums hidden text-xs text-[var(--wl-text-muted)] md:inline">
                    {state.participants.length}
                  </span>
                </NavLink>
                <NavLink to="/results" className={navLinkClass}>
                  <span>ผลรางวัล</span>
                  <span className="tabular-nums hidden text-xs text-[var(--wl-text-muted)] md:inline">
                    {state.winners.length}
                  </span>
                </NavLink>
              </nav>
            ) : (
              <nav
                className="flex h-full items-center gap-1"
                aria-label="เมนูสำหรับพนักงาน"
              >
                <NavLink to="/" end className={navLinkClass}>
                  <span>หน้าหลัก</span>
                </NavLink>
                <NavLink to="/participants" className={navLinkClass}>
                  <span>ตรวจรายชื่อ</span>
                </NavLink>
              </nav>
            )}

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

              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ muted: !state.settings.muted })
                    }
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
                  <button
                    type="button"
                    onClick={handleLockAdmin}
                    title="ล็อกออกจากโหมดผู้จัดงาน (Admin)"
                    className="flex h-8 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium text-[var(--wl-text-muted)] transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">ออกจากระบบ</span>
                  </button>
                </>
              )}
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
