import { ArrowDown, ArrowUp, Crown, Plus, Trash2, Trophy } from "lucide-react";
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
      {/* Add New Prize Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4"
      >
        <h3 className="font-thai mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--wl-accent-light)]">
          <Trophy className="h-4 w-4" />
          <span>เพิ่มรายการรางวัลใหม่ (เรียงลำดับจากเล็กไปใหญ่)</span>
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ชื่อรางวัล เช่น ทองคำ 1 สลึง, iPad Air..."
            required
            className="sm:col-span-5 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)] px-3.5 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          />
          <input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
            aria-label="จำนวนรางวัล"
            className="sm:col-span-2 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)] px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          />
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as PrizeTier)}
            aria-label="ระดับเอฟเฟกต์รางวัล"
            className="sm:col-span-3 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)] px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          >
            <option value="small">เล็ก (Small)</option>
            <option value="medium">กลาง (Medium)</option>
            <option value="grand">ใหญ่พิเศษ (Grand — เอฟเฟกต์พิเศษ)</option>
          </select>
          <button
            type="submit"
            className="gold-metallic sm:col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-[#1E1B18]"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มรางวัล</span>
          </button>
        </div>
      </form>

      {/* Prize List */}
      <div className="space-y-2.5">
        {state.prizes.map((prize, idx) => {
          const won = getWonCountForPrize(prize.id);
          const remaining = Math.max(0, prize.count - won);

          return (
            <div
              key={prize.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                prize.tier === "grand"
                  ? "border-[#dfd2b2]/65 bg-gradient-to-r from-[#af9c71]/20 to-[var(--wl-surface)]/90"
                  : "border-[var(--wl-border)] bg-[var(--wl-surface)]/85"
              }`}
            >
              <div className="flex flex-1 flex-wrap items-center gap-3">
                {/* Order controls */}
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePrize(prize.id, "up")}
                    title="เลื่อนขึ้น"
                    className="rounded border border-[var(--wl-border)] p-1 text-[var(--wl-text-muted)] hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === state.prizes.length - 1}
                    onClick={() => movePrize(prize.id, "down")}
                    title="เลื่อนลง"
                    className="rounded border border-[var(--wl-border)] p-1 text-[var(--wl-text-muted)] hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>

                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--wl-bg)] font-mono text-xs font-bold text-[var(--wl-accent-light)]">
                  {idx + 1}
                </span>

                <input
                  type="text"
                  value={prize.name}
                  onChange={(e) =>
                    updatePrize(prize.id, { name: e.target.value })
                  }
                  aria-label="ชื่อรางวัล"
                  className="font-thai min-w-[200px] flex-1 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/80 px-3 py-1.5 text-base font-semibold text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
                />

                <div className="flex items-center gap-2">
                  <label className="text-xs text-[var(--wl-text-muted)]">
                    จำนวน:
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
                    className="w-20 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/80 px-2.5 py-1.5 text-center text-sm font-semibold text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
                  />
                </div>

                <select
                  value={prize.tier}
                  onChange={(e) =>
                    updatePrize(prize.id, { tier: e.target.value as PrizeTier })
                  }
                  className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/80 px-3 py-1.5 text-xs font-semibold text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
                >
                  {(Object.keys(TIER_LABELS) as PrizeTier[]).map((t) => (
                    <option key={t} value={t}>
                      {TIER_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right text-xs">
                  <div className="flex items-center justify-end gap-1 font-semibold text-[var(--wl-accent-light)]">
                    {prize.tier === "grand" && (
                      <Crown className="h-3.5 w-3.5 text-[#FFE182]" />
                    )}
                    <span>เหลือ {remaining} รางวัล</span>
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
                  className="rounded-xl border border-rose-500/35 p-2 text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-30"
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
