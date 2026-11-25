import { AnimatePresence, motion } from "framer-motion";
import { Check, RotateCcw, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_CONFIG } from "@/config/theme";
import type { PendingDrawCandidate } from "@/types/lottery";

interface RevealOverlayProps {
  candidates: PendingDrawCandidate[];
  onConfirmAll: (absentIds: ReadonlySet<string>) => void;
  onRedrawAll: () => void;
}

function formatDepartmentText(department: string): string {
  const clean = department.trim();
  if (!clean) return "";
  return clean.startsWith("แผนก") ? clean : `แผนก ${clean}`;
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

  // Stage 5 Choreography: Yarn Ball expands -> then unfurls smoothly like a rolled carpet
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUnrolled(true);
    }, 480);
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
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#1a1d2e]/94 p-4 sm:p-10"
    >
      {/* Calm overhead theatrical stage wash (no harsh rays) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isSpecial
            ? "radial-gradient(ellipse 68% 52% at 50% 0%, rgba(175,156,113,0.28) 0%, transparent 72%)"
            : "radial-gradient(ellipse 60% 44% at 50% 0%, rgba(175,156,113,0.16) 0%, transparent 68%)",
        }}
      />

      {/* Beat 1: Expanding Yarn Ball from Golden Conduit */}
      {!unrolled && (
        <motion.div
          key="expanding-yarn-ball"
          initial={{ scale: 0.16, y: -220, rotate: -140, opacity: 0.85 }}
          animate={{ scale: 1.08, y: 0, rotate: 140, opacity: 1 }}
          transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 flex h-52 w-52 items-center justify-center rounded-full border border-[#dfd2b2] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
          style={{
            background:
              "radial-gradient(circle at 34% 30%, #f3ecda 0%, #c9ba94 36%, #af9c71 70%, #635639 100%)",
          }}
        >
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 h-full w-full opacity-50"
          >
            <g fill="none" stroke="#53472f" strokeWidth="3.5">
              <path d="M12 65 Q100 18 188 72" />
              <path d="M8 92 Q100 48 192 98" />
              <path d="M14 126 Q100 84 186 132" />
              <path d="M40 16 Q110 100 58 188" />
              <path d="M78 10 Q145 100 98 190" />
              <path d="M125 14 Q175 100 140 184" />
            </g>
          </svg>
          <div className="tabular-nums relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-[#dfd2b2] bg-[#26293d] font-thai text-3xl font-semibold text-white">
            {isBatch ? `${candidates.length}x` : primary.participant.ballLabel}
          </div>
        </motion.div>
      )}

      {/* Beat 2: Unfurling Handcrafted Woven Carpet */}
      {unrolled && (
        <motion.div
          key="unrolled-carpet-stage"
          initial={{ scaleX: 0.06, opacity: 0.7 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 flex w-full max-w-[1400px] items-stretch justify-center"
        >
          {/* Left Woven Tassel Fringe & Machined Brass Roller Rod */}
          <div className="carpet-fringe hidden w-4 shrink-0 opacity-85 sm:block" />
          <div
            className="w-3.5 shrink-0 border-y border-l border-[#dfd2b2]/70 sm:w-4"
            style={{
              background:
                "linear-gradient(90deg, #68593a 0%, #c9ba94 40%, #efe5ce 56%, #9b885f 85%, #584b31 100%)",
            }}
          />

          {/* Main Tapestry Surface */}
          <div
            className={`carpet-reveal-fabric relative flex flex-1 flex-col items-center justify-between border-y-2 px-8 py-10 text-center shadow-[0_32px_90px_rgba(8,10,20,0.75)] sm:px-14 sm:py-12 ${
              isSpecial
                ? "border-[#dfd2b2] bg-[#363a55]"
                : "border-[#af9c71] bg-[#2e324a]"
            }`}
          >
            {/* Architectural inner border keyline + 4 sculpted woven corner frets */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 border border-[#af9c71]/35"
            >
              {/* Top-Left Woven Fret */}
              <span className="absolute -top-px -left-px h-5 w-5 border-t-2 border-l-2 border-[#dfd2b2]/75" />
              <span className="absolute top-1.5 left-1.5 h-2.5 w-2.5 border-t border-l border-[#af9c71]/60" />
              {/* Top-Right Woven Fret */}
              <span className="absolute -top-px -right-px h-5 w-5 border-t-2 border-r-2 border-[#dfd2b2]/75" />
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 border-t border-r border-[#af9c71]/60" />
              {/* Bottom-Left Woven Fret */}
              <span className="absolute -bottom-px -left-px h-5 w-5 border-b-2 border-l-2 border-[#dfd2b2]/75" />
              <span className="absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l border-[#af9c71]/60" />
              {/* Bottom-Right Woven Fret */}
              <span className="absolute -right-px -bottom-px h-5 w-5 border-r-2 border-b-2 border-[#dfd2b2]/75" />
              <span className="absolute right-1.5 bottom-1.5 h-2.5 w-2.5 border-r border-b border-[#af9c71]/60" />
            </div>

            {/* Woven Heritage Back-Stamp Seal (authentic bespoke carpet cloth label) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-7 bottom-6 hidden border border-dashed border-[#af9c71]/45 bg-[#23263b]/60 px-3 py-1.5 text-right leading-tight lg:block"
            >
              <div className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#dfd2b2]/75">
                THE CARPET MAKER
              </div>
              <div className="mt-0.5 text-[9px] tracking-[0.16em] uppercase text-[#af9c71]/75">
                BAN PHAI · EST. 1986
              </div>
            </div>

            {/* Top Crest: Logo + Prize Name */}
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.4 }}
              className="relative z-10 flex flex-col items-center gap-3"
            >
              <div className="flex items-center gap-4">
                <img
                  src={THEME_CONFIG.logoUrl}
                  alt={THEME_CONFIG.companyName}
                  className="h-9 w-auto object-contain"
                />
                {isSpecial && (
                  <span className="border border-[#dfd2b2] bg-[#af9c71]/25 px-3.5 py-1 text-xs font-semibold tracking-[0.18em] uppercase text-white">
                    {isGrand ? "Grand Prize" : "Golden Yarn Ball"}
                  </span>
                )}
              </div>

              <div className="font-thai text-2xl font-medium tracking-wide text-[#dfd2b2] sm:text-3xl">
                {primary.prize.name}
              </div>
            </motion.div>

            {/* Centerpiece Winner Display */}
            {!isBatch ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.45 }}
                className="relative z-10 my-10 flex flex-col items-center gap-4"
              >
                <div className="tabular-nums flex items-center gap-3 border border-[#af9c71]/55 bg-[#23263b] px-5 py-1.5 text-sm font-medium tracking-widest text-[#dfd2b2]">
                  <span>หมายเลขลูกบอล</span>
                  <span className="h-3.5 w-px bg-[#af9c71]/45" />
                  <span className="font-mono text-lg font-semibold text-white">
                    {primary.participant.ballLabel}
                  </span>
                  {primary.participant.id !== primary.participant.ballLabel && (
                    <span className="text-xs text-[#c8cde0]">
                      ({primary.participant.id})
                    </span>
                  )}
                </div>

                {/* Massive Projector-Readable Thai Name */}
                <h1 className="font-thai max-w-5xl text-5xl font-semibold leading-[1.1] tracking-tight text-white sm:text-7xl xl:text-[5.5rem]">
                  {primary.participant.name}
                </h1>

                {primary.participant.department.trim() && (
                  <div className="font-thai text-2xl font-normal text-[#f1f3fa] sm:text-3xl xl:text-4xl">
                    {primary.participant.department.trim().startsWith("แผนก") ? (
                      primary.participant.department.trim()
                    ) : (
                      <>
                        <span className="text-[#dfd2b2]">แผนก</span>{" "}
                        <span>{primary.participant.department.trim()}</span>
                      </>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center gap-4">
                  <span className="h-px w-14 bg-[#af9c71]/60" />
                  <p className="font-thai text-xl font-medium tracking-wide text-[#dfd2b2] sm:text-2xl">
                    {THEME_CONFIG.celebrationWish}
                  </p>
                  <span className="h-px w-14 bg-[#af9c71]/60" />
                </div>
              </motion.div>
            ) : (
              /* Multi-Draw Batch Matrix: Border-Collapsed Gallery Plaques */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.4 }}
                className="relative z-10 my-7 w-full"
              >
                <div
                  className={`grid gap-px border border-[#af9c71]/45 bg-[#af9c71]/35 ${
                    candidates.length <= 3
                      ? "grid-cols-1 md:grid-cols-3"
                      : candidates.length <= 6
                        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                        : "grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
                  }`}
                >
                  {candidates.map((item) => {
                    const isMarkedAbsent = absentIds.has(item.participant.id);
                    return (
                      <div
                        key={item.participant.id}
                        className={`flex flex-col justify-between p-5 text-left transition-colors ${
                          isMarkedAbsent
                            ? "bg-[#2a1f28] opacity-65"
                            : item.isGoldBall
                              ? "bg-[#3d4261]"
                              : "bg-[#262a40]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="tabular-nums font-mono font-semibold text-[#dfd2b2]">
                              #{item.participant.ballLabel}
                              {item.participant.id !== item.participant.ballLabel
                                ? ` · ${item.participant.id}`
                                : ""}
                            </span>
                            {item.isGoldBall && (
                              <span className="border border-[#dfd2b2] px-1.5 py-0.5 text-[10px] font-medium text-[#dfd2b2]">
                                ลูกทอง
                              </span>
                            )}
                          </div>

                          <div
                            className={`font-thai mt-3 text-2xl font-semibold leading-snug text-white xl:text-[1.75rem] ${
                              isMarkedAbsent ? "line-through opacity-70" : ""
                            }`}
                          >
                            {item.participant.name}
                          </div>
                          <div className="mt-1 text-sm text-[#c8cde0]">
                            {formatDepartmentText(item.participant.department) || "—"}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleAbsent(item.participant.id)}
                          className={`mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 border py-1.5 text-xs font-medium transition-colors ${
                            isMarkedAbsent
                              ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                              : "border-[#af9c71]/35 text-[#d5d8e8] hover:border-rose-400/70 hover:bg-rose-500/15 hover:text-rose-200"
                          }`}
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>
                            {isMarkedAbsent
                              ? "ยกเลิกตัดออก (อยู่ในงาน)"
                              : "ไม่อยู่ในงาน (ตัดออก)"}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <p className="font-thai mt-6 text-lg font-medium tracking-wide text-[#dfd2b2] sm:text-xl">
                  {THEME_CONFIG.celebrationWish}
                </p>
              </motion.div>
            )}

            {/* Bottom Host Action Bar */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.36 }}
              className="relative z-10 flex flex-wrap items-center justify-center gap-4 pt-2"
            >
              <button
                type="button"
                onClick={onRedrawAll}
                className="flex cursor-pointer items-center gap-2.5 border border-rose-300/60 bg-rose-950/35 px-6 py-3 font-thai text-base font-medium text-white transition-colors hover:border-rose-300 hover:bg-rose-900/55"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {isBatch
                    ? "สุ่มใหม่ทั้งหมด (ตัดออกทั้งหมด)"
                    : "สุ่มใหม่ (ไม่อยู่ในงาน)"}
                </span>
                <kbd className="bg-black/30 px-1.5 py-0.5 text-xs">R</kbd>
              </button>

              <button
                type="button"
                onClick={() => onConfirmAll(absentIds)}
                className="btn-atelier-primary flex cursor-pointer items-center gap-2.5 px-8 py-3 font-thai text-base font-semibold"
              >
                <Check className="h-4 w-4" />
                <span>
                  {isBatch
                    ? absentIds.size > 0
                      ? `ยืนยัน ${presentCount} คน · ตัดออก ${absentIds.size} คน`
                      : `ยืนยันผู้โชคดีทั้งหมด (${candidates.length} คน)`
                    : "ยืนยันผู้โชคดี"}
                </span>
                <kbd className="bg-black/15 px-1.5 py-0.5 text-xs">Space</kbd>
              </button>
            </motion.div>
          </div>

          {/* Right Machined Brass Roller Rod & Woven Fringe */}
          <div
            className="w-3.5 shrink-0 border-y border-r border-[#dfd2b2]/70 sm:w-4"
            style={{
              background:
                "linear-gradient(90deg, #584b31 0%, #9b885f 15%, #efe5ce 44%, #c9ba94 60%, #68593a 100%)",
            }}
          />
          <div className="carpet-fringe hidden w-4 shrink-0 opacity-85 sm:block" />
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
