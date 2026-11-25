import {
  CloseIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
  TimerIcon,
  TrophyIcon,
} from "@/components/icons/Icons";
import { COMPANY_NAME, EVENT_TITLE } from "@/constants/brand";
import { useStageTimer } from "@/hooks/useStageTimer";
import type { DrawRecord } from "@/types/luckyDraw";

interface WinnerModalProps {
  record: DrawRecord | null;
  remainingCount: number;
  prizeRemaining: number | null;
  prizeTotal: number | null;
  claimTimerEnabled: boolean;
  claimTimerSeconds: number;
  claimTimerAutoStart: boolean;
  claimTimerAutoRedraw: boolean;
  onClose: () => void;
  onSpinAgain: () => void;
  onForfeitWinner: (recordId: string, winnerIndex: number) => void;
  onPlayTimerTick: (urgent: boolean) => void;
  onClaimTimerTimeout: (recordId: string) => void;
}

interface WinnerClaimTimerProps {
  initialSeconds: number;
  autoStart: boolean;
  autoRedraw: boolean;
  onPlayTimerTick: (urgent: boolean) => void;
  onTimeout: () => void;
}

function WinnerClaimTimer({
  initialSeconds,
  autoStart,
  autoRedraw,
  onPlayTimerTick,
  onTimeout,
}: WinnerClaimTimerProps) {
  const timer = useStageTimer({
    initialMode: "countdown",
    initialSeconds,
    autoStart,
    urgentThresholdSeconds: 5,
    onUrgentTick: () => onPlayTimerTick(true),
    onComplete: onTimeout,
  });

  const remainingWholeSeconds = Math.ceil(timer.remainingMs / 1000);
  const isUrgent =
    !timer.isExpired && timer.isRunning && remainingWholeSeconds <= 5;
  const isWarning =
    !timer.isExpired &&
    remainingWholeSeconds <= 10 &&
    remainingWholeSeconds > 5;

  const textColorClass = timer.isExpired
    ? "text-rose-300 animate-timer-urgent"
    : isUrgent
      ? "text-rose-300 animate-timer-urgent"
      : isWarning
        ? "text-amber-300"
        : "text-[#EFE6CE]";

  const barColorClass = timer.isExpired
    ? "bg-rose-400"
    : isUrgent
      ? "bg-rose-400"
      : isWarning
        ? "bg-amber-400"
        : "bg-gradient-to-r from-[#B39F71] to-[#EFE6CE]";

  return (
    <div className="mx-6 mb-3 rounded-2xl border border-[#B39F71]/35 bg-[#191C2C]/75 px-4 py-2.5 sm:mx-10">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
              timer.isExpired || isUrgent
                ? "border-rose-400/45 bg-rose-500/15 text-rose-300"
                : "border-[#B39F71]/40 bg-[#B39F71]/15 text-[#D4C39A]"
            }`}
          >
            <TimerIcon className="h-4 w-4" />
          </span>

          <div>
            <p className="text-[11px] font-semibold text-[#D4C39A]">
              {timer.isExpired
                ? "หมดเวลารายงานตัว!"
                : autoRedraw
                  ? "จับเวลารายงานตัวผู้โชคดี (หมดเวลาสุ่มใหม่ทันที)"
                  : "จับเวลารายงานตัวผู้โชคดี"}
            </p>
            <p
              className={`font-mono text-2xl leading-none font-bold tracking-wider tabular-nums ${textColorClass}`}
            >
              {timer.displayText}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={timer.toggle}
            className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#9E8B5F] to-[#D4C39A] px-2.5 py-1.5 text-[11px] font-bold text-[#191C2C] transition hover:brightness-105"
          >
            {timer.isRunning ? (
              <>
                <PauseIcon className="h-3.5 w-3.5" />
                <span>พัก</span>
              </>
            ) : (
              <>
                <PlayIcon className="h-3.5 w-3.5" />
                <span>{timer.isExpired ? "เริ่มใหม่" : "เริ่ม"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={timer.reset}
            title="รีเซ็ตเวลา"
            aria-label="รีเซ็ตเวลารายงานตัว"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/15"
          >
            <RefreshIcon className="h-3 w-3" />
            <span>รีเซ็ต</span>
          </button>

          <button
            type="button"
            onClick={() => timer.addSeconds(10)}
            className="rounded-lg border border-[#B39F71]/40 bg-[#B39F71]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/30"
          >
            +10 วิ
          </button>
        </div>
      </div>

      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-150 ${barColorClass}`}
          style={{ width: `${Math.round(timer.progress * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function WinnerModal({
  record,
  remainingCount,
  prizeRemaining,
  prizeTotal,
  claimTimerEnabled,
  claimTimerSeconds,
  claimTimerAutoStart,
  claimTimerAutoRedraw,
  onClose,
  onSpinAgain,
  onForfeitWinner,
  onPlayTimerTick,
  onClaimTimerTimeout,
}: WinnerModalProps) {
  if (!record) {
    return null;
  }

  const prizeExhausted = prizeRemaining !== null && prizeRemaining <= 0;
  const isSingle = record.winners.length === 1;
  const gridColsClass =
    record.winners.length <= 3
      ? "grid-cols-1 sm:grid-cols-3"
      : record.winners.length <= 5
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-5";

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-[#191C2C]/82 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-modal-heading"
      onClick={onClose}
    >
      <div
        className="animate-winner-pop relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#B39F71]/55 bg-gradient-to-b from-[#363A55]/96 via-[#24283D]/98 to-[#191C2C]/98 shadow-[0_32px_95px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative top gold hairline */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7E6E49] via-[#EFE6CE] to-[#7E6E49]" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 z-10 rounded-xl border border-white/10 bg-white/5 p-2 text-[#E0E0E3]/80 transition hover:bg-white/15 hover:text-white"
          aria-label="ปิดหน้าต่างผู้โชคดี"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="px-6 pt-6 pb-4 text-center sm:px-10 sm:pt-8">
          <p className="font-display text-xs font-semibold tracking-[0.24em] text-[#D4C39A] uppercase">
            {COMPANY_NAME} • {EVENT_TITLE}
          </p>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#B39F71]/45 bg-[#B39F71]/15 px-4 py-1 text-xs font-semibold text-[#EFE6CE]">
            <TrophyIcon className="h-4 w-4 text-[#D4C39A]" />
            <span>รอบที่ {record.round}</span>
            <span className="text-[#B39F71]">•</span>
            <span>{record.winners.length} รางวัล</span>
          </div>
          <h2
            id="winner-modal-heading"
            className="mt-3 text-2xl font-bold text-white sm:text-3xl"
          >
            {record.prizeName}
          </h2>
        </div>

        {/* Winner Claim Countdown Strip */}
        {claimTimerEnabled ? (
          <WinnerClaimTimer
            key={`${record.id}:${record.winners.map((w) => w.raw).join(",")}:${claimTimerSeconds}:${claimTimerAutoStart}`}
            initialSeconds={claimTimerSeconds}
            autoStart={claimTimerAutoStart}
            autoRedraw={claimTimerAutoRedraw}
            onPlayTimerTick={onPlayTimerTick}
            onTimeout={() => onClaimTimerTimeout(record.id)}
          />
        ) : null}

        {/* Winners Display */}
        <div className="luxury-scroll flex-1 overflow-y-auto px-6 py-3 sm:px-10">
          {isSingle ? (
            <div className="mx-auto my-2 max-w-2xl rounded-3xl border border-[#D4C39A]/60 bg-gradient-to-br from-[#474C6D]/55 via-[#24283D]/90 to-[#191C2C]/95 p-8 text-center shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-10">
              {record.winners[0].code ? (
                <div className="inline-flex items-center rounded-full border border-[#D4C39A]/50 bg-[#B39F71]/20 px-5 py-1.5 text-lg font-bold tracking-wider text-[#EFE6CE] sm:text-2xl">
                  {record.winners[0].code}
                </div>
              ) : null}

              <p className="mt-5 text-3xl leading-tight font-bold text-white sm:text-5xl">
                {record.winners[0].name}
              </p>

              {record.winners[0].department ? (
                <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/8 px-4 py-1.5 text-base font-medium text-[#D4C39A] sm:text-xl">
                  <span>แผนก:</span>
                  <span className="font-semibold text-white">
                    {record.winners[0].department}
                  </span>
                </p>
              ) : null}

              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => onForfeitWinner(record.id, 0)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/12 px-5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                  <span>สละสิทธิ์</span>
                </button>
              </div>
            </div>
          ) : (
            <div className={`grid gap-3.5 py-2 ${gridColsClass}`}>
              {record.winners.map((winner, index) => (
                <div
                  key={`${record.id}-${index}-${winner.raw}`}
                  style={{ animationDelay: `${index * 45}ms` }}
                  className="animate-card-reveal flex flex-col justify-between rounded-2xl border border-[#B39F71]/45 bg-gradient-to-b from-[#474C6D]/40 to-[#191C2C]/90 p-4 text-center shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#D4C39A]/80">
                      <span className="font-semibold">#{index + 1}</span>
                      {winner.code ? (
                        <span className="rounded-md border border-[#B39F71]/40 bg-[#B39F71]/15 px-2 py-0.5 font-semibold tracking-wide text-[#EFE6CE]">
                          {winner.code}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-3 text-lg leading-snug font-bold text-white sm:text-xl">
                      {winner.name}
                    </p>
                  </div>

                  <div className="mt-3 space-y-2">
                    {winner.department ? (
                      <p className="truncate rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-[#D4C39A]">
                        {winner.department}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onForfeitWinner(record.id, index)}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/12 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25"
                    >
                      <CloseIcon className="h-3 w-3" />
                      <span>สละสิทธิ์</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-white/10 bg-[#191C2C]/70 px-6 py-4 sm:flex-row sm:px-10">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#E0E0E3]/70">
            <span>
              ผู้มีสิทธิ์คงเหลือ{" "}
              <strong className="text-[#D4C39A]">
                {remainingCount.toLocaleString("th-TH")}
              </strong>{" "}
              คน
            </span>
            {prizeTotal !== null && prizeRemaining !== null ? (
              <span>
                • รางวัลนี้เหลือ{" "}
                <strong
                  className={
                    prizeExhausted ? "text-rose-300" : "text-[#D4C39A]"
                  }
                >
                  {prizeRemaining}/{prizeTotal}
                </strong>{" "}
                รางวัล
              </span>
            ) : null}
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/20 bg-white/8 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              ยืนยันผลรางวัล
            </button>
            <button
              type="button"
              disabled={remainingCount === 0 || prizeExhausted}
              onClick={onSpinAgain}
              className="gold-shimmer-btn inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9E8B5F] via-[#D4C39A] to-[#B39F71] px-6 py-2.5 text-sm font-bold text-[#191C2C] shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <SparklesIcon className="h-4 w-4" />
              <span>
                {prizeExhausted ? "รางวัลนี้ครบแล้ว" : "สุ่มรอบถัดไปทันที"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
