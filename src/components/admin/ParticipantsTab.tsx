import { useMemo, useRef, useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons/Icons";
import {
  downloadSampleExcelTemplate,
  parseExcelBuffer,
} from "@/utils/excel";
import {
  formatParticipantRaw,
  getDefaultParticipants,
  parseParticipant,
  parseParticipantText,
} from "@/utils/participants";

type ViewMode = "list" | "bulk";

const INITIAL_VISIBLE_COUNT = 60;
const LOAD_MORE_STEP = 80;
const SEARCH_RESULT_LIMIT = 100;

interface ParticipantsTabProps {
  participants: readonly string[];
  isDrawing: boolean;
  onSaveParticipants: (list: string[], toastMessage?: string) => void;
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
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE_COUNT);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editDept, setEditDept] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [addCode, setAddCode] = useState("");
  const [addName, setAddName] = useState("");
  const [addDept, setAddDept] = useState("");

  const [draftText, setDraftText] = useState(() => participants.join("\n"));
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultCount = useMemo(() => getDefaultParticipants().length, []);

  const parsedEntries = useMemo(
    () =>
      participants.map((raw, index) => ({
        index,
        raw,
        parsed: parseParticipant(raw),
      })),
    [participants],
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return parsedEntries;
    }
    return parsedEntries.filter(
      ({ parsed, raw }) =>
        parsed.code.toLowerCase().includes(q) ||
        parsed.name.toLowerCase().includes(q) ||
        parsed.department.toLowerCase().includes(q) ||
        raw.toLowerCase().includes(q),
    );
  }, [parsedEntries, searchQuery]);

  const activeLimit = searchQuery.trim() ? SEARCH_RESULT_LIMIT : visibleLimit;
  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, activeLimit),
    [activeLimit, filteredEntries],
  );

  const lineCount = useMemo(() => {
    return draftText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0).length;
  }, [draftText]);

  const handleSwitchMode = (mode: ViewMode) => {
    if (mode === "bulk") {
      setDraftText(participants.join("\n"));
      setEditingIndex(null);
    }
    setViewMode(mode);
  };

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
      setEditingIndex(null);
      setVisibleLimit(INITIAL_VISIBLE_COUNT);
      onSaveParticipants(parsed);
    } catch {
      onImportError("ไม่สามารถอ่านไฟล์ที่เลือกได้ กรุณาตรวจสอบรูปแบบไฟล์");
    }
  };

  const handleApplyBulkDraft = () => {
    const parsed = parseParticipantText(draftText);
    if (parsed.length === 0) {
      onImportError("กรุณากรอกรายชื่อผู้มีสิทธิ์อย่างน้อย 1 รายการ");
      return;
    }
    setDraftText(parsed.join("\n"));
    setEditingIndex(null);
    onSaveParticipants(parsed);
  };

  const handleStartEdit = (
    index: number,
    code: string,
    name: string,
    department: string,
  ) => {
    setEditingIndex(index);
    setEditCode(code);
    setEditName(name);
    setEditDept(department);
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditCode("");
    setEditName("");
    setEditDept("");
  };

  const handleSaveEdit = (index: number) => {
    const trimmedName = editName.replace(/\s+/g, " ").trim();
    if (!trimmedName) {
      onImportError("กรุณาระบุชื่อพนักงาน");
      return;
    }
    const formatted = formatParticipantRaw({
      raw: "",
      code: editCode.trim(),
      name: trimmedName,
      department: editDept.replace(/\s+/g, " ").trim(),
    });
    const nextList = [...participants];
    nextList[index] = formatted;
    setEditingIndex(null);
    setDraftText(nextList.join("\n"));
    onSaveParticipants(nextList, `แก้ไขข้อมูล "${trimmedName}" แล้ว`);
  };

  const handleDeleteEmployee = (index: number, displayName: string) => {
    if (participants.length <= 1) {
      onImportError("ต้องมีรายชื่อผู้มีสิทธิ์อย่างน้อย 1 คน");
      return;
    }
    const nextList = participants.filter((_, i) => i !== index);
    if (editingIndex === index) {
      handleCancelEdit();
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
    setDraftText(nextList.join("\n"));
    onSaveParticipants(nextList, `ลบรายชื่อ "${displayName}" แล้ว`);
  };

  const handleAddSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isDrawing) return;
    const trimmedName = addName.replace(/\s+/g, " ").trim();
    if (!trimmedName) {
      onImportError("กรุณาระบุชื่อพนักงานก่อนเพิ่ม");
      return;
    }
    const formatted = formatParticipantRaw({
      raw: "",
      code: addCode.trim(),
      name: trimmedName,
      department: addDept.replace(/\s+/g, " ").trim(),
    });
    const nextList = [formatted, ...participants];
    setAddCode("");
    setAddName("");
    setAddDept("");
    setShowAddForm(false);
    setDraftText(nextList.join("\n"));
    onSaveParticipants(nextList, `เพิ่มรายชื่อ "${trimmedName}" แล้ว`);
  };

  return (
    <div className="flex h-full flex-col gap-3.5">
      <div className="rounded-2xl border border-[#B39F71]/30 bg-[#191C2C]/70 p-3 text-xs leading-relaxed text-[#E0E0E3]/85">
        <p className="font-semibold text-[#EFE6CE]">
          รองรับไฟล์ Excel (.xlsx / .xls), .csv และ .txt
        </p>
        <p className="mt-0.5 text-[#E0E0E3]/75">
          • คอลัมน์{" "}
          <code className="text-[#D4C39A]">รหัสพนักงาน,ชื่อ - สกุล,แผนก</code>{" "}
          (ปล่อยว่างแผนกได้)
        </p>
        <button
          type="button"
          onClick={() => downloadSampleExcelTemplate()}
          className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D4C39A] underline decoration-[#B39F71]/60 underline-offset-4 transition hover:text-[#EFE6CE]"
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
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#B39F71]/45 bg-[#B39F71]/18 px-3 py-2 text-xs font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/30 disabled:opacity-50"
        >
          <UploadIcon className="h-4 w-4" />
          <span>นำเข้า Excel / CSV / TXT</span>
        </button>

        <button
          type="button"
          disabled={isDrawing}
          onClick={onRequestResetSample}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#E0E0E3] transition hover:bg-white/12 disabled:opacity-50"
        >
          <RefreshIcon className="h-4 w-4" />
          <span>รีเซ็ต ({defaultCount.toLocaleString("th-TH")})</span>
        </button>
      </div>

      {/* Mode Switcher: Per-Employee List vs Bulk Text */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#191C2C]/70 p-1">
        <button
          type="button"
          onClick={() => handleSwitchMode("list")}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            viewMode === "list"
              ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
              : "text-[#E0E0E3]/75 hover:bg-white/5 hover:text-white"
          }`}
        >
          รายชื่อ ({participants.length.toLocaleString("th-TH")} คน)
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode("bulk")}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            viewMode === "bulk"
              ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
              : "text-[#E0E0E3]/75 hover:bg-white/5 hover:text-white"
          }`}
        >
          แก้ไขทั้งหมด (ข้อความ)
        </button>
      </div>

      {viewMode === "list" ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5">
          {/* Search + Add Toggle */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหารหัส, ชื่อ หรือแผนก..."
                className="w-full rounded-xl border border-white/15 bg-[#191C2C]/85 py-2 pr-8 pl-9 text-xs text-white placeholder-white/40 transition focus:border-[#B39F71] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-white/50 hover:text-white"
                  aria-label="ล้างคำค้นหา"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              disabled={isDrawing}
              onClick={() => setShowAddForm((prev) => !prev)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                showAddForm
                  ? "border-[#D4C39A] bg-[#B39F71]/25 text-[#EFE6CE]"
                  : "border-[#B39F71]/45 bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C]"
              } disabled:opacity-50`}
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>เพิ่มรายชื่อ</span>
            </button>
          </div>

          {/* Inline Add Form */}
          {showAddForm ? (
            <form
              onSubmit={handleAddSubmit}
              className="space-y-2 rounded-xl border border-[#B39F71]/45 bg-[#191C2C]/90 p-3"
            >
              <p className="text-xs font-semibold text-[#EFE6CE]">
                เพิ่มพนักงานใหม่
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={addCode}
                  disabled={isDrawing}
                  onChange={(e) => setAddCode(e.target.value)}
                  placeholder="รหัส (ถ้ามี)"
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder-white/35 focus:border-[#B39F71] focus:outline-none"
                />
                <input
                  type="text"
                  value={addName}
                  autoFocus
                  disabled={isDrawing}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="ชื่อ - สกุล *"
                  className="col-span-2 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder-white/35 focus:border-[#B39F71] focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={addDept}
                  disabled={isDrawing}
                  onChange={(e) => setAddDept(e.target.value)}
                  placeholder="แผนก (ถ้ามี)"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder-white/35 focus:border-[#B39F71] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isDrawing || addName.trim().length === 0}
                  className="rounded-lg bg-gradient-to-r from-[#B39F71] to-[#D4C39A] px-3.5 py-1.5 text-xs font-bold text-[#191C2C] transition hover:brightness-105 disabled:opacity-45"
                >
                  บันทึก
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1.5 text-xs text-white/75 hover:bg-white/10"
                >
                  ยกเลิก
                </button>
              </div>
            </form>
          ) : null}

          {/* Match Status */}
          <div className="flex items-center justify-between text-[11px] text-[#E0E0E3]/65">
            <span>
              {searchQuery.trim()
                ? `พบ ${filteredEntries.length.toLocaleString("th-TH")} รายการ`
                : `แสดง ${visibleEntries.length.toLocaleString("th-TH")} จาก ${participants.length.toLocaleString("th-TH")} คน`}
            </span>
            <span>กด “แก้ไข” เพื่อแก้รหัส/ชื่อ/แผนก</span>
          </div>

          {/* Scrollable Employee Rows */}
          <div className="luxury-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {visibleEntries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#191C2C]/45 p-6 text-center text-xs text-white/60">
                ไม่พบรายชื่อที่ตรงกับคำค้นหา “{searchQuery}”
              </div>
            ) : (
              visibleEntries.map(({ index, parsed }) => {
                const isEditing = editingIndex === index;

                if (isEditing) {
                  return (
                    <div
                      key={`edit-${index}`}
                      className="space-y-2 rounded-xl border border-[#D4C39A]/70 bg-[#191C2C]/95 p-2.5"
                    >
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          value={editCode}
                          disabled={isDrawing}
                          onChange={(e) => setEditCode(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveEdit(index);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              e.stopPropagation();
                              handleCancelEdit();
                            }
                          }}
                          placeholder="รหัส"
                          className="rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-[#EFE6CE] placeholder-white/35 focus:border-[#B39F71] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editName}
                          autoFocus
                          disabled={isDrawing}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveEdit(index);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              e.stopPropagation();
                              handleCancelEdit();
                            }
                          }}
                          placeholder="ชื่อ - สกุล"
                          className="col-span-2 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-white placeholder-white/35 focus:border-[#B39F71] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editDept}
                          disabled={isDrawing}
                          onChange={(e) => setEditDept(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveEdit(index);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              e.stopPropagation();
                              handleCancelEdit();
                            }
                          }}
                          placeholder="แผนก (เว้นว่างได้)"
                          className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-white/90 placeholder-white/35 focus:border-[#B39F71] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isDrawing}
                          onClick={() => handleSaveEdit(index)}
                          title="บันทึก"
                          aria-label="บันทึกการแก้ไขพนักงาน"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/35 disabled:opacity-40"
                        >
                          <CheckIcon className="h-3.5 w-3.5" />
                          <span>บันทึก</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          title="ยกเลิก"
                          aria-label="ยกเลิกการแก้ไขพนักงาน"
                          className="rounded-lg bg-white/8 p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
                        >
                          <CloseIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={`${index}-${parsed.code}-${parsed.name}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#191C2C]/70 px-3 py-2 transition hover:border-[#B39F71]/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {parsed.code ? (
                          <span className="shrink-0 rounded-md border border-[#B39F71]/40 bg-[#B39F71]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#EFE6CE]">
                            {parsed.code}
                          </span>
                        ) : null}
                        <p className="truncate text-xs font-semibold text-white">
                          {parsed.name}
                        </p>
                      </div>
                      {parsed.department ? (
                        <p className="mt-0.5 truncate text-[11px] text-[#D4C39A]/85">
                          {parsed.department}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={isDrawing}
                        onClick={() =>
                          handleStartEdit(
                            index,
                            parsed.code,
                            parsed.name,
                            parsed.department,
                          )
                        }
                        title={`แก้ไข ${parsed.name}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#B39F71]/35 bg-[#B39F71]/12 px-2 py-1 text-[11px] font-medium text-[#EFE6CE] transition hover:bg-[#B39F71]/25 disabled:opacity-40"
                      >
                        <EditIcon className="h-3 w-3" />
                        <span>แก้ไข</span>
                      </button>

                      <button
                        type="button"
                        disabled={isDrawing || participants.length <= 1}
                        onClick={() => handleDeleteEmployee(index, parsed.name)}
                        title={`ลบ ${parsed.name}`}
                        aria-label={`ลบ ${parsed.name}`}
                        className="rounded-lg p-1.5 text-white/55 transition hover:bg-rose-500/20 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}

            {filteredEntries.length > visibleEntries.length ? (
              <button
                type="button"
                onClick={() =>
                  setVisibleLimit((prev) => prev + LOAD_MORE_STEP)
                }
                className="w-full rounded-xl border border-white/12 bg-white/5 py-2 text-xs font-semibold text-[#D4C39A] transition hover:bg-white/10"
              >
                แสดงเพิ่มเติม ({(filteredEntries.length - visibleEntries.length).toLocaleString("th-TH")} คนที่เหลือ)
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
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
              placeholder={"6730063,พิมพ์กมล จุลบาท,\n6910002,ฉายกริช หุ่นจำลอง,Carpet Studio"}
              className="luxury-scroll min-h-[220px] flex-1 resize-none rounded-2xl border border-white/15 bg-[#191C2C]/85 p-3.5 font-mono text-xs leading-relaxed text-[#F1F1F3] placeholder-white/30 focus:border-[#B39F71] focus:outline-none disabled:opacity-50"
            />
          </div>

          <button
            type="button"
            disabled={isDrawing}
            onClick={handleApplyBulkDraft}
            className="w-full rounded-xl bg-gradient-to-r from-[#9E8B5F] via-[#D4C39A] to-[#B39F71] py-3 text-sm font-bold text-[#191C2C] shadow-lg transition hover:brightness-105 disabled:opacity-50"
          >
            บันทึกรายชื่อผู้มีสิทธิ์ทั้งหมด
          </button>
        </div>
      )}
    </div>
  );
}
