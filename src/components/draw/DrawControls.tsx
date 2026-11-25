import {
  Clock,
  Expand,
  Minimize,
  Play,
  Tv,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useLottery } from "@/context/LotteryContext";
import type { DrawPhase, Prize } from "@/types/lottery";

interface DrawControlsProps {
  phase: DrawPhase;
  activePrize: Prize | null;
  remainingForPrize: number;
  eligibleCount: number;
  totalParticipants: number;
  effectiveBatchCount: number;
  isFullscreen: boolean;
  onStartDraw: () => void;
  onToggleFullscreen: () => void;
}

const PHASE_LABELS: Record<DrawPhase, string> = {
  idle: "พร้อมจับรางวัล",
  cascading: "กำลังปล่อยลูกไหมพรมลงตู้...",
  agitating: "กำลังเป่าลมสุ่มผู้โชคดี...",
  spotlight: "กำลังโฟกัสลูกผู้โชคดี...",
  ascending: "กำลังดูดลูกบอลขึ้นท่อ...",
  revealing: "กำลังเปิดผลรางวัล",
};

const TIER_LABELS: Record<Prize["tier"], string> = {
  small: "มาตรฐาน",
  medium: "ระดับกลาง",
  grand: "Grand Prize",
};

export function DrawControls({
  phase,
  activePrize,
  remainingForPrize,
  eligibleCount,
  totalParticipants,
  effectiveBatchCount,
  isFullscreen,
  onStartDraw,
  onToggleFullscreen,
}: DrawControlsProps) {
  const {
    state,
    setActivePrizeId,
    getRemainingCountForPrize,
    updateSettings,
    bigScreenMode,
    setBigScreenMode,
  } = useLottery();

  const isBusy = phase !== "idle";
  const canDraw =
    !isBusy &&
    Boolean(activePrize) &&
    remainingForPrize > 0 &&
    eligibleCount > 0;

  return (
    <div className="grid grid-cols-1 gap-px border border-[var(--wl-border)] bg-[var(--wl-border)] [box-shadow:var(--wl-shadow-card)] lg:grid-cols-2 xl:flex xl:flex-row xl:items-stretch xl:gap-0 xl:divide-x xl:divide-[var(--wl-border)] xl:bg-[var(--wl-surface)]">
      {/* Segment 1: Active Prize Selector */}
      <div className="flex flex-1 items-center gap-3 bg-[var(--wl-surface)] px-5 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <select
              value={activePrize?.id ?? ""}
              disabled={isBusy}
              onChange={(e) => setActivePrizeId(e.target.value)}
              aria-label="เลือกรางวัลที่ต้องการจับ"
              className="font-thai w-full cursor-pointer border-b border-[var(--wl-border-strong)] bg-transparent pb-1 text-lg font-semibold text-[var(--wl-text)] outline-none transition-colors focus:border-[var(--wl-accent)] disabled:opacity-60 [&>option]:bg-[var(--wl-surface)] [&>option]:text-[var(--wl-text)]"
            >
              {state.prizes.map((p) => {
                const rem = getRemainingCountForPrize(p.id);
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} (เหลือ {rem}/{p.count})
                  </option>
                );
              })}
            </select>
            {activePrize && (
              <span
                className={`shrink-0 border px-2 py-0.5 text-[11px] font-medium tracking-wide ${
                  activePrize.tier === "grand"
                    ? "border-[var(--wl-accent)] bg-[var(--wl-accent)]/20 text-[var(--wl-accent-text)]"
                    : "border-[var(--wl-border)] text-[var(--wl-text-muted)]"
                }`}
              >
                {TIER_LABELS[activePrize.tier]}
              </span>
            )}
          </div>
          {!isBusy && remainingForPrize === 0 && activePrize && (
            <p className="mt-1 text-xs text-amber-300 [html[data-theme='light']_&]:text-amber-800">
              รางวัลนี้แจกครบแล้ว — เลือกรางวัลถัดไปจากรายการด้านบน
            </p>
          )}
        </div>
      </div>

      {/* Segment 2: Clean Inline Tabular Counters */}
      <div className="flex items-center divide-x divide-[var(--wl-border)] bg-[var(--wl-surface)]">
        <div className="flex-1 px-5 py-3 xl:flex-none">
          <div className="text-[11px] text-[var(--wl-text-muted)]">รางวัลคงเหลือ</div>
          <div className="tabular-nums font-thai text-xl font-semibold text-[var(--wl-text)]">
            เหลืออีก {remainingForPrize}
            <span className="ml-1 text-xs font-normal text-[var(--wl-text-muted)]">
              รางวัล
            </span>
          </div>
        </div>
        <div className="flex-1 px-5 py-3 xl:flex-none">
          <div className="text-[11px] text-[var(--wl-text-muted)]">ลูกบอลในตู้</div>
          <div className="tabular-nums font-thai text-xl font-semibold text-[var(--wl-text)]">
            {eligibleCount}
            <span className="ml-1 text-xs font-normal text-[var(--wl-text-muted)]">
              / {totalParticipants} ลูก
            </span>
          </div>
        </div>
      </div>

      {/* Segment 3: Batch Draw & Claim Countdown Quick Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--wl-surface)] px-4 py-3 xl:flex-nowrap xl:justify-center">
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[var(--wl-text-muted)]">จับครั้งละ</span>
          <div className="flex divide-x divide-[var(--wl-border)] border border-[var(--wl-border)] bg-[var(--wl-bg)]/45">
            {[1, 3, 5, 10].map((qty) => {
              const active = state.settings.batchSize === qty;
              return (
                <button
                  key={qty}
                  type="button"
                  disabled={isBusy}
                  onClick={() => updateSettings({ batchSize: qty })}
                  className={`tabular-nums cursor-pointer px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                    active
                      ? "bg-[var(--wl-accent)] text-[#1f2235] [html[data-theme='light']_&]:bg-[#363a55] [html[data-theme='light']_&]:text-white"
                      : "text-[var(--wl-text-muted)] hover:bg-[var(--wl-accent)]/12 hover:text-[var(--wl-text)]"
                  }`}
                >
                  {qty}
                </button>
              );
            })}
          </div>
        </div>

        <span
          aria-hidden="true"
          className="hidden h-5 w-px bg-[var(--wl-border)] sm:inline-block"
        />

        <div
          className="flex items-center gap-1.5"
          title="ตั้งเวลานับถอยหลังรอผู้โชคดีแสดงตัวหลังสุ่มเสร็จ"
        >
          <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--wl-accent-text)]" />
          <select
            value={state.settings.claimCountdownSec}
            disabled={isBusy}
            onChange={(e) =>
              updateSettings({ claimCountdownSec: Number(e.target.value) })
            }
            aria-label="เวลานับถอยหลังรอผู้โชคดีแสดงตัว"
            className="tabular-nums cursor-pointer border border-[var(--wl-border)] bg-[var(--wl-bg)]/45 px-2 py-1.5 text-xs font-medium text-[var(--wl-text)] outline-none transition-colors focus:border-[var(--wl-accent)] disabled:opacity-50 [&>option]:bg-[var(--wl-surface)] [&>option]:text-[var(--wl-text)]"
          >
            <option value={0}>ไม่จับเวลา</option>
            {[10, 15, 20, 30, 45, 60].map((sec) => (
              <option key={sec} value={sec}>
                รอ {sec} วิ
              </option>
            ))}
            {![0, 10, 15, 20, 30, 45, 60].includes(
              state.settings.claimCountdownSec,
            ) && (
              <option value={state.settings.claimCountdownSec}>
                รอ {state.settings.claimCountdownSec} วิ
              </option>
            )}
          </select>
        </div>
      </div>

      {/* Segment 4: Primary Stage Trigger */}
      <div className="flex items-center justify-between gap-3 bg-[var(--wl-surface)] px-4 py-3">
        <button
          type="button"
          onClick={onStartDraw}
          disabled={!canDraw}
          className={`flex flex-1 cursor-pointer items-center justify-center gap-3 px-8 py-3 font-thai text-base font-semibold tracking-wide xl:min-w-[228px] xl:flex-none ${
            canDraw
              ? "btn-atelier-primary"
              : "cursor-not-allowed border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 text-[var(--wl-text-muted)] opacity-75"
          }`}
        >
          {isBusy ? (
            <span>{PHASE_LABELS[phase]}</span>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              <span>
                {effectiveBatchCount > 1
                  ? `เริ่มจับ (${effectiveBatchCount} ลูกรวด)`
                  : "เริ่มจับรางวัล"}
              </span>
              <kbd className="hidden bg-black/15 px-1.5 py-0.5 text-[11px] font-medium sm:inline">
                Space
              </kbd>
            </>
          )}
        </button>

        {/* Stage Screen Controls */}
        <div className="flex items-center divide-x divide-[var(--wl-border)] border border-[var(--wl-border)] bg-[var(--wl-bg)]/45">
          <button
            type="button"
            onClick={() => setBigScreenMode(!bigScreenMode)}
            title={bigScreenMode ? "แสดงเมนูทั้งหมด" : "โหมดจอใหญ่ (ซ่อนเมนูทั้งหมด)"}
            className={`flex h-10 cursor-pointer items-center gap-1.5 px-3 text-xs font-medium transition-colors ${
              bigScreenMode
                ? "bg-[var(--wl-accent)] text-[#1f2235] [html[data-theme='light']_&]:bg-[#363a55] [html[data-theme='light']_&]:text-white"
                : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            }`}
          >
            <Tv className="h-4 w-4" />
            <span className="hidden xl:inline">
              {bigScreenMode ? "แสดงเมนู" : "จอใหญ่"}
            </span>
          </button>

          {bigScreenMode && (
            <>
              <button
                type="button"
                onClick={() => updateSettings({ muted: !state.settings.muted })}
                title="เปิด/ปิดเสียง (M)"
                className="flex h-10 w-10 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                {state.settings.muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onToggleFullscreen}
                title="เต็มหน้าจอ (F)"
                className="flex h-10 w-10 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Expand className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
