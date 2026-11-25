import {
  CheckCircle2,
  Crown,
  Download,
  History,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useLottery } from "@/context/LotteryContext";
import {
  buildAuditLogsCsv,
  buildWinnersCsv,
  downloadCsvFile,
  formatThaiDateTime,
} from "@/lib/exportCsv";
import type { WinnerRecord } from "@/types/lottery";

export function ResultsPage() {
  const { state } = useLottery();
  const [activeTab, setActiveTab] = useState<"winners" | "logs">("winners");

  const winnersByPrize = useMemo(() => {
    const groups = new Map<
      string,
      { prizeName: string; tier: WinnerRecord["prizeTier"]; items: WinnerRecord[] }
    >();

    // Seed with configured prize order first
    for (const p of state.prizes) {
      groups.set(p.id, { prizeName: p.name, tier: p.tier, items: [] });
    }
    for (const w of state.winners) {
      const existing = groups.get(w.prizeId);
      if (existing) {
        existing.items.push(w);
      } else {
        groups.set(w.prizeId, {
          prizeName: w.prizeName,
          tier: w.prizeTier,
          items: [w],
        });
      }
    }
    return Array.from(groups.entries());
  }, [state.prizes, state.winners]);

  const totalPrizeQuota = state.prizes.reduce((sum, p) => sum + p.count, 0);
  const redrawnCount = state.logs.filter((l) => l.status === "redrawn").length;
  const goldWonCount = state.winners.filter((w) => w.isGoldBall).length;

  const handleExportWinners = () => {
    const csv = buildWinnersCsv(state.winners);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(csv, `weave-of-luck-2027-winners-${stamp}.csv`);
  };

  const handleExportLogs = () => {
    const csv = buildAuditLogsCsv(state.logs);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(csv, `weave-of-luck-2027-audit-log-${stamp}.csv`);
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] flex-1 space-y-5 px-5 py-6">
      {/* Header & Export Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-thai flex items-center gap-2.5 text-2xl font-bold text-[var(--wl-accent-light)]">
            <Trophy className="h-6 w-6" />
            <span>สรุปผลรางวัลและประวัติการสุ่ม (Audit Log)</span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--wl-text-muted)]">
            บันทึกการจับรางวัลทุกครั้งพร้อมเวลาและสถานะ รองรับ Export CSV ภาษาไทยเปิดใน Excel ได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={state.winners.length === 0}
            onClick={handleExportWinners}
            className="gold-metallic flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-[#1E1B18] shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV ผู้ได้รับรางวัล ({state.winners.length})</span>
          </button>

          <button
            type="button"
            disabled={state.logs.length === 0}
            onClick={handleExportLogs}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--wl-border-strong)] bg-[var(--wl-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--wl-accent-light)] transition hover:bg-[var(--wl-accent)] hover:text-[#1E1B18] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV ประวัติทั้งหมด ({state.logs.length})</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">
            ผู้ได้รับรางวัล (ยืนยันแล้ว)
          </div>
          <div className="font-thai mt-1 text-2xl font-bold text-[var(--wl-accent-light)]">
            {state.winners.length} / {totalPrizeQuota}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">รางวัลคงเหลือ</div>
          <div className="font-thai mt-1 text-2xl font-bold text-[var(--wl-text)]">
            {Math.max(0, totalPrizeQuota - state.winners.length)} รางวัล
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">
            สุ่มใหม่ (ไม่อยู่ในงาน)
          </div>
          <div className="font-thai mt-1 text-2xl font-bold text-rose-400">
            {redrawnCount} ครั้ง
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
          <div className="text-xs text-[var(--wl-text-muted)]">
            ผู้โชคดีจากลูกบอลสีทอง
          </div>
          <div className="font-thai mt-1 text-2xl font-bold text-[#F5D984]">
            {goldWonCount} คน
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/75 p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("winners")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 font-thai text-sm font-semibold transition ${
            activeTab === "winners"
              ? "gold-metallic text-[#1E1B18]"
              : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
          }`}
        >
          <Trophy className="h-4 w-4" />
          <span>แยกตามรางวัล ({state.winners.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("logs")}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 font-thai text-sm font-semibold transition ${
            activeTab === "logs"
              ? "gold-metallic text-[#1E1B18]"
              : "text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
          }`}
        >
          <History className="h-4 w-4" />
          <span>ประวัติการสุ่มทั้งหมด / Log ({state.logs.length})</span>
        </button>
      </div>

      {/* Tab 1: Winners Grouped by Prize */}
      {activeTab === "winners" && (
        <div className="space-y-4">
          {winnersByPrize.map(([prizeId, group]) => (
            <section
              key={prizeId}
              className={`overflow-hidden rounded-2xl border ${
                group.tier === "grand"
                  ? "border-[#dfd2b2]/65 bg-gradient-to-br from-[#af9c71]/18 to-[var(--wl-surface)]/90"
                  : "border-[var(--wl-border)] bg-[var(--wl-surface)]/85"
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--wl-border)] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  {group.tier === "grand" ? (
                    <Crown className="h-5 w-5 text-[#FFE182]" />
                  ) : (
                    <Trophy className="h-4 w-4 text-[var(--wl-accent)]" />
                  )}
                  <h2 className="font-thai text-lg font-bold text-[var(--wl-text)]">
                    {group.prizeName}
                  </h2>
                </div>
                <span className="rounded-full bg-[var(--wl-bg)]/80 px-3 py-1 text-xs font-semibold text-[var(--wl-accent-light)]">
                  ผู้โชคดี {group.items.length} คน
                </span>
              </div>

              {group.items.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs text-[var(--wl-text-muted)]">
                  ยังไม่มีการจับรางวัลในหมวดนี้
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.items.map((w, idx) => (
                    <div
                      key={w.recordId}
                      className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/65 p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-[var(--wl-accent-light)]">
                          #{w.ballLabel} ({w.participantId})
                        </span>
                        <div className="flex items-center gap-1.5">
                          {w.isGoldBall && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C9A24D]/25 px-2 py-0.5 text-[10px] font-bold text-[#FFE390]">
                              <Sparkles className="h-2.5 w-2.5" />
                              ลูกทอง
                            </span>
                          )}
                          <span className="text-[var(--wl-text-muted)]">
                            ลำดับ {group.items.length - idx}
                          </span>
                        </div>
                      </div>
                      <div className="font-thai mt-2 text-lg font-bold text-[var(--wl-text)]">
                        {w.participantName}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-[var(--wl-text-muted)]">
                        <span className="truncate">{w.department || "—"}</span>
                        <span className="shrink-0 font-mono text-[11px]">
                          {formatThaiDateTime(w.drawnAt).slice(-8)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Tab 2: Full Audit Log Table */}
      {activeTab === "logs" && (
        <div className="overflow-hidden rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--wl-border)] bg-[var(--wl-bg)]/65 text-xs uppercase tracking-wider text-[var(--wl-text-muted)]">
                <tr>
                  <th className="px-4 py-3">เวลาที่สุ่ม</th>
                  <th className="px-4 py-3">รางวัล</th>
                  <th className="px-4 py-3">รหัส</th>
                  <th className="px-4 py-3">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-3">แผนก</th>
                  <th className="px-4 py-3">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wl-border)]/50">
                {state.logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-[var(--wl-text-muted)]"
                    >
                      ยังไม่มีประวัติการสุ่มรางวัล
                    </td>
                  </tr>
                ) : (
                  state.logs.map((entry) => (
                    <tr key={entry.logId} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--wl-text-muted)]">
                        {formatThaiDateTime(entry.timestamp)}
                      </td>
                      <td className="font-thai px-4 py-2.5 font-semibold text-[var(--wl-accent-light)]">
                        {entry.prizeName}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {entry.participantId}
                      </td>
                      <td className="font-thai px-4 py-2.5 font-medium text-[var(--wl-text)]">
                        {entry.participantName}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--wl-text-muted)]">
                        {entry.department || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {entry.status === "confirmed" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300 [html[data-theme='light']_&]:text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>ยืนยันผู้โชคดี</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 font-semibold text-rose-300 [html[data-theme='light']_&]:text-rose-800">
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>สุ่มใหม่ (ไม่อยู่ในงาน)</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
