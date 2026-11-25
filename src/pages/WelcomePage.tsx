import { motion } from "framer-motion";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { Link } from "react-router";
import { THEME_CONFIG } from "@/config/theme";
import { useLottery } from "@/context/LotteryContext";

export function WelcomePage() {
  const { state, eligibleParticipants, updateSettings } = useLottery();
  const totalPrizes = state.prizes.reduce((sum, p) => sum + p.count, 0);
  const isLight = state.settings.themeMode === "light";

  const yarnSwatches = [
    { name: "Cream", hex: THEME_CONFIG.yarnBalls.regularColors[0] },
    { name: "Sage", hex: THEME_CONFIG.yarnBalls.regularColors[1] },
    { name: "Terracotta", hex: THEME_CONFIG.yarnBalls.regularColors[2] },
    { name: "Indigo", hex: THEME_CONFIG.yarnBalls.regularColors[3] },
    { name: "Brass", hex: THEME_CONFIG.yarnBalls.goldColor },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col justify-between px-6 py-8 sm:px-12 lg:px-16 lg:py-10">
      {/* Top Architectural Monograph Strip */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wl-border)] pb-5 text-xs tracking-[0.14em] uppercase text-[var(--wl-text-muted)]">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-[var(--wl-text)]">
            {THEME_CONFIG.companyName}
          </span>
          <span className="hidden h-3 w-px bg-[var(--wl-border-strong)] sm:inline-block" />
          <span className="hidden sm:inline">Est. 1986 · Ban Phai, Khon Kaen</span>
        </div>

        <button
          type="button"
          onClick={() => updateSettings({ themeMode: isLight ? "dark" : "light" })}
          className="flex cursor-pointer items-center gap-2 border border-[var(--wl-border)] bg-[var(--wl-surface)] px-3.5 py-1.5 text-[11px] font-medium tracking-wider text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)]"
        >
          {isLight ? (
            <>
              <Moon className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
              <span>ธีมเข้ม</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
              <span>ธีมสว่าง</span>
            </>
          )}
        </button>
      </header>

      {/* Main Asymmetric Editorial Stage Spread */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="my-auto grid grid-cols-1 items-center gap-12 py-12 lg:grid-cols-12 lg:gap-0"
      >
        {/* Left: Primary Editorial Identity & Action */}
        <div className="flex flex-col items-start lg:col-span-7 lg:pr-14">
          <img
            src={THEME_CONFIG.logoUrl}
            alt={THEME_CONFIG.companyName}
            className="mb-8 h-20 w-auto object-contain sm:h-24"
          />

          <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-[-0.025em] text-[var(--wl-text)] sm:text-7xl xl:text-[5.5rem]">
            {THEME_CONFIG.projectName}{" "}
            <span className="italic font-normal text-[var(--wl-accent)]">
              {THEME_CONFIG.eventYear}
            </span>
          </h1>

          <p className="font-thai mt-5 text-2xl font-normal tracking-wide text-[var(--wl-text)] sm:text-3xl">
            {THEME_CONFIG.eventSubtitle}
          </p>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--wl-text-muted)]">
            งานเลี้ยงฉลองปีใหม่บริษัท {THEME_CONFIG.companyName} — กิจกรรมจับรางวัลลูกบอลไหมพรม
          </p>

          {/* Actions */}
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Link
              to="/draw"
              className="btn-atelier-primary group inline-flex items-center gap-4 px-9 py-4 font-thai text-lg font-medium tracking-wide"
            >
              <span>เข้าสู่เวทีจับรางวัล</span>
              <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>

            <div className="flex items-center gap-6 text-sm font-medium">
              <Link
                to="/setup"
                className="border-b border-[var(--wl-border-strong)] pb-0.5 text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)]"
              >
                ตั้งค่ารายชื่อ & รางวัล
              </Link>
              <Link
                to="/results"
                className="border-b border-transparent pb-0.5 text-[var(--wl-text-muted)] transition-colors hover:border-[var(--wl-border-strong)] hover:text-[var(--wl-text)]"
              >
                สรุปผลรางวัล ({state.winners.length})
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Atelier Specification Sheet (Bespoke Carpet Sample Tag) */}
        <div className="border-t border-[var(--wl-border)] pt-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-14">
          <div className="border border-[var(--wl-border)] bg-[var(--wl-surface)] p-7 sm:p-8 [box-shadow:var(--wl-shadow-card)]">
            <div className="flex items-center justify-between border-b border-[var(--wl-border)] pb-4">
              <span className="font-display text-lg font-medium text-[var(--wl-text)]">
                Event Ledger
              </span>
              <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--wl-accent)]">
                New Year Gala
              </span>
            </div>

            <dl className="divide-y divide-[var(--wl-border)] text-sm">
              <div className="flex items-baseline justify-between py-4">
                <dt className="text-[var(--wl-text-muted)]">ลูกบอลไหมพรมในตู้</dt>
                <dd className="tabular-nums font-thai text-2xl font-semibold text-[var(--wl-text)]">
                  {eligibleParticipants.length}
                  <span className="ml-1.5 text-xs font-normal text-[var(--wl-text-muted)]">
                    / {state.participants.length} คน
                  </span>
                </dd>
              </div>

              <div className="flex items-baseline justify-between py-4">
                <dt className="text-[var(--wl-text-muted)]">จำนวนรางวัลทั้งหมด</dt>
                <dd className="tabular-nums font-thai text-2xl font-semibold text-[var(--wl-text)]">
                  {totalPrizes}
                  <span className="ml-1.5 text-xs font-normal text-[var(--wl-text-muted)]">
                    รางวัล ({state.prizes.length} หมวด)
                  </span>
                </dd>
              </div>

              <div className="flex items-baseline justify-between py-4">
                <dt className="text-[var(--wl-text-muted)]">แหล่งรายชื่อปัจจุบัน</dt>
                <dd className="font-medium text-[var(--wl-text)]">
                  {state.loadReport.source === "data.json"
                    ? "src/data/data.json"
                    : state.loadReport.source === "upload"
                      ? "ไฟล์ JSON ที่อัปโหลด"
                      : "ข้อมูลตัวอย่าง (500 รายการ)"}
                </dd>
              </div>

              <div className="flex items-baseline justify-between py-4">
                <dt className="text-[var(--wl-text-muted)]">กติกาการสุ่ม</dt>
                <dd className="text-right font-medium text-[var(--wl-text)]">
                  {state.settings.noDuplicateWinners
                    ? "ห้ามได้รับรางวัลซ้ำ"
                    : "อนุญาตให้รับซ้ำได้"}
                </dd>
              </div>
            </dl>

            {/* Authentic Carpet Maker Yarn Dye Swatches */}
            <div className="mt-5 border-t border-[var(--wl-border)] pt-5">
              <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[var(--wl-text-muted)]">
                <span>Yarn Dye Palette</span>
                <span className="tabular-nums">
                  {THEME_CONFIG.yarnBalls.goldBallCount} Golden Balls
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {yarnSwatches.map((swatch) => (
                  <div key={swatch.name} className="space-y-1.5">
                    <div
                      className="h-6 w-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                      title={`${swatch.name} (${swatch.hex})`}
                    />
                    <div className="text-[10px] tracking-wide text-[var(--wl-text-muted)]">
                      {swatch.name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Quiet Footer Line */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--wl-border)] pt-4 text-xs text-[var(--wl-text-muted)]">
        <span>คีย์ลัดหน้าเวที: Space เริ่มจับรางวัล · F เต็มจอ · R สุ่มใหม่ · M ปิดเสียง</span>
        <span>Offline Single-Machine Stage Edition</span>
      </footer>
    </div>
  );
}
