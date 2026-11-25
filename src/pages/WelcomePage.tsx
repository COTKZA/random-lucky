import { motion } from "framer-motion";
import { ArrowRight, Moon, Settings, Sparkles, Sun, Trophy, Users } from "lucide-react";
import { Link } from "react-router";
import { THEME_CONFIG } from "@/config/theme";
import { useLottery } from "@/context/LotteryContext";

export function WelcomePage() {
  const { state, eligibleParticipants, updateSettings } = useLottery();
  const totalPrizes = state.prizes.reduce((sum, p) => sum + p.count, 0);
  const isLight = state.settings.themeMode === "light";

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-12 text-center">
      {/* Quick Theme Switcher in top-right corner */}
      <button
        type="button"
        onClick={() => updateSettings({ themeMode: isLight ? "dark" : "light" })}
        className="absolute top-5 right-5 z-20 flex cursor-pointer items-center gap-2 rounded-full border border-[var(--wl-border-strong)] bg-[var(--wl-surface)]/90 px-4 py-2 text-xs font-semibold text-[var(--wl-text)] shadow-sm backdrop-blur-md transition hover:border-[var(--wl-accent)]"
      >
        {isLight ? (
          <>
            <Moon className="h-3.5 w-3.5 text-[#363a55]" />
            <span>สลับธีมเข้ม</span>
          </>
        ) : (
          <>
            <Sun className="h-3.5 w-3.5 text-[#af9c71]" />
            <span>สลับธีมสว่าง</span>
          </>
        )}
      </button>
      {/* Subtle champagne gold stage halo behind logo */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(175,156,113,0.65) 0%, rgba(175,156,113,0.14) 48%, transparent 72%)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex max-w-4xl flex-col items-center"
      >
        {/* Heritage company badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--wl-border-strong)] bg-[var(--wl-surface)]/80 px-5 py-1.5 text-xs font-medium tracking-[0.2em] uppercase text-[var(--wl-accent-light)] backdrop-blur-md">
          <span>{THEME_CONFIG.companyName}</span>
        </div>

        {/* Company Logo */}
        <motion.div
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.12, duration: 0.65 }}
          className="mb-6 flex h-36 w-56 items-center justify-center rounded-3xl border border-[var(--wl-border-strong)] bg-[var(--wl-surface)]/75 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          <img
            src={THEME_CONFIG.logoUrl}
            alt={THEME_CONFIG.companyName}
            className="h-full w-full object-contain drop-shadow-[0_4px_18px_rgba(201,162,77,0.4)]"
          />
        </motion.div>

        {/* Main Event Title */}
        <h1 className="font-display gold-text-shimmer text-5xl font-bold tracking-tight sm:text-7xl xl:text-8xl">
          {THEME_CONFIG.eventHeadline}
        </h1>

        <p className="font-thai mt-4 text-2xl font-medium tracking-wide text-[var(--wl-text)] sm:text-3xl">
          {THEME_CONFIG.eventSubtitle}
        </p>

        <p className="mt-2 text-xs tracking-[0.22em] uppercase text-[var(--wl-text-muted)]">
          {THEME_CONFIG.companyTagline}
        </p>

        {/* Decorative woven divider */}
        <div className="my-8 flex items-center gap-4">
          <span className="h-[1px] w-20 bg-gradient-to-r from-transparent to-[var(--wl-accent)]" />
          <Sparkles className="h-5 w-5 text-[var(--wl-accent)]" />
          <span className="h-[1px] w-20 bg-gradient-to-l from-transparent to-[var(--wl-accent)]" />
        </div>

        {/* Quick Live Status Chips */}
        <div className="mb-9 flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/80 px-4 py-2 text-sm">
            <Users className="h-4 w-4 text-[var(--wl-accent)]" />
            <span>
              ลูกบอลพร้อมสุ่ม{" "}
              <strong className="text-[var(--wl-accent-light)]">
                {eligibleParticipants.length}
              </strong>{" "}
              / {state.participants.length} คน
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/80 px-4 py-2 text-sm">
            <Trophy className="h-4 w-4 text-[var(--wl-accent)]" />
            <span>
              รางวัลทั้งหมด{" "}
              <strong className="text-[var(--wl-accent-light)]">
                {totalPrizes}
              </strong>{" "}
              รางวัล ({state.prizes.length} หมวด)
            </span>
          </div>
        </div>

        {/* Primary & Secondary CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/draw"
            className="gold-metallic group flex items-center gap-3 rounded-full px-10 py-4 font-thai text-xl font-bold text-[#1f2235] shadow-[0_0_40px_rgba(175,156,113,0.5)] transition hover:scale-[1.03] hover:shadow-[0_0_55px_rgba(212,197,158,0.72)]"
          >
            <Sparkles className="h-5 w-5" />
            <span>เข้าสู่การจับรางวัล</span>
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            to="/setup"
            className="flex items-center gap-2 rounded-full border border-[var(--wl-border-strong)] bg-[var(--wl-surface)]/80 px-6 py-4 font-thai text-base font-medium text-[var(--wl-text)] backdrop-blur-md transition hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent-light)]"
          >
            <Settings className="h-4 w-4" />
            <span>ตั้งค่ารายชื่อ & รางวัล</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
