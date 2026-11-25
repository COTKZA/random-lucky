import { DownloadIcon, TrophyIcon } from "@/components/icons/Icons";
import type { DrawRecord } from "@/types/luckyDraw";

interface HistoryTabProps {
  history: readonly DrawRecord[];
  onExportCsv: () => void;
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

export function HistoryTab({ history, onExportCsv }: HistoryTabProps) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#EFE6CE]">
            ประวัติการสุ่มย้อนหลัง ({history.length} รอบ)
          </p>
          <p className="text-xs text-[#E0E0E3]/65">
            ส่งออกไฟล์ CSV พร้อม UTF-8 BOM เปิดใน Excel ภาษาไทยได้ทันที
          </p>
        </div>

        <button
          type="button"
          disabled={history.length === 0}
          onClick={onExportCsv}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#B39F71] to-[#D4C39A] px-3.5 py-2 text-xs font-bold text-[#191C2C] shadow transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <DownloadIcon className="h-4 w-4" />
          <span>ส่งออกผลรางวัล (CSV)</span>
        </button>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#191C2C]/45 p-8 text-center">
          <TrophyIcon className="h-10 w-10 text-[#B39F71]/45" />
          <p className="mt-3 text-sm font-medium text-[#E0E0E3]/75">
            ยังไม่มีประวัติการสุ่มรางวัล
          </p>
          <p className="mt-1 text-xs text-[#E0E0E3]/50">
            กดปุ่ม “หมุนสุ่มรางวัล” เพื่อเริ่มจับรางวัลรอบแรก
          </p>
        </div>
      ) : (
        <div className="luxury-scroll flex-1 space-y-3 overflow-y-auto pr-1">
          {history.map((record) => (
            <div
              key={record.id}
              className="rounded-2xl border border-white/12 bg-[#191C2C]/75 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B39F71]/40 bg-[#B39F71]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#EFE6CE]">
                    รอบที่ {record.round} • {record.winners.length} รางวัล
                  </span>
                  <h4 className="mt-1.5 text-sm font-bold text-white">
                    {record.prizeName}
                  </h4>
                </div>
                <span className="shrink-0 text-[11px] text-[#E0E0E3]/60">
                  {formatTime(record.timestamp)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {record.winners.map((winner, idx) => (
                  <span
                    key={`${record.id}-${idx}-${winner.raw}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-[#F1F1F3]"
                  >
                    {winner.code ? (
                      <strong className="font-semibold text-[#D4C39A]">
                        {winner.code}
                      </strong>
                    ) : null}
                    <span>{winner.name}</span>
                    {winner.department ? (
                      <span className="text-[#E0E0E3]/65">
                        ({winner.department})
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
