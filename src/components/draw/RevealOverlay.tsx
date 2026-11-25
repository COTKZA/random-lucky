import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Crown, RotateCcw, Sparkles, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_CONFIG } from "@/config/theme";
import type { PendingDrawCandidate } from "@/types/lottery";

interface RevealOverlayProps {
  candidates: PendingDrawCandidate[];
  onConfirmAll: (absentIds: ReadonlySet<string>) => void;
  onRedrawAll: () => void;
}

function RevealModalContent({
  candidates,
  onConfirmAll,
  onRedrawAll,
}: RevealOverlayProps) {
  const [unrolled, setUnrolled] = useState(false);
  const [absentIds, setAbsentIds] = useState<Set<string>>(() => new Set());

  const isBatch = candidates.length > 1;
  const primary = candidates[0]!;
  const isGrand = primary.prize.tier === "grand";
  const hasGoldBall = candidates.some((c) => c.isGoldBall);
  const isSpecial = isGrand || hasGoldBall;

  // Stage 5 Choreography: Yarn Ball expands full screen -> then unrolls into luxury carpet
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUnrolled(true);
    }, 520);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleAbsent = (participantId: string) => {
    setAbsentIds((prev) => {
      const next = new Set(prev);
      if (next.has(participantId)) {
        next.delete(participantId);
      } else {
        next.add(participantId);
      }
      return next;
    });
  };

  const presentCount = candidates.length - absentIds.size;

  return (
    <motion.div
      key="reveal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#1e2133]/93 p-4 backdrop-blur-md sm:p-8"
    >
      {/* Ambient Champagne Gold Sunburst Rays (intensified for Grand Prize / Gold Yarn Ball) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: isSpecial ? 0.54 : 0.28,
          scale: 1.15,
          rotate: 360,
        }}
        transition={{
          opacity: { duration: 0.7 },
          scale: { duration: 0.9 },
          rotate: { duration: 28, repeat: Infinity, ease: "linear" },
        }}
        className="pointer-events-none absolute h-[1100px] w-[1100px] rounded-full"
        style={{
          background: isSpecial
            ? "repeating-conic-gradient(from 0deg, rgba(223,210,178,0.36) 0deg 10deg, transparent 10deg 22deg)"
            : "repeating-conic-gradient(from 0deg, rgba(175,156,113,0.22) 0deg 12deg, transparent 12deg 28deg)",
          maskImage: "radial-gradient(circle, black 10%, transparent 66%)",
          WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 66%)",
        }}
      />

      {/* Beat 1: Expanding Golden Yarn Ball before Carpet Unroll */}
      {!unrolled && (
        <motion.div
          key="expanding-yarn-ball"
          initial={{ scale: 0.12, y: -260, rotate: -180, opacity: 0.8 }}
          animate={{ scale: 1.18, y: 0, rotate: 180, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 flex h-56 w-56 items-center justify-center rounded-full shadow-[0_0_90px_rgba(175,156,113,0.85)]"
          style={{
            background:
              "radial-gradient(circle at 32% 30%, #F7F1E2 0%, #D4C59E 34%, #AF9C71 70%, #655739 100%)",
          }}
        >
          {/* Twisted yarn texture arcs */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 h-full w-full opacity-55"
          >
            <g fill="none" stroke="#5A4D33" strokeWidth="4">
              <path d="M12 65 Q100 18 188 72" />
              <path d="M8 92 Q100 48 192 98" />
              <path d="M14 126 Q100 84 186 132" />
              <path d="M40 16 Q110 100 58 188" />
              <path d="M78 10 Q145 100 98 190" />
              <path d="M125 14 Q175 100 140 184" />
            </g>
          </svg>
          <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#EFE5CE] bg-[#2a2d44]/92 font-thai text-3xl font-bold text-white shadow-inner">
            {isBatch ? `${candidates.length}x` : primary.participant.ballLabel}
          </div>
        </motion.div>
      )}

      {/* Beat 2: Unrolling Luxury Woven Carpet Reveal */}
      {unrolled && (
        <motion.div
          key="unrolled-carpet-stage"
          initial={{ scaleX: 0.08, opacity: 0.6 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 flex w-full max-w-[1440px] items-stretch justify-center"
        >
          {/* Left Carpet Fringe & Gilded Roller Rod */}
          <div className="hidden w-5 shrink-0 carpet-fringe opacity-85 sm:block" />
          <div
            className="w-4 shrink-0 rounded-full border border-[#EFE5CE]/70 shadow-[0_0_24px_rgba(175,156,113,0.65)] sm:w-5"
            style={{
              background:
                "linear-gradient(90deg, #68593A 0%, #D4C59E 35%, #F7F1E2 55%, #AF9C71 82%, #594C32 100%)",
            }}
          />

          {/* Main Woven Tapestry Carpet Body */}
          <div
            className={`carpet-reveal-fabric relative flex flex-1 flex-col items-center justify-between overflow-hidden border-y-[4px] px-6 py-8 text-center shadow-[0_30px_100px_rgba(10,12,24,0.82)] sm:px-12 sm:py-10 ${
              isSpecial
                ? "border-[#E5D8B8] bg-gradient-to-b from-[#454a6b] via-[#363a55] to-[#26293d]"
                : "border-[#af9c71] bg-gradient-to-b from-[#3f4463] via-[#363a55] to-[#282b40]"
            }`}
          >
            {/* Decorative double gold inner border frame */}
            <div className="pointer-events-none absolute inset-3 rounded-lg border border-[#af9c71]/55" />
            <div className="pointer-events-none absolute inset-5 rounded-md border border-[#af9c71]/25" />

            {/* Top Emblem: Logo + Prize Name + Special Tier Badge */}
            <motion.div
              initial={{ opacity: 0, y: -18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.45 }}
              className="relative z-10 flex flex-col items-center gap-2.5"
            >
              <div className="flex items-center gap-3">
                <img
                  src={THEME_CONFIG.logoUrl}
                  alt={THEME_CONFIG.companyName}
                  className="h-10 w-auto object-contain"
                />
                {isSpecial && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D8B8] bg-gradient-to-r from-[#af9c71]/40 to-[#e5d8b8]/25 px-4 py-1 text-sm font-bold tracking-wider text-white shadow-[0_0_24px_rgba(175,156,113,0.5)]">
                    {isGrand ? (
                      <>
                        <Crown className="h-4 w-4 text-[#EFE3C4]" />
                        <span>GRAND PRIZE • รางวัลใหญ่พิเศษ</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-[#EFE3C4]" />
                        <span>GOLDEN YARN BALL BONUS</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="font-thai text-2xl font-semibold tracking-wide text-[#dfd2b2] sm:text-3xl">
                {primary.prize.name}
              </div>
            </motion.div>

            {/* Centerpiece Winner Display (Single Huge Stage vs Batch Grid) */}
            {!isBatch ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.34, duration: 0.5 }}
                className="relative z-10 my-8 flex flex-col items-center gap-4"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-[#af9c71]/70 bg-[#23263a]/70 px-5 py-1.5 font-thai text-lg font-bold tracking-widest text-[#dfd2b2]">
                  <span>หมายเลขลูกบอล</span>
                  <span className="text-xl text-white">
                    {primary.participant.ballLabel}
                  </span>
                  {primary.participant.id !== primary.participant.ballLabel && (
                    <span className="text-sm text-[#d5d8e8]">
                      ({primary.participant.id})
                    </span>
                  )}
                  {primary.isGoldBall && (
                    <span className="ml-1 rounded-full bg-[#af9c71] px-2 py-0.5 text-xs text-[#1f2235]">
                      ลูกทอง
                    </span>
                  )}
                </div>

                {/* HUGE Projector-Readable Name */}
                <h1 className="font-thai max-w-5xl text-5xl font-bold leading-tight tracking-tight text-white drop-shadow-[0_6px_26px_rgba(175,156,113,0.45)] sm:text-7xl xl:text-[5.5rem]">
                  {primary.participant.name}
                </h1>

                {/* Department */}
                {primary.participant.department && (
                  <div className="font-thai text-2xl font-medium text-[#e4e6f2] sm:text-3xl xl:text-4xl">
                    {primary.participant.department}
                  </div>
                )}

                {/* New Year Blessing */}
                <div className="mt-3 flex items-center gap-3">
                  <span className="h-[1px] w-14 bg-gradient-to-r from-transparent to-[#af9c71]" />
                  <p className="gold-text-shimmer font-thai text-xl font-semibold tracking-wider sm:text-2xl xl:text-3xl">
                    {THEME_CONFIG.celebrationWish}
                  </p>
                  <span className="h-[1px] w-14 bg-gradient-to-l from-transparent to-[#af9c71]" />
                </div>
              </motion.div>
            ) : (
              /* Multi-Draw Batch Grid (2..10 Winners readable on 1080p) */
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.45 }}
                className="relative z-10 my-6 w-full"
              >
                <div
                  className={`grid gap-3.5 ${
                    candidates.length <= 3
                      ? "grid-cols-1 md:grid-cols-3"
                      : candidates.length <= 6
                        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                        : "grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
                  }`}
                >
                  {candidates.map((item, idx) => {
                    const isMarkedAbsent = absentIds.has(item.participant.id);
                    return (
                      <motion.div
                        key={item.participant.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.32 + idx * 0.06 }}
                        className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                          isMarkedAbsent
                            ? "border-rose-500/60 bg-rose-950/35 opacity-65"
                            : item.isGoldBall
                              ? "border-[#e5d8b8] bg-gradient-to-br from-[#af9c71]/32 to-[#272a40]/92 shadow-[0_0_24px_rgba(175,156,113,0.28)]"
                              : "border-[#af9c71]/50 bg-[#23263a]/70"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#af9c71]/28 px-2.5 py-0.5 font-thai text-xs font-bold text-[#efe5ce]">
                              #{item.participant.ballLabel}
                            </span>
                            {item.isGoldBall && (
                              <span className="rounded-full bg-[#af9c71] px-2 py-0.5 text-[10px] font-bold text-[#1f2235]">
                                ★ ลูกทอง
                              </span>
                            )}
                          </div>

                          <div
                            className={`font-thai mt-2.5 text-2xl font-bold leading-snug text-white xl:text-3xl ${
                              isMarkedAbsent ? "line-through opacity-75" : ""
                            }`}
                          >
                            {item.participant.name}
                          </div>
                          <div className="mt-1 text-sm text-[#d5d8e8]">
                            {item.participant.department || "—"}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleAbsent(item.participant.id)}
                          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold transition ${
                            isMarkedAbsent
                              ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                              : "border-rose-400/45 bg-rose-500/10 text-rose-200 hover:bg-rose-500/25"
                          }`}
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>
                            {isMarkedAbsent
                              ? "ยกเลิกตัดออก (อยู่ในงาน)"
                              : "ไม่อยู่ในงาน (ตัดออก)"}
                          </span>
                        </button>
                      </motion.div>
                    );
                  })}
                </div>

                <p className="gold-text-shimmer font-thai mt-5 text-xl font-semibold sm:text-2xl">
                  {THEME_CONFIG.celebrationWish}
                </p>
              </motion.div>
            )}

            {/* Bottom Host Controls: Confirm vs Re-draw */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="relative z-10 flex flex-wrap items-center justify-center gap-4 pt-2"
            >
              <button
                type="button"
                onClick={onRedrawAll}
                className="flex cursor-pointer items-center gap-2.5 rounded-full border-2 border-rose-400/70 bg-rose-950/50 px-6 py-3 font-thai text-base font-semibold text-white transition hover:bg-rose-600/80"
              >
                <RotateCcw className="h-5 w-5" />
                <span>
                  {isBatch
                    ? "สุ่มใหม่ทั้งหมด (ตัดออกทั้งหมด)"
                    : "สุ่มใหม่ (ไม่อยู่ในงาน)"}
                </span>
                <kbd className="rounded bg-black/35 px-2 py-0.5 text-xs">R</kbd>
              </button>

              <button
                type="button"
                onClick={() => onConfirmAll(absentIds)}
                className="gold-metallic flex cursor-pointer items-center gap-2.5 rounded-full px-8 py-3 font-thai text-lg font-bold text-[#1f2235] shadow-[0_0_32px_rgba(175,156,113,0.55)] transition hover:scale-[1.03]"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  {isBatch
                    ? absentIds.size > 0
                      ? `ยืนยัน ${presentCount} คน / ตัดออก ${absentIds.size} คน`
                      : `ยืนยันผู้โชคดีทั้งหมด (${candidates.length} คน)`
                    : "ยืนยันผู้โชคดี"}
                </span>
                <kbd className="rounded bg-black/20 px-2 py-0.5 text-xs">
                  Space
                </kbd>
              </button>
            </motion.div>
          </div>

          {/* Right Gilded Roller Rod & Carpet Fringe */}
          <div
            className="w-4 shrink-0 rounded-full border border-[#EFE5CE]/70 shadow-[0_0_24px_rgba(175,156,113,0.65)] sm:w-5"
            style={{
              background:
                "linear-gradient(90deg, #594C32 0%, #AF9C71 18%, #F7F1E2 45%, #D4C59E 65%, #68593A 100%)",
            }}
          />
          <div className="hidden w-5 shrink-0 carpet-fringe opacity-85 sm:block" />
        </motion.div>
      )}
    </motion.div>
  );
}

export function RevealOverlay({
  candidates,
  onConfirmAll,
  onRedrawAll,
}: RevealOverlayProps) {
  const modalKey = candidates.map((c) => c.participant.id).join("|");

  return (
    <AnimatePresence>
      {candidates.length > 0 && (
        <RevealModalContent
          key={modalKey}
          candidates={candidates}
          onConfirmAll={onConfirmAll}
          onRedrawAll={onRedrawAll}
        />
      )}
    </AnimatePresence>
  );
}
