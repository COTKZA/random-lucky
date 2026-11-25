import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLottery } from "@/context/LotteryContext";
import type { PrizeTier } from "@/types/lottery";

const TIER_LABELS: Record<PrizeTier, string> = {
  small: "เล็ก (Small)",
  medium: "กลาง (Medium)",
  grand: "ใหญ่พิเศษ (Grand)",
};

export function PrizeManager() {
  const {
    state,
    getWonCountForPrize,
    addPrize,
    updatePrize,
    deletePrize,
    movePrize,
  } = useLottery();

  const [name, setName] = useState("");
  const [count, setCount] = useState(5);
  const [tier, setTier] = useState<PrizeTier>("small");

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addPrize({ name: name.trim(), count, tier });
    setName("");
    setCount(3);
    setTier("small");
  };

  return (
    <div className="space-y-5">
      {/* Add New Prize Bar */}
      <form
        onSubmit={handleAdd}
        className="border border-[var(--wl-border)] bg-[var(--wl-surface)] p-5"
      >
        <div className="mb-3 text-sm font-semibold text-[var(--wl-text)]">
          เพิ่มรายการรางวัล (จัดลำดับจากเล็กไปใหญ่)
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ชื่อรางวัล เช่น ทองคำ 1 สลึง, iPad Air..."
            required
            className="sm:col-span-5 border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-3.5 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          />
          <input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
            aria-label="จำนวนรางวัล"
            className="tabular-nums sm:col-span-2 border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          />
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as PrizeTier)}
            aria-label="ระดับเอฟเฟกต์รางวัล"
            className="sm:col-span-3 border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)] [&>option]:bg-[var(--wl-surface)]"
          >
            <option value="small">เล็ก (Small)</option>
            <option value="medium">กลาง (Medium)</option>
            <option value="grand">ใหญ่พิเศษ (Grand — เอฟเฟกต์พิเศษ)</option>
          </select>
          <button
            type="submit"
            className="btn-atelier-primary sm:col-span-2 flex cursor-pointer items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มรางวัล</span>
          </button>
        </div>
      </form>

      {/* Prize Sequence Ledger */}
      <div className="divide-y divide-[var(--wl-border)] border border-[var(--wl-border)] bg-[var(--wl-surface)]">
        {state.prizes.map((prize, idx) => {
          const won = getWonCountForPrize(prize.id);
          const remaining = Math.max(0, prize.count - won);

          return (
            <div
              key={prize.id}
              className={`flex flex-wrap items-center justify-between gap-4 px-5 py-4 ${
                prize.tier === "grand" ? "bg-[var(--wl-accent)]/[0.08]" : ""
              }`}
            >
              <div className="flex flex-1 flex-wrap items-center gap-3.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePrize(prize.id, "up")}
                    title="เลื่อนขึ้น"
                    className="cursor-pointer border border-[var(--wl-border)] p-1.5 text-[var(--wl-text-muted)] hover:border-[var(--wl-accent)] hover:text-[var(--wl-text)] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === state.prizes.length - 1}
                    onClick={() => movePrize(prize.id, "down")}
                    title="เลื่อนลง"
                    className="cursor-pointer border border-[var(--wl-border)] p-1.5 text-[var(--wl-text-muted)] hover:border-[var(--wl-accent)] hover:text-[var(--wl-text)] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="tabular-nums w-6 font-mono text-xs text-[var(--wl-text-muted)]">
                  {String(idx + 1).padStart(2, "0")}
                </span>

                <input
                  type="text"
                  value={prize.name}
                  onChange={(e) =>
                    updatePrize(prize.id, { name: e.target.value })
                  }
                  aria-label="ชื่อรางวัล"
                  className="font-thai min-w-[200px] flex-1 border-b border-[var(--wl-border)] bg-transparent py-1 text-base font-semibold text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
                />

                <div className="flex items-center gap-2">
                  <label className="text-xs text-[var(--wl-text-muted)]">
                    จำนวน
                  </label>
                  <input
                    type="number"
                    min={Math.max(1, won)}
                    max={500}
                    value={prize.count}
                    onChange={(e) =>
                      updatePrize(prize.id, {
                        count: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="tabular-nums w-20 border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-2.5 py-1.5 text-center text-sm font-medium text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
                  />
                </div>

                <select
                  value={prize.tier}
                  onChange={(e) =>
                    updatePrize(prize.id, { tier: e.target.value as PrizeTier })
                  }
                  className="border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)] [&>option]:bg-[var(--wl-surface)]"
                >
                  {(Object.keys(TIER_LABELS) as PrizeTier[]).map((t) => (
                    <option key={t} value={t}>
                      {TIER_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-4">
                <div className="tabular-nums text-right text-xs">
                  <div className="font-semibold text-[var(--wl-text)]">
                    เหลือ {remaining} รางวัล
                  </div>
                  <div className="text-[11px] text-[var(--wl-text-muted)]">
                    แจกแล้ว {won} / {prize.count}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={state.prizes.length <= 1}
                  onClick={() => deletePrize(prize.id)}
                  title="ลบรางวัล"
                  className="cursor-pointer border border-[var(--wl-border)] p-2 text-[var(--wl-text-muted)] transition-colors hover:border-rose-400/70 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
