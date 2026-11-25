import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useLottery } from "@/context/LotteryContext";
import { formatThaiDateTime } from "@/lib/exportCsv";

function formatDepartment(department: string): string {
  const clean = department.trim();
  if (!clean) return "—";
  return clean.startsWith("แผนก") ? clean : `แผนก ${clean}`;
}

export function WinnerSidebar() {
  const { state, activePrize } = useLottery();
  const [filterMode, setFilterMode] = useState<"all" | "current">("all");

  const visibleWinners =
    filterMode === "current" && activePrize
      ? state.winners.filter((w) => w.prizeId === activePrize.id)
      : state.winners;

  return (
    <aside className="flex h-full flex-col border border-[var(--wl-border)] bg-[var(--wl-surface)] [box-shadow:var(--wl-shadow-card)]">
      {/* Ledger Header */}
      <div className="border-b border-[var(--wl-border)] px-5 pt-4">
        <div className="flex items-baseline justify-between gap-2 pb-3">
          <h2 className="font-thai text-base font-semibold text-[var(--wl-text)]">
            รายชื่อผู้ได้รับรางวัล
          </h2>
          <span className="tabular-nums text-xs font-medium text-[var(--wl-accent-text)]">
            {state.winners.length} รายการ
          </span>
        </div>

        {/* Minimalist Underline Filter Tabs */}
        <div
          role="tablist"
          aria-label="ตัวกรองรายชื่อผู้ได้รับรางวัล"
          className="flex gap-5 text-xs font-medium"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === "all"}
            onClick={() => setFilterMode("all")}
            className={`cursor-pointer border-b-2 pb-2.5 transition-colors ${
              filterMode === "all"
                ? "border-[var(--wl-accent)] text-[var(--wl-text)] [html[data-theme='light']_&]:border-[#363a55]"
                : "border-transparent text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            }`}
          >
            ทั้งหมด ({state.winners.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === "current"}
            onClick={() => setFilterMode("current")}
            className={`cursor-pointer border-b-2 pb-2.5 transition-colors ${
              filterMode === "current"
                ? "border-[var(--wl-accent)] text-[var(--wl-text)] [html[data-theme='light']_&]:border-[#363a55]"
                : "border-transparent text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            }`}
          >
            รางวัลปัจจุบัน
          </button>
        </div>
      </div>

      {/* Hairline-Separated Winner Ledger Rows */}
      <div className="flex-1 divide-y divide-[var(--wl-border)] overflow-y-auto">
        {visibleWinners.length === 0 ? (
          <div className="flex h-52 flex-col items-center justify-center gap-1.5 px-6 text-center text-xs text-[var(--wl-text-muted)]">
            <p className="font-medium text-[var(--wl-text)]">
              ยังไม่มีผู้โชคดีในรายการนี้
            </p>
            <p>กดปุ่ม เริ่มจับรางวัล หรือ Space เพื่อเริ่มจับรางวัล</p>
          </div>
        ) : (
          visibleWinners.map((winner, index) => {
            const isSpecial = winner.prizeTier === "grand" || winner.isGoldBall;
            return (
              <div
                key={winner.recordId}
                className={`px-5 py-3.5 transition-colors hover:bg-[var(--wl-accent)]/[0.06] ${
                  isSpecial ? "bg-[var(--wl-accent)]/[0.09]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="tabular-nums font-mono font-semibold text-[var(--wl-accent-text)]">
                      {winner.participantId !== winner.ballLabel
                        ? `#${winner.ballLabel} · ${winner.participantId}`
                        : `#${winner.ballLabel}`}
                    </span>
                    <span className="truncate text-[var(--wl-text-muted)]">
                      {winner.prizeName}
                    </span>
                    {winner.isGoldBall && (
                      <span className="shrink-0 border border-[var(--wl-accent)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--wl-accent-text)]">
                        ทอง
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums shrink-0 text-[var(--wl-text-muted)]">
                    #{visibleWinners.length - index}
                  </span>
                </div>

                <div className="font-thai mt-1 text-base font-semibold leading-snug text-[var(--wl-text)]">
                  {winner.participantName}
                </div>

                <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-[var(--wl-text-muted)]">
                  <span className="truncate">
                    {formatDepartment(winner.department)}
                  </span>
                  <span className="tabular-nums shrink-0 text-[11px]">
                    {formatThaiDateTime(winner.drawnAt).slice(-8)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Anchored Footer Action */}
      <div className="border-t border-[var(--wl-border)] px-5 py-3">
        <Link
          to="/results"
          className="group flex items-center justify-between text-xs font-medium text-[var(--wl-text)] transition-colors hover:text-[var(--wl-accent-text)]"
        >
          <span>สรุปผลทั้งหมด & Export CSV</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </aside>
  );
}
