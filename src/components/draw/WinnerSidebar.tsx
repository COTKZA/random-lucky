import { ArrowRight, Crown, Sparkles, Trophy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useLottery } from "@/context/LotteryContext";
import { formatThaiDateTime } from "@/lib/exportCsv";

export function WinnerSidebar() {
  const { state, activePrize } = useLottery();
  const [filterMode, setFilterMode] = useState<"all" | "current">("all");

  const visibleWinners =
    filterMode === "current" && activePrize
      ? state.winners.filter((w) => w.prizeId === activePrize.id)
      : state.winners;

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/88 shadow-[0_14px_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
      {/* Header */}
      <div className="border-b border-[var(--wl-border)] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[var(--wl-accent)]" />
            <h2 className="font-thai text-base font-semibold text-[var(--wl-text)]">
              ผู้ได้รับรางวัลแล้ว
            </h2>
          </div>
          <span className="rounded-full bg-[var(--wl-accent)]/20 px-2.5 py-0.5 text-xs font-bold text-[var(--wl-accent-light)]">
            {state.winners.length} คน
          </span>
        </div>

        {/* Filter toggle */}
        <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-[var(--wl-bg)]/70 p-1 text-xs">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`rounded-md py-1 font-medium transition ${
              filterMode === "all"
                ? "bg-[var(--wl-accent)] text-[#1f2235] [html[data-theme='light']_&]:bg-[#363a55] [html[data-theme='light']_&]:text-white"
                : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            }`}
          >
            ทั้งหมด ({state.winners.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("current")}
            className={`truncate rounded-md px-1.5 py-1 font-medium transition ${
              filterMode === "current"
                ? "bg-[var(--wl-accent)] text-[#1f2235] [html[data-theme='light']_&]:bg-[#363a55] [html[data-theme='light']_&]:text-white"
                : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            }`}
          >
            รางวัลนี้
          </button>
        </div>
      </div>

      {/* Scrollable winner list */}
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {visibleWinners.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-xs text-[var(--wl-text-muted)]">
            <Sparkles className="h-7 w-7 text-[var(--wl-accent)]/40" />
            <p>ยังไม่มีผู้โชคดีในรายการนี้</p>
            <p className="opacity-70">กดปุ่ม START หรือ Space เพื่อเริ่มจับรางวัล</p>
          </div>
        ) : (
          visibleWinners.map((winner, index) => (
            <div
              key={winner.recordId}
              className={`group relative rounded-xl border p-3 transition ${winner.prizeTier === "grand" || winner.isGoldBall
                  ? "border-[#dfd2b2]/65 bg-gradient-to-br from-[#af9c71]/24 to-transparent"
                  : "border-[var(--wl-border)] bg-[var(--wl-bg)]/55"
                }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--wl-accent)]/20 px-1.5 text-[11px] font-bold text-[var(--wl-accent-light)]">
                    {winner.ballLabel}
                  </span>
                  <span className="truncate text-[11px] font-semibold text-[var(--wl-accent)]">
                    {winner.prizeName}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {winner.prizeTier === "grand" && (
                    <Crown className="h-3.5 w-3.5 text-[#FFE182]" />
                  )}
                  {winner.isGoldBall && (
                    <span
                      title="ลูกบอลสีทอง"
                      className="inline-block h-2.5 w-2.5 rounded-full bg-[#F5D376] shadow-[0_0_8px_#F5D376]"
                    />
                  )}
                  <span className="text-[10px] text-[var(--wl-text-muted)]">
                    #{visibleWinners.length - index}
                  </span>
                </div>
              </div>

              <div className="font-thai mt-1.5 text-base font-bold leading-snug text-[var(--wl-text)]">
                {winner.participantName}
              </div>

              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--wl-text-muted)]">
                <span className="truncate">{winner.department || "—"}</span>
                <span className="shrink-0 opacity-75">
                  {formatThaiDateTime(winner.drawnAt).slice(-8)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer link to full results */}
      <div className="border-t border-[var(--wl-border)] p-3">
        <Link
          to="/results"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--wl-border-strong)] bg-[var(--wl-bg)]/70 py-2 text-xs font-semibold text-[var(--wl-accent-light)] transition hover:bg-[var(--wl-accent)] hover:text-[#1E1B18]"
        >
          <span>ดูสรุปผลทั้งหมด & Export CSV</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </aside>
  );
}
