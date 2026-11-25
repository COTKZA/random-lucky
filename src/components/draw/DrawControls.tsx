import {
  Crown,
  Expand,
  Layers,
  Minimize,
  Play,
  Sparkles,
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
  cascading: "กำลังปล่อยลูกไหมพรม 500 ลูกลงตู้...",
  agitating: "แรงลมกำลังปั่นลูกบอลไหมพรม...",
  spotlight: "ลมสงบลง... สปอตไลต์กำลังค้นหาผู้โชคดี",
  ascending: "กำลังดูดลูกผู้โชคดีขึ้นท่อทอง!",
  revealing: "กำลังเฉลยผู้โชคดี",
};

const TIER_BADGES: Record<Prize["tier"], { label: string; className: string }> = {
  small: {
    label: "รางวัลระดับมาตรฐาน",
    className:
      "border-[#8A9A7B]/50 bg-[#8A9A7B]/20 text-[#D9E5CE] [html[data-theme='light']_&]:text-[#3A4D2F]",
  },
  medium: {
    label: "รางวัลระดับกลาง",
    className:
      "border-[#B5654A]/60 bg-[#B5654A]/20 text-[#F3C5B6] [html[data-theme='light']_&]:text-[#7A3520]",
  },
  grand: {
    label: "GRAND PRIZE",
    className:
      "border-[#dfd2b2]/80 bg-gradient-to-r from-[#af9c71]/35 to-[#dfd2b2]/25 text-white shadow-[0_0_16px_rgba(175,156,113,0.4)] [html[data-theme='light']_&]:text-[#363a55]",
  },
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

  const tierInfo = activePrize ? TIER_BADGES[activePrize.tier] : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-5 py-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
      {/* Left: Active Prize Info & Counters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-[230px]">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-widest text-[var(--wl-text-muted)]">
              รางวัลปัจจุบัน
            </span>
            {tierInfo && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tierInfo.className}`}
              >
                {activePrize?.tier === "grand" && (
                  <Crown className="h-3 w-3 text-[#FFE48E]" />
                )}
                {tierInfo.label}
              </span>
            )}
          </div>

          <select
            value={activePrize?.id ?? ""}
            disabled={isBusy}
            onChange={(e) => setActivePrizeId(e.target.value)}
            aria-label="เลือกรางวัลที่ต้องการจับ"
            className="font-thai w-full cursor-pointer rounded-xl border border-[var(--wl-border-strong)] bg-[var(--wl-bg)]/85 px-3 py-1.5 text-lg font-semibold text-[var(--wl-accent-light)] outline-none transition focus:border-[var(--wl-accent)] disabled:opacity-60"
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
        </div>

        {/* Live Counter Pills */}
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/70 px-3.5 py-2 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--wl-text-muted)]">
              เหลือรางวัล
            </div>
            <div className="font-thai text-xl font-bold text-[var(--wl-accent-light)]">
              เหลืออีก {remainingForPrize}{" "}
              <span className="text-xs font-normal text-[var(--wl-text-muted)]">
                รางวัล
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/70 px-3.5 py-2 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[var(--wl-text-muted)]">
              ลูกบอลในตู้
            </div>
            <div className="font-thai text-xl font-bold text-[var(--wl-text)]">
              เหลือ {eligibleCount}{" "}
              <span className="text-xs font-normal text-[var(--wl-text-muted)]">
                / {totalParticipants} ลูก
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Primary START Action */}
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={onStartDraw}
          disabled={!canDraw}
          className={`group relative flex items-center justify-center gap-3 overflow-hidden rounded-full px-10 py-3.5 font-thai text-xl font-bold tracking-wide transition-all ${
            canDraw
              ? "gold-metallic cursor-pointer text-[#1f2235] shadow-[0_0_32px_rgba(175,156,113,0.55)] hover:scale-[1.03] hover:shadow-[0_0_46px_rgba(212,197,158,0.75)] active:scale-[0.98]"
              : "cursor-not-allowed border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 text-[var(--wl-text-muted)] opacity-70"
          }`}
        >
          {isBusy ? (
            <>
              <Sparkles className="h-5 w-5 animate-spin" />
              <span>{PHASE_LABELS[phase]}</span>
            </>
          ) : (
            <>
              <Play className="h-5 w-5 fill-current" />
              <span>
                START{" "}
                {effectiveBatchCount > 1
                  ? `(จับ ${effectiveBatchCount} ลูกรวด)`
                  : "จับรางวัล"}
              </span>
              <kbd className="hidden rounded bg-black/20 px-2 py-0.5 text-xs font-semibold tracking-normal text-[#1E1B18]/80 sm:inline">
                Space
              </kbd>
            </>
          )}
        </button>

        {!isBusy && remainingForPrize === 0 && activePrize && (
          <span className="text-xs text-amber-300">
            รางวัลนี้แจกครบแล้ว กรุณาเลือกรางวัลถัดไป
          </span>
        )}
      </div>

      {/* Right: Multi-draw mode + Big Screen + Fullscreen + Mute */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Batch draw selector */}
        <div className="flex items-center gap-1 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/70 p-1">
          <span
            className="flex items-center gap-1 px-2 text-xs text-[var(--wl-text-muted)]"
            title="โหมดจับหลายลูกรวดเดียว"
          >
            <Layers className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
            <span className="hidden xl:inline">จับรวด:</span>
          </span>
          {[1, 3, 5, 10].map((qty) => (
            <button
              key={qty}
              type="button"
              disabled={isBusy}
              onClick={() => updateSettings({ batchSize: qty })}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                state.settings.batchSize === qty
                  ? "bg-[var(--wl-accent)] text-[#1f2235] [html[data-theme='light']_&]:bg-[#363a55] [html[data-theme='light']_&]:text-white"
                  : "text-[var(--wl-text-muted)] hover:bg-[#af9c71]/15 hover:text-[var(--wl-text)]"
              }`}
            >
              {qty === 1 ? "1 ลูก" : `${qty} ลูก`}
            </button>
          ))}
        </div>

        {/* Big Screen (Hide all chrome & sidebar) */}
        <button
          type="button"
          onClick={() => setBigScreenMode(!bigScreenMode)}
          title={bigScreenMode ? "ออกจากโหมดจอใหญ่" : "โหมดจอใหญ่ (ซ่อนเมนูทั้งหมด)"}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            bigScreenMode
              ? "border-[var(--wl-accent)] bg-[var(--wl-accent)] text-[#1f2235] [html[data-theme='light']_&]:bg-[#363a55] [html[data-theme='light']_&]:text-white"
              : "border-[var(--wl-border)] bg-[var(--wl-bg)]/70 text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
          }`}
        >
          <Tv className="h-4 w-4" />
          <span>{bigScreenMode ? "แสดงเมนู" : "จอใหญ่"}</span>
        </button>

        {/* Mute & Fullscreen visible even when header is hidden in Big Screen mode */}
        {bigScreenMode && (
          <>
            <button
              type="button"
              onClick={() => updateSettings({ muted: !state.settings.muted })}
              title="เปิด/ปิดเสียง (M)"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/75 text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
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
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/75 text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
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
  );
}
