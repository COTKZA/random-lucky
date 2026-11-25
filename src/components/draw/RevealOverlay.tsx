import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  UserCheck,
  UserX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { THEME_CONFIG } from "@/config/theme";
import { soundManager } from "@/lib/sound";
import type { PendingDrawCandidate } from "@/types/lottery";

interface RevealOverlayProps {
  candidates: PendingDrawCandidate[];
  claimCountdownSec: number;
  onConfirmAll: (absentIds: ReadonlySet<string>) => void;
  onRedrawAll: () => void;
  onTimeExpiredChange?: (expired: boolean) => void;
}

function formatDepartmentText(department: string): string {
  const clean = department.trim();
  if (!clean) return "";
  return clean.startsWith("แผนก") ? clean : `แผนก ${clean}`;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function RevealModalContent({
  candidates,
  claimCountdownSec,
  onConfirmAll,
  onRedrawAll,
  onTimeExpiredChange,
}: RevealOverlayProps) {
  const timerEnabled = claimCountdownSec > 0;
  const initialSec = Math.max(0, Math.round(claimCountdownSec));

  const [unrolled, setUnrolled] = useState(false);
  const [absentIds, setAbsentIds] = useState<Set<string>>(() => new Set());
  const [remainingSec, setRemainingSec] = useState<number>(initialSec);
  const [totalTimerSec, setTotalTimerSec] = useState<number>(
    Math.max(1, initialSec),
  );
  const [isPaused, setIsPaused] = useState(false);

  const isBatch = candidates.length > 1;
  const primary = candidates[0]!;
  const isGrand = primary.prize.tier === "grand";
  const hasGoldBall = candidates.some((c) => c.isGoldBall);
  const isSpecial = isGrand || hasGoldBall;
  const isExpired = timerEnabled && unrolled && remainingSec === 0;
  const isUrgent = timerEnabled && unrolled && remainingSec > 0 && remainingSec <= 10;
  const isCounting = timerEnabled && unrolled && !isPaused && remainingSec > 0;

  // Stage 5 Choreography: Yarn Ball expands -> then unfurls smoothly like a rolled carpet
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUnrolled(true);
    }, 480);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync timeout status back to DrawPage (guards accidental Space confirm after 00:00)
  useEffect(() => {
    onTimeExpiredChange?.(isExpired);
  }, [isExpired, onTimeExpiredChange]);

  useEffect(() => {
    return () => {
      onTimeExpiredChange?.(false);
    };
  }, [onTimeExpiredChange]);

  // 1-second claim countdown ticker
  useEffect(() => {
    if (!isCounting) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isCounting]);

  // Play crisp offline tick in final 5 seconds and time-up chime at 00:00
  const prevRemainingRef = useRef(remainingSec);
  useEffect(() => {
    const prev = prevRemainingRef.current;
    prevRemainingRef.current = remainingSec;
    if (!timerEnabled || !unrolled) return;
    if (remainingSec < prev) {
      if (remainingSec === 0) {
        soundManager.playCountdownExpired();
      } else if (remainingSec <= 5) {
        soundManager.playCountdownTick(remainingSec <= 3);
      }
    }
  }, [remainingSec, timerEnabled, unrolled]);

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

  const markAllPresent = () => {
    setAbsentIds(new Set());
  };

  const markAllAbsent = () => {
    setAbsentIds(new Set(candidates.map((c) => c.participant.id)));
  };

  const handleExtend10s = () => {
    const next = remainingSec + 10;
    setRemainingSec(next);
    setTotalTimerSec((currTotal) => Math.max(currTotal, next));
    setIsPaused(false);
  };

  const handleResetTimer = () => {
    const base = Math.max(0, Math.round(claimCountdownSec));
    setRemainingSec(base);
    setTotalTimerSec(Math.max(1, base));
    setIsPaused(false);
  };

  const presentCount = candidates.length - absentIds.size;
  const progressPct = timerEnabled
    ? Math.max(0, Math.min(100, (remainingSec / totalTimerSec) * 100))
    : 0;

  return (
    <motion.div
      key="reveal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto bg-[#1a1d2e]/94 p-4 sm:p-8"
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
                className="relative z-10 my-7 flex flex-col items-center gap-3.5 sm:my-8"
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

                <div className="mt-2 flex items-center gap-4">
                  <span className="h-px w-14 bg-[#af9c71]/60" />
                  <p className="font-thai text-lg font-medium tracking-wide text-[#dfd2b2] sm:text-2xl">
                    {THEME_CONFIG.celebrationWish}
                  </p>
                  <span className="h-px w-14 bg-[#af9c71]/60" />
                </div>
              </motion.div>
            ) : (
              /* Multi-Draw Batch Matrix: Clickable Cards + Quick Selection Bar */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.4 }}
                className="relative z-10 my-5 w-full"
              >
                {/* Quick Selection Toolbar */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border border-[#af9c71]/35 bg-[#23263b]/80 px-4 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-[#c8cde0]">
                      คลิกที่การ์ดแต่ละคนเพื่อสลับสถานะ:
                    </span>
                    <span className="tabular-nums font-semibold text-emerald-300">
                      อยู่ในงาน {presentCount} คน
                    </span>
                    <span className="text-[#af9c71]/50">·</span>
                    <span className="tabular-nums font-semibold text-rose-300">
                      ไม่อยู่ในงาน {absentIds.size} คน
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={absentIds.size === 0}
                      onClick={markAllPresent}
                      className="inline-flex cursor-pointer items-center gap-1 border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserCheck className="h-3 w-3" />
                      <span>เลือกทุกคนว่าอยู่</span>
                    </button>
                    <button
                      type="button"
                      disabled={presentCount === 0}
                      onClick={markAllAbsent}
                      className="inline-flex cursor-pointer items-center gap-1 border border-rose-400/45 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition-colors hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserX className="h-3 w-3" />
                      <span>ติ๊กทุกคนว่าไม่อยู่</span>
                    </button>
                  </div>
                </div>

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
                      <button
                        key={item.participant.id}
                        type="button"
                        aria-pressed={isMarkedAbsent}
                        onClick={() => toggleAbsent(item.participant.id)}
                        className={`group flex cursor-pointer flex-col justify-between p-4 text-left transition-colors ${
                          isMarkedAbsent
                            ? "bg-[#2a1d26] opacity-75 hover:bg-[#33222d]"
                            : item.isGoldBall
                              ? "bg-[#3d4261] hover:bg-[#454b6e]"
                              : "bg-[#262a40] hover:bg-[#2f3450]"
                        }`}
                      >
                        <div className="w-full">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="tabular-nums font-mono font-semibold text-[#dfd2b2]">
                                #{item.participant.ballLabel}
                              </span>
                              {item.isGoldBall && (
                                <span className="border border-[#dfd2b2] px-1.5 py-0.5 text-[10px] font-medium text-[#dfd2b2]">
                                  ลูกทอง
                                </span>
                              )}
                            </div>

                            <span
                              className={`inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 text-[10px] font-medium ${
                                isMarkedAbsent
                                  ? "border-rose-400/65 bg-rose-500/20 text-rose-200"
                                  : "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                              }`}
                            >
                              {isMarkedAbsent ? (
                                <>
                                  <UserX className="h-3 w-3" />
                                  <span>ไม่อยู่ในงาน</span>
                                </>
                              ) : (
                                <>
                                  <Check className="h-3 w-3" />
                                  <span>อยู่ในงาน</span>
                                </>
                              )}
                            </span>
                          </div>

                          <div
                            className={`font-thai mt-2.5 text-xl font-semibold leading-snug text-white xl:text-2xl ${
                              isMarkedAbsent ? "line-through opacity-70" : ""
                            }`}
                          >
                            {item.participant.name}
                          </div>
                          <div className="mt-1 text-xs text-[#c8cde0] sm:text-sm">
                            {formatDepartmentText(item.participant.department) || "—"}
                          </div>
                        </div>

                        <div
                          className={`mt-3 w-full border-t pt-2 text-[11px] font-medium transition-colors ${
                            isMarkedAbsent
                              ? "border-rose-400/25 text-emerald-200 group-hover:text-emerald-100"
                              : "border-[#af9c71]/20 text-[#c8cde0]/80 group-hover:text-rose-200"
                          }`}
                        >
                          {isMarkedAbsent
                            ? "คลิกเพื่อยกเลิก (กลับมาอยู่ในงาน)"
                            : "คลิกการ์ดนี้หากไม่อยู่ในงาน"}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="font-thai mt-4 text-base font-medium tracking-wide text-[#dfd2b2] sm:text-lg">
                  {THEME_CONFIG.celebrationWish}
                </p>
              </motion.div>
            )}

            {/* Winner Claim Countdown Strip */}
            {timerEnabled && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.32 }}
                className={`relative z-10 mb-4 w-full max-w-2xl border px-4 py-3 text-left transition-colors ${
                  isExpired
                    ? "border-rose-400/85 bg-rose-950/50"
                    : isUrgent
                      ? "border-amber-400/75 bg-[#23263b]/90"
                      : "border-[#af9c71]/55 bg-[#23263b]/85"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {isExpired ? (
                      <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
                    ) : (
                      <Clock
                        className={`h-5 w-5 shrink-0 ${
                          isUrgent ? "text-amber-300" : "text-[#dfd2b2]"
                        }`}
                      />
                    )}
                    <div>
                      <div
                        className={`font-thai text-xs font-medium ${
                          isExpired
                            ? "text-rose-200"
                            : isUrgent
                              ? "text-amber-200"
                              : "text-[#dfd2b2]"
                        }`}
                      >
                        {isExpired
                          ? isBatch
                            ? "หมดเวลาแสดงตัว — ตรวจสอบรายชื่อผู้ไม่อยู่ในงาน แล้วกดยืนยันหรือสุ่มใหม่"
                            : "หมดเวลาแสดงตัว — หากไม่มีใครมา กดปุ่ม ไม่อยู่ในงาน เพื่อสุ่มใหม่"
                          : isPaused
                            ? "หยุดนับเวลาชั่วคราว"
                            : "กำลังนับถอยหลังรอผู้โชคดีแสดงตัว"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`tabular-nums font-mono text-2xl font-semibold tracking-tight ${
                        isExpired
                          ? "text-rose-200"
                          : isUrgent
                            ? "text-amber-300"
                            : "text-white"
                      }`}
                    >
                      {formatCountdown(remainingSec)}
                    </span>

                    <div className="flex items-center divide-x divide-[#af9c71]/35 border border-[#af9c71]/40 bg-[#1a1d2e]/70 text-[11px]">
                      <button
                        type="button"
                        disabled={isExpired}
                        onClick={() => setIsPaused((p) => !p)}
                        className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-medium text-[#e8ebf5] transition-colors hover:bg-[#af9c71]/20 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isPaused ? (
                          <>
                            <Play className="h-3 w-3" />
                            <span>เดินต่อ</span>
                          </>
                        ) : (
                          <>
                            <Pause className="h-3 w-3" />
                            <span>หยุด</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleExtend10s}
                        className="tabular-nums inline-flex cursor-pointer items-center gap-0.5 px-2.5 py-1 font-medium text-[#dfd2b2] transition-colors hover:bg-[#af9c71]/20"
                      >
                        <Plus className="h-3 w-3" />
                        <span>10 วิ</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetTimer}
                        title="เริ่มนับเวลาใหม่"
                        className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-medium text-[#c8cde0] transition-colors hover:bg-[#af9c71]/20 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span className="hidden sm:inline">เริ่มใหม่</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-[#171a29]">
                  <div
                    className={`h-full transition-[width] duration-700 ease-linear ${
                      isExpired
                        ? "bg-rose-500"
                        : isUrgent
                          ? "bg-amber-400"
                          : "bg-[#af9c71]"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </motion.div>
            )}

            {/* Bottom Host Action Bar */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.36 }}
              className="relative z-10 flex flex-wrap items-center justify-center gap-4 pt-1"
            >
              <button
                type="button"
                onClick={onRedrawAll}
                className={`flex cursor-pointer items-center gap-2.5 border px-6 py-3 font-thai text-base transition-colors ${
                  isExpired
                    ? "border-rose-300 bg-rose-700/85 font-semibold text-white hover:bg-rose-600"
                    : "border-rose-300/60 bg-rose-950/35 font-medium text-white hover:border-rose-300 hover:bg-rose-900/55"
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {isBatch
                    ? "สุ่มใหม่ทั้งหมด (ไม่อยู่ในงานทั้งหมด)"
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
                    ? presentCount === 0
                      ? `บันทึกไม่อยู่ในงานทั้งหมด (${candidates.length} คน)`
                      : absentIds.size > 0
                        ? `ยืนยัน ${presentCount} คน · ตัดออก ${absentIds.size} คน`
                        : `ยืนยันผู้โชคดีทั้งหมด (${candidates.length} คน)`
                    : "ยืนยันผู้โชคดี"}
                </span>
                {!isBatch && !isExpired && (
                  <kbd className="bg-black/15 px-1.5 py-0.5 text-xs">Space</kbd>
                )}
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
  claimCountdownSec,
  onConfirmAll,
  onRedrawAll,
  onTimeExpiredChange,
}: RevealOverlayProps) {
  const modalKey = candidates.map((c) => c.participant.id).join("|");

  return (
    <AnimatePresence>
      {candidates.length > 0 && (
        <RevealModalContent
          key={modalKey}
          candidates={candidates}
          claimCountdownSec={claimCountdownSec}
          onConfirmAll={onConfirmAll}
          onRedrawAll={onRedrawAll}
          onTimeExpiredChange={onTimeExpiredChange}
        />
      )}
    </AnimatePresence>
  );
}
