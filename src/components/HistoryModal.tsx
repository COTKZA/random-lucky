import { useMemo, useState } from "react";
import {
  CloseIcon,
  DownloadIcon,
  HistoryIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  TrophyIcon,
  UndoIcon,
} from "@/components/icons/Icons";
import { COMPANY_NAME, EVENT_TITLE } from "@/constants/brand";
import type { DrawRecord } from "@/types/luckyDraw";

interface HistoryModalProps {
  open: boolean;
  history: readonly DrawRecord[];
  remainingCount: number;
  totalWinnersCount: number;
  isDrawing: boolean;
  onClose: () => void;
  onExportCsv: () => void;
  onRerollWinner: (recordId: string, winnerIndex: number) => void;
  onRequestUndoLastRound: () => void;
  onRequestClearHistory: () => void;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "short",
    hour12: false,
  });
}

export function HistoryModal({
  open,
  history,
  remainingCount,
  totalWinnersCount,
  isDrawing,
  onClose,
  onExportCsv,
  onRerollWinner,
  onRequestUndoLastRound,
  onRequestClearHistory,
}: HistoryModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPrize, setSelectedPrize] = useState<string>("ALL");

  const prizeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of history) {
      counts.set(
        record.prizeName,
        (counts.get(record.prizeName) ?? 0) + record.winners.length,
      );
    }
    return Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
    }));
  }, [history]);

  const effectiveSelectedPrize = useMemo(() => {
    if (
      selectedPrize !== "ALL" &&
      !prizeOptions.some((item) => item.name === selectedPrize)
    ) {
      return "ALL";
    }
    return selectedPrize;
  }, [prizeOptions, selectedPrize]);

  const filteredHistory = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return history.filter((record) => {
      if (
        effectiveSelectedPrize !== "ALL" &&
        record.prizeName !== effectiveSelectedPrize
      ) {
        return false;
      }
      if (!query) {
        return true;
      }
      if (
        record.prizeName.toLowerCase().includes(query) ||
        `รอบที่ ${record.round}`.includes(query) ||
        String(record.round) === query
      ) {
        return true;
      }
      return record.winners.some(
        (winner) =>
          winner.name.toLowerCase().includes(query) ||
          winner.code.toLowerCase().includes(query) ||
          winner.department.toLowerCase().includes(query),
      );
    });
  }, [effectiveSelectedPrize, history, searchQuery]);

  const filteredWinnerCount = useMemo(
    () =>
      filteredHistory.reduce((sum, record) => sum + record.winners.length, 0),
    [filteredHistory],
  );

  if (!open) {
    return null;
  }

  const hasActiveFilter =
    searchQuery.trim().length > 0 || effectiveSelectedPrize !== "ALL";

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-[#191C2C]/82 p-4 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-heading"
      onClick={onClose}
    >
      <div
        className="animate-winner-pop relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#B39F71]/55 bg-gradient-to-b from-[#363A55]/96 via-[#24283D]/98 to-[#191C2C]/98 shadow-[0_32px_95px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative top gold hairline */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7E6E49] via-[#EFE6CE] to-[#7E6E49]" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 pt-5 pb-4 sm:px-8">
          <div>
            <p className="font-display text-[11px] font-semibold tracking-[0.22em] text-[#D4C39A] uppercase">
              {COMPANY_NAME} • {EVENT_TITLE}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h2
                id="history-modal-heading"
                className="flex items-center gap-2 text-xl font-bold text-white sm:text-2xl"
              >
                <HistoryIcon className="h-6 w-6 text-[#D4C39A]" />
                <span>ประวัติการสุ่มรางวัล</span>
              </h2>
              <span className="rounded-full border border-[#B39F71]/45 bg-[#B39F71]/15 px-3 py-0.5 text-xs font-semibold text-[#EFE6CE]">
                {history.length} รอบ
              </span>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-0.5 text-xs font-semibold text-emerald-200">
                ผู้โชคดี {totalWinnersCount.toLocaleString("th-TH")} คน
              </span>
              <span className="rounded-full border border-white/15 bg-white/8 px-3 py-0.5 text-xs font-medium text-[#E0E0E3]">
                เหลือสิทธิ์ {remainingCount.toLocaleString("th-TH")} คน
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl border border-white/10 bg-white/5 p-2 text-[#E0E0E3]/80 transition hover:bg-white/15 hover:text-white"
            aria-label="ปิดหน้าต่างประวัติการสุ่ม"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Filter & Export Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-white/10 bg-[#191C2C]/55 px-6 py-3 sm:px-8">
          <div className="relative min-w-[200px] flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#D4C39A]/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหารหัส, ชื่อผู้โชคดี, แผนก หรือรางวัล..."
              className="w-full rounded-xl border border-white/15 bg-[#24283D]/85 py-2 pr-8 pl-9 text-xs text-white placeholder-white/40 transition focus:border-[#B39F71] focus:outline-none"
            />
            {searchQuery.trim().length > 0 ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="ล้างคำค้นหา"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-white/50 hover:text-white"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <select
            value={effectiveSelectedPrize}
            onChange={(e) => setSelectedPrize(e.target.value)}
            aria-label="กรองตามรางวัล"
            className="rounded-xl border border-white/15 bg-[#24283D]/90 px-3 py-2 text-xs font-medium text-[#EFE6CE] focus:border-[#B39F71] focus:outline-none"
          >
            <option value="ALL">ทุกรางวัล ({totalWinnersCount})</option>
            {prizeOptions.map((opt) => (
              <option key={opt.name} value={opt.name}>
                {opt.name} ({opt.count})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isDrawing || history.length === 0}
            onClick={onRequestUndoLastRound}
            title="ยกเลิกการสุ่มรอบล่าสุด"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UndoIcon className="h-3.5 w-3.5" />
            <span>Undo รอบล่าสุด</span>
          </button>

          <button
            type="button"
            disabled={isDrawing || history.length === 0}
            onClick={onRequestClearHistory}
            title="รีเซ็ตประวัติการสุ่มทั้งหมด"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            <span>รีเซ็ตประวัติ</span>
          </button>

          <button
            type="button"
            disabled={history.length === 0}
            onClick={onExportCsv}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#B39F71] to-[#D4C39A] px-3.5 py-2 text-xs font-bold text-[#191C2C] shadow transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <DownloadIcon className="h-4 w-4" />
            <span>ส่งออก CSV</span>
          </button>
        </div>

        {/* Body */}
        <div className="luxury-scroll flex-1 overflow-y-auto px-6 py-5 sm:px-8">
          {history.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#191C2C]/45 p-8 text-center">
              <TrophyIcon className="h-12 w-12 text-[#B39F71]/45" />
              <p className="mt-3 text-base font-semibold text-[#EFE6CE]">
                ยังไม่มีประวัติการสุ่มรางวัล
              </p>
              <p className="mt-1 text-xs text-[#E0E0E3]/60">
                คลิกลูกบิดสีทองบนตู้ 3 มิติ หรือกด Spacebar เพื่อเริ่มจับรางวัลรอบแรก
              </p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#191C2C]/45 p-8 text-center">
              <SearchIcon className="h-10 w-10 text-[#B39F71]/45" />
              <p className="mt-3 text-sm font-semibold text-[#EFE6CE]">
                ไม่พบประวัติที่ตรงกับตัวกรอง
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedPrize("ALL");
                }}
                className="mt-3 rounded-xl border border-[#B39F71]/45 bg-[#B39F71]/15 px-4 py-1.5 text-xs font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/30"
              >
                ล้างตัวกรอง
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHistory.map((record) => (
                <div
                  key={record.id}
                  className="rounded-2xl border border-[#B39F71]/30 bg-[#191C2C]/75 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B39F71]/45 bg-[#B39F71]/18 px-3 py-0.5 text-xs font-bold text-[#EFE6CE]">
                        รอบที่ {record.round} • {record.winners.length} รางวัล
                      </span>
                      <h3 className="text-base font-bold text-white">
                        {record.prizeName}
                      </h3>
                    </div>
                    <span className="text-xs text-[#E0E0E3]/65">
                      {formatTime(record.timestamp)}
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {record.winners.map((winner, idx) => (
                      <div
                        key={`${record.id}-${idx}-${winner.raw}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#24283D]/70 px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-[#D4C39A]/80">
                              #{idx + 1}
                            </span>
                            {winner.code ? (
                              <span className="rounded border border-[#B39F71]/40 bg-[#B39F71]/15 px-1.5 py-0.5 text-[11px] font-bold text-[#EFE6CE]">
                                {winner.code}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 truncate text-sm font-bold text-white">
                            {winner.name}
                          </p>
                          {winner.department ? (
                            <p className="truncate text-xs text-[#D4C39A]">
                              {winner.department}
                            </p>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          disabled={isDrawing || remainingCount === 0}
                          onClick={() => onRerollWinner(record.id, idx)}
                          title="สละสิทธิ์ / สุ่มคนใหม่แทน"
                          aria-label={`สละสิทธิ์และสุ่มคนใหม่แทน ${winner.name}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/12 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <RefreshIcon className="h-3 w-3" />
                          <span>สุ่มแทน</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#191C2C]/75 px-6 py-3.5 sm:px-8">
          <p className="text-xs text-[#E0E0E3]/70">
            {hasActiveFilter ? (
              <>
                แสดง{" "}
                <strong className="text-[#D4C39A]">
                  {filteredHistory.length}
                </strong>{" "}
                รอบ ({filteredWinnerCount.toLocaleString("th-TH")} คน) จากทั้งหมด{" "}
                {history.length} รอบ
              </>
            ) : (
              <>
                บันทึกประวัติการสุ่มทั้งหมด{" "}
                <strong className="text-[#D4C39A]">{history.length}</strong> รอบ (
                {totalWinnersCount.toLocaleString("th-TH")} คน)
              </>
            )}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/20 bg-white/8 px-5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}
