import { useMemo, useRef, useState } from "react";
import { DownloadIcon, RefreshIcon, UploadIcon } from "@/components/icons/Icons";
import {
  downloadSampleExcelTemplate,
  parseExcelBuffer,
} from "@/utils/excel";
import { parseParticipantText } from "@/utils/participants";

interface ParticipantsTabProps {
  participants: readonly string[];
  isDrawing: boolean;
  onSaveParticipants: (list: string[]) => void;
  onRequestResetSample: () => void;
  onImportError: (message: string) => void;
}

export function ParticipantsTab({
  participants,
  isDrawing,
  onSaveParticipants,
  onRequestResetSample,
  onImportError,
}: ParticipantsTabProps) {
  const [draftText, setDraftText] = useState(() => participants.join("\n"));
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lineCount = useMemo(() => {
    return draftText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0).length;
  }, [draftText]);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const isExcel = /\.(xlsx|xls)$/i.test(file.name);
      const parsed = isExcel
        ? parseExcelBuffer(await file.arrayBuffer())
        : parseParticipantText(await file.text());

      if (parsed.length === 0) {
        onImportError("ไม่พบรายชื่อที่ใช้งานได้ในไฟล์ที่เลือก");
        return;
      }
      setDraftText(parsed.join("\n"));
      onSaveParticipants(parsed);
    } catch {
      onImportError("ไม่สามารถอ่านไฟล์ที่เลือกได้ กรุณาตรวจสอบรูปแบบไฟล์");
    }
  };

  const handleApplyDraft = () => {
    const parsed = parseParticipantText(draftText);
    if (parsed.length === 0) {
      onImportError("กรุณากรอกรายชื่อผู้มีสิทธิ์อย่างน้อย 1 รายการ");
      return;
    }
    setDraftText(parsed.join("\n"));
    onSaveParticipants(parsed);
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="rounded-2xl border border-[#B39F71]/30 bg-[#191C2C]/70 p-3.5 text-xs leading-relaxed text-[#E0E0E3]/85">
        <p className="font-semibold text-[#EFE6CE]">
          รองรับไฟล์ Excel (.xlsx / .xls), .csv และ .txt
        </p>
        <p className="mt-1 text-[#E0E0E3]/75">
          • Excel แนะนำคอลัมน์{" "}
          <code className="text-[#D4C39A]">รหัสพนักงาน</code>,{" "}
          <code className="text-[#D4C39A]">ชื่อ-นามสกุล</code>,{" "}
          <code className="text-[#D4C39A]">แผนก</code> (รองรับทั้งแยกชื่อ/นามสกุล)
        </p>
        <button
          type="button"
          onClick={() => downloadSampleExcelTemplate()}
          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D4C39A] underline decoration-[#B39F71]/60 underline-offset-4 transition hover:text-[#EFE6CE]"
        >
          <DownloadIcon className="h-3.5 w-3.5" />
          <span>ดาวน์โหลดไฟล์ตัวอย่าง Excel (.xlsx)</span>
        </button>
      </div>

      {/* File Import & Reset Row */}
      <div className="flex flex-wrap gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={isDrawing}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#B39F71]/45 bg-[#B39F71]/18 px-3.5 py-2.5 text-xs font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/30 disabled:opacity-50"
        >
          <UploadIcon className="h-4 w-4" />
          <span>นำเข้าไฟล์ Excel / CSV / TXT</span>
        </button>

        <button
          type="button"
          disabled={isDrawing}
          onClick={onRequestResetSample}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-[#E0E0E3] transition hover:bg-white/12 disabled:opacity-50"
        >
          <RefreshIcon className="h-4 w-4" />
          <span>รีเซ็ตตัวอย่าง 600 คน</span>
        </button>
      </div>

      {/* Live Counter + Textarea */}
      <div className="flex flex-1 flex-col">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-[#EFE6CE]">
            รายชื่อผู้มีสิทธิ์ ({participants.length.toLocaleString("th-TH")} คนที่บันทึกไว้)
          </span>
          <span className="rounded-full bg-[#B39F71]/20 px-2.5 py-0.5 font-semibold text-[#D4C39A]">
            ในช่องแก้ไข {lineCount.toLocaleString("th-TH")} บรรทัด
          </span>
        </div>

        <textarea
          value={draftText}
          disabled={isDrawing}
          onChange={(e) => setDraftText(e.target.value)}
          spellCheck={false}
          rows={12}
          placeholder={"TCM-001 สมชาย ใจดี | ฝ่ายผลิต\nTCM-002 สมหญิง รักงาน | ฝ่ายออกแบบ"}
          className="luxury-scroll min-h-[240px] flex-1 resize-none rounded-2xl border border-white/15 bg-[#191C2C]/85 p-3.5 font-mono text-xs leading-relaxed text-[#F1F1F3] placeholder-white/30 focus:border-[#B39F71] focus:outline-none disabled:opacity-50"
        />
      </div>

      <button
        type="button"
        disabled={isDrawing}
        onClick={handleApplyDraft}
        className="w-full rounded-xl bg-gradient-to-r from-[#9E8B5F] via-[#D4C39A] to-[#B39F71] py-3 text-sm font-bold text-[#191C2C] shadow-lg transition hover:brightness-105 disabled:opacity-50"
      >
        บันทึกรายชื่อผู้มีสิทธิ์
      </button>
    </div>
  );
}
