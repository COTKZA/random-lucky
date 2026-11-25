import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { useLottery } from "@/context/LotteryContext";
import {
  buildAuditLogsCsv,
  buildWinnersCsv,
  downloadCsvFile,
  formatThaiDateTime,
} from "@/lib/exportCsv";
import type { WinnerRecord } from "@/types/lottery";

function normalizeDeptKey(department: string): string {
  const clean = department.trim();
  if (!clean) return "__unassigned__";
  return clean
    .replace(/\s*&\s*/g, "&")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function formatDeptLabel(department: string): string {
  const clean = department.trim();
  if (!clean) return "ไม่ระบุแผนก";
  return clean.startsWith("แผนก") ? clean : `แผนก ${clean}`;
}

export function ResultsPage() {
  const { state } = useLottery();
  const [activeTab, setActiveTab] = useState<"winners" | "logs">("winners");

  const winnersByDepartment = useMemo(() => {
    const counts = new Map<string, { key: string; label: string; count: number }>();

    for (const w of state.winners) {
      const key = normalizeDeptKey(w.department);
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, {
          key,
          label: formatDeptLabel(w.department),
          count: 1,
        });
      }
    }

    return Array.from(counts.values()).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.label.localeCompare(b.label, "th");
    });
  }, [state.winners]);

  const maxDepartmentCount = winnersByDepartment[0]?.count ?? 1;

  const winnersByPrize = useMemo(() => {
    const groups = new Map<
      string,
      { prizeName: string; tier: WinnerRecord["prizeTier"]; items: WinnerRecord[] }
    >();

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
    <div className="mx-auto w-full max-w-[1520px] flex-1 space-y-6 px-6 py-7">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-thai text-2xl font-semibold tracking-tight text-[var(--wl-text)]">
            สรุปผลรางวัลและประวัติการสุ่ม
          </h1>
          <p className="mt-1 text-xs text-[var(--wl-text-muted)]">
            บันทึกการจับรางวัลทุกครั้งพร้อมเวลาและสถานะ รองรับ Export CSV (UTF-8 BOM) เปิดใน Excel ภาษาไทยได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={state.winners.length === 0}
            onClick={handleExportWinners}
            className="btn-atelier-primary flex cursor-pointer items-center gap-2 px-4 py-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV ผู้โชคดี ({state.winners.length})</span>
          </button>

          <button
            type="button"
            disabled={state.logs.length === 0}
            onClick={handleExportLogs}
            className="flex cursor-pointer items-center gap-2 border border-[var(--wl-border-strong)] bg-[var(--wl-surface)] px-4 py-2.5 text-xs font-medium text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV ประวัติทั้งหมด ({state.logs.length})</span>
          </button>
        </div>
      </div>

      {/* Compact Horizontal Summary Strip (hairline border-collapsed at all breakpoints) */}
      <div className="grid grid-cols-2 gap-px border border-[var(--wl-border)] bg-[var(--wl-border)] sm:grid-cols-4">
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">
            ผู้ได้รับรางวัล (ยืนยันแล้ว)
          </div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-text)]">
            {state.winners.length}{" "}
            <span className="text-sm font-normal text-[var(--wl-text-muted)]">
              / {totalPrizeQuota}
            </span>
          </div>
        </div>
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">รางวัลคงเหลือ</div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-text)]">
            {Math.max(0, totalPrizeQuota - state.winners.length)} รางวัล
          </div>
        </div>
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">
            สุ่มใหม่ (ไม่อยู่ในงาน)
          </div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-rose-400 [html[data-theme='light']_&]:text-rose-700">
            {redrawnCount} ครั้ง
          </div>
        </div>
        <div className="bg-[var(--wl-surface)] px-5 py-3.5">
          <div className="text-xs text-[var(--wl-text-muted)]">
            ผู้โชคดีจากลูกบอลสีทอง
          </div>
          <div className="tabular-nums font-thai mt-1 text-xl font-semibold text-[var(--wl-accent-text)]">
            {goldWonCount} คน
          </div>
        </div>
      </div>

      {/* Underline Tab Switcher */}
      <div
        role="tablist"
        aria-label="มุมมองสรุปผลรางวัล"
        className="flex flex-wrap gap-6 border-b border-[var(--wl-border)] sm:gap-7"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "winners"}
          onClick={() => setActiveTab("winners")}
          className={`cursor-pointer border-b-2 px-1 pb-3 font-thai text-sm font-medium transition-colors ${
            activeTab === "winners"
              ? "border-[var(--wl-accent)] text-[var(--wl-text)] [html[data-theme='light']_&]:border-[#363a55]"
              : "border-transparent text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
          }`}
        >
          แยกตามรางวัล{" "}
          <span className="tabular-nums ml-1 text-xs text-[var(--wl-text-muted)]">
            {state.winners.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "logs"}
          onClick={() => setActiveTab("logs")}
          className={`cursor-pointer border-b-2 px-1 pb-3 font-thai text-sm font-medium transition-colors ${
            activeTab === "logs"
              ? "border-[var(--wl-accent)] text-[var(--wl-text)] [html[data-theme='light']_&]:border-[#363a55]"
              : "border-transparent text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
          }`}
        >
          ประวัติการสุ่มทั้งหมด (Audit Log){" "}
          <span className="tabular-nums ml-1 text-xs text-[var(--wl-text-muted)]">
            {state.logs.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Department Tally + Winners Grouped by Prize */}
      {activeTab === "winners" && (
        <div className="space-y-5">
          {winnersByDepartment.length > 0 && (
            <section className="border border-[var(--wl-border)] bg-[var(--wl-surface)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] px-5 py-3.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="font-thai text-base font-semibold text-[var(--wl-text)]">
                    สถิติผู้โชคดีตามแผนก
                  </h2>
                  <span className="tabular-nums text-xs text-[var(--wl-text-muted)]">
                    ({winnersByDepartment.length} แผนก)
                  </span>
                </div>
                {winnersByDepartment[0] && (
                  <span className="tabular-nums text-xs font-medium text-[var(--wl-accent-light)]">
                    นำอันดับ 1 · {winnersByDepartment[0].label} (
                    {winnersByDepartment[0].count} คน)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-px bg-[var(--wl-border)] sm:grid-cols-2 lg:grid-cols-3">
                {winnersByDepartment.map((dept, idx) => {
                  const pct = Math.max(
                    8,
                    Math.round((dept.count / maxDepartmentCount) * 100),
                  );
                  return (
                    <div
                      key={dept.key}
                      className="bg-[var(--wl-surface)] px-4 py-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="tabular-nums shrink-0 font-mono text-[11px] text-[var(--wl-text-muted)]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-thai truncate text-sm font-medium text-[var(--wl-text)]">
                            {dept.label}
                          </span>
                        </div>
                        <span className="tabular-nums font-thai shrink-0 text-sm font-semibold text-[var(--wl-accent-light)]">
                          {dept.count} คน
                        </span>
                      </div>

                      <div className="mt-2 h-1 w-full bg-[var(--wl-bg-secondary)]">
                        <div
                          className="h-full bg-[#af9c71] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {winnersByPrize.map(([prizeId, group]) => (
            <section
              key={prizeId}
              className="border border-[var(--wl-border)] bg-[var(--wl-surface)]"
            >
              <div
                className={`flex items-center justify-between border-b border-[var(--wl-border)] px-5 py-3.5 ${
                  group.tier === "grand" ? "bg-[var(--wl-accent)]/[0.1]" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <h2 className="font-thai text-base font-semibold text-[var(--wl-text)]">
                    {group.prizeName}
                  </h2>
                  {group.tier === "grand" && (
                    <span className="border border-[var(--wl-accent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--wl-accent-light)]">
                      Grand Prize
                    </span>
                  )}
                </div>
                <span className="tabular-nums text-xs text-[var(--wl-text-muted)]">
                  {group.items.length} คน
                </span>
              </div>

              {group.items.length === 0 ? (
                <div className="px-5 py-7 text-center text-xs text-[var(--wl-text-muted)]">
                  ยังไม่มีการจับรางวัลในหมวดนี้
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-px bg-[var(--wl-border)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.items.map((w, idx) => (
                    <div
                      key={w.recordId}
                      className="bg-[var(--wl-surface)] p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="tabular-nums font-mono font-semibold text-[var(--wl-accent-text)]">
                          {w.participantId !== w.ballLabel
                            ? `#${w.ballLabel} · ${w.participantId}`
                            : `#${w.ballLabel}`}
                        </span>
                        <div className="flex items-center gap-2">
                          {w.isGoldBall && (
                            <span className="border border-[var(--wl-accent)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--wl-accent-text)]">
                              ลูกทอง
                            </span>
                          )}
                          <span className="tabular-nums text-[var(--wl-text-muted)]">
                            #{group.items.length - idx}
                          </span>
                        </div>
                      </div>
                      <div className="font-thai mt-1.5 text-base font-semibold text-[var(--wl-text)]">
                        {w.participantName}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--wl-text-muted)]">
                        <span className="truncate">
                          {w.department.trim()
                            ? formatDeptLabel(w.department)
                            : "—"}
                        </span>
                        <span className="tabular-nums shrink-0 font-mono text-[11px]">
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

      {/* Tab 2: Audit Log Table */}
      {activeTab === "logs" && (
        <div className="border border-[var(--wl-border)] bg-[var(--wl-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--wl-border)] bg-[var(--wl-bg-secondary)]/55 text-xs font-medium text-[var(--wl-text-muted)]">
                <tr>
                  <th className="px-4 py-3">เวลาที่สุ่ม</th>
                  <th className="px-4 py-3">รางวัล</th>
                  <th className="px-4 py-3">รหัส</th>
                  <th className="px-4 py-3">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-3">แผนก</th>
                  <th className="px-4 py-3">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wl-border)]">
                {state.logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-sm text-[var(--wl-text-muted)]"
                    >
                      ยังไม่มีประวัติการสุ่มรางวัล
                    </td>
                  </tr>
                ) : (
                  state.logs.map((entry) => (
                    <tr
                      key={entry.logId}
                      className="transition-colors hover:bg-[var(--wl-accent)]/[0.06]"
                    >
                      <td className="tabular-nums px-4 py-2.5 font-mono text-xs text-[var(--wl-text-muted)]">
                        {formatThaiDateTime(entry.timestamp)}
                      </td>
                      <td className="font-thai px-4 py-2.5 font-medium text-[var(--wl-text)]">
                        {entry.prizeName}
                      </td>
                      <td className="tabular-nums px-4 py-2.5 font-mono text-xs text-[var(--wl-accent-text)]">
                        {entry.participantId}
                      </td>
                      <td className="font-thai px-4 py-2.5 font-medium text-[var(--wl-text)]">
                        {entry.participantName}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--wl-text-muted)]">
                        {entry.department.trim()
                          ? formatDeptLabel(entry.department)
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs">
                        {entry.status === "confirmed" ? (
                          <span className="inline-flex items-center gap-2 text-emerald-300 [html[data-theme='light']_&]:text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            ยืนยันผู้โชคดี
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-rose-300 [html[data-theme='light']_&]:text-rose-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                            สุ่มใหม่ (ไม่อยู่ในงาน)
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
