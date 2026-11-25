import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileJson,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useLottery } from "@/context/LotteryContext";
import type { Participant } from "@/types/lottery";

const PAGE_SIZE = 50;

export function ParticipantManager() {
  const {
    state,
    goldenBallSet,
    uploadParticipantsJson,
    toggleParticipantPresent,
    setAllParticipantsPresent,
    addParticipant,
    updateParticipant,
    deleteParticipant,
  } = useLottery();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "present" | "absent" | "won" | "disqualified"
  >("all");
  const [page, setPage] = useState(1);
  const [showSkipped, setShowSkipped] = useState(false);

  // Add form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newId, setNewId] = useState("");
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("");
  const [newPresent, setNewPresent] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Inline Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editId, setEditId] = useState("");
  const [editName, setEditName] = useState("");
  const [editDept, setEditDept] = useState("");
  const [editPresent, setEditPresent] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);

  const wonSet = useMemo(
    () => new Set(state.winners.map((w) => w.participantId)),
    [state.winners],
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const p of state.participants) {
      if (p.department) set.add(p.department);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "th"));
  }, [state.participants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.participants.filter((p) => {
      if (deptFilter !== "all" && p.department !== deptFilter) return false;
      if (statusFilter === "present" && !p.present) return false;
      if (statusFilter === "absent" && p.present) return false;
      if (statusFilter === "won" && !wonSet.has(p.id)) return false;
      if (statusFilter === "disqualified" && !p.disqualified) return false;

      if (q) {
        return (
          p.id.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.participants, deptFilter, statusFilter, wonSet, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const report = uploadParticipantsJson(reader.result);
        if (report.skippedCount > 0) {
          setShowSkipped(true);
        }
        setPage(1);
      }
    };
    reader.readAsText(file, "UTF-8");
    event.target.value = "";
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = addParticipant({
      id: newId,
      name: newName,
      department: newDept,
      present: newPresent,
    });
    if (!res.ok) {
      setFormError(res.error ?? "ไม่สามารถเพิ่มรายชื่อได้");
      return;
    }
    setFormError(null);
    setNewId("");
    setNewName("");
    setNewDept("");
    setNewPresent(true);
    setShowAddForm(false);
  };

  const startEdit = (p: Participant) => {
    setEditingId(p.id);
    setEditId(p.id);
    setEditName(p.name);
    setEditDept(p.department);
    setEditPresent(p.present);
    setEditError(null);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const res = updateParticipant(editingId, {
      id: editId,
      name: editName,
      department: editDept,
      present: editPresent,
    });
    if (!res.ok) {
      setEditError(res.error ?? "บันทึกไม่สำเร็จ");
      return;
    }
    setEditingId(null);
    setEditError(null);
  };

  const { loadReport } = state;

  return (
    <div className="space-y-4">
      {/* Load Validation Report Summary */}
      <div className="rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--wl-accent)]/20 text-[var(--wl-accent)]">
              <FileJson className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-thai text-base font-semibold text-[var(--wl-text)]">
                  โหลด {loadReport.loadedCount} คน, ข้าม {loadReport.skippedCount}{" "}
                  รายการ
                </span>
                <span className="rounded-full border border-[var(--wl-border-strong)] bg-[var(--wl-bg)]/70 px-2.5 py-0.5 text-[11px] font-medium text-[var(--wl-accent-light)]">
                  แหล่งข้อมูล:{" "}
                  {loadReport.source === "data.json"
                    ? "src/data/data.json"
                    : loadReport.source === "upload"
                      ? "อัปโหลด JSON"
                      : "data.sample.json (ตัวอย่าง)"}
                </span>
              </div>
              <p className="text-xs text-[var(--wl-text-muted)]">
                การแก้ไขในหน้านี้บันทึกใน localStorage (ไฟล์ data.json ต้นฉบับไม่ถูกเขียนทับ)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {loadReport.skippedCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSkipped(!showSkipped)}
                className="flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 [html[data-theme='light']_&]:text-amber-900"
              >
                <AlertCircle className="h-4 w-4" />
                <span>ดูรายการที่ข้าม ({loadReport.skippedCount})</span>
                {showSkipped ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="gold-metallic flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-[#1E1B18] shadow transition hover:brightness-110"
            >
              <Upload className="h-4 w-4" />
              <span>อัปโหลด JSON หน้างาน</span>
            </button>
          </div>
        </div>

        {/* Structure error banner */}
        {loadReport.structureError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200 [html[data-theme='light']_&]:text-rose-900">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadReport.structureError}</span>
          </div>
        )}

        {/* Skipped rows detail table */}
        {showSkipped && loadReport.skippedItems.length > 0 && (
          <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-amber-500/30 bg-[var(--wl-bg)]/80">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--wl-border)] bg-black/20 text-[var(--wl-text-muted)]">
                <tr>
                  <th className="px-3 py-2">แถวที่</th>
                  <th className="px-3 py-2">เหตุผลที่ข้าม</th>
                  <th className="px-3 py-2">ข้อมูลต้นฉบับ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wl-border)]/50">
                {loadReport.skippedItems.map((item, idx) => (
                  <tr key={`${item.rowNumber}-${idx}`}>
                    <td className="px-3 py-1.5 font-mono text-amber-300">
                      #{item.rowNumber}
                    </td>
                    <td className="px-3 py-1.5 font-medium text-rose-300 [html[data-theme='light']_&]:text-rose-700">
                      {item.reason}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-[11px] text-[var(--wl-text-muted)]">
                      {item.preview}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Toolbar: Search, Filters, Bulk Actions & Add */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-3.5">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--wl-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหารหัส, ชื่อ หรือแผนก..."
              className="w-full rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/80 py-2 pr-3 pl-9 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            aria-label="กรองตามแผนก"
            className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/80 px-3 py-2 text-xs text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          >
            <option value="all">ทุกแผนก ({departments.length})</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            aria-label="กรองตามสถานะ"
            className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/80 px-3 py-2 text-xs text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
          >
            <option value="all">ทุกสถานะ</option>
            <option value="present">มาร่วมงาน</option>
            <option value="absent">ไม่มาร่วมงาน</option>
            <option value="won">ได้รางวัลแล้ว</option>
            <option value="disqualified">ถูกตัดออก (สุ่มใหม่)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAllParticipantsPresent(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/70 px-3 py-2 text-xs font-medium text-[var(--wl-text)] hover:border-emerald-400/60 hover:text-emerald-300"
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>ติ๊กมาทั้งหมด</span>
          </button>
          <button
            type="button"
            onClick={() => setAllParticipantsPresent(false)}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/70 px-3 py-2 text-xs font-medium text-[var(--wl-text)] hover:border-rose-400/60 hover:text-rose-300"
          >
            <UserX className="h-3.5 w-3.5" />
            <span>ยกเลิกทั้งหมด</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddForm(!showAddForm);
              setFormError(null);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 px-3.5 py-2 text-xs font-semibold text-[var(--wl-accent-light)] hover:bg-[var(--wl-accent)] hover:text-[#1E1B18]"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มรายชื่อ</span>
          </button>
        </div>
      </div>

      {/* Add Participant Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-2xl border border-[var(--wl-accent)]/50 bg-[var(--wl-surface)] p-4 shadow-lg"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-thai text-sm font-semibold text-[var(--wl-accent-light)]">
              เพิ่มผู้ร่วมงานใหม่
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="รหัส (เว้นว่าง = สร้างอัตโนมัติ)"
              className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)] px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="ชื่อ-นามสกุล *"
              required
              className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)] px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
            <input
              type="text"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="แผนก (ไม่บังคับ)"
              className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)] px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--wl-text)]">
                <input
                  type="checkbox"
                  checked={newPresent}
                  onChange={(e) => setNewPresent(e.target.checked)}
                  className="h-4 w-4 accent-[#af9c71]"
                />
                <span>มาร่วมงาน</span>
              </label>
              <button
                type="submit"
                className="gold-metallic rounded-xl px-4 py-2 text-xs font-bold text-[#1E1B18]"
              >
                บันทึก
              </button>
            </div>
          </div>
          {formError && (
            <p className="mt-2 text-xs text-rose-400">{formError}</p>
          )}
        </form>
      )}

      {/* Participants Table */}
      <div className="overflow-hidden rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85">
        {editError && (
          <div className="border-b border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-300">
            {editError}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--wl-border)] bg-[var(--wl-bg)]/60 text-xs uppercase tracking-wider text-[var(--wl-text-muted)]">
              <tr>
                <th className="w-24 px-4 py-3 text-center">มาร่วมงาน</th>
                <th className="w-32 px-4 py-3">รหัส / เลขลูก</th>
                <th className="px-4 py-3">ชื่อ-นามสกุล</th>
                <th className="px-4 py-3">แผนก</th>
                <th className="w-36 px-4 py-3">สถานะ</th>
                <th className="w-28 px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--wl-border)]/50">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-[var(--wl-text-muted)]"
                  >
                    ไม่พบรายชื่อที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                pageItems.map((p) => {
                  const isEditing = editingId === p.id;
                  const hasWon = wonSet.has(p.id);
                  const isGold = goldenBallSet.has(p.id);

                  return (
                    <tr
                      key={p.id}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={isEditing ? editPresent : p.present}
                          onChange={() =>
                            isEditing
                              ? setEditPresent(!editPresent)
                              : toggleParticipantPresent(p.id)
                          }
                          aria-label={`สถานะมาร่วมงานของ ${p.name}`}
                          className="h-4 w-4 cursor-pointer accent-[#af9c71]"
                        />
                      </td>

                      <td className="px-4 py-2.5 font-mono text-xs">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editId}
                            onChange={(e) => setEditId(e.target.value)}
                            className="w-24 rounded border border-[var(--wl-accent)] bg-[var(--wl-bg)] px-2 py-1 text-xs"
                          />
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--wl-accent-light)]">
                            {p.id}
                            {isGold && (
                              <span title="ลูกบอลสีทอง">
                                <Sparkles className="h-3.5 w-3.5 text-[#F6D97A]" />
                              </span>
                            )}
                          </span>
                        )}
                      </td>

                      <td className="font-thai px-4 py-2.5 font-medium text-[var(--wl-text)]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded border border-[var(--wl-accent)] bg-[var(--wl-bg)] px-2 py-1 text-sm"
                          />
                        ) : (
                          p.name
                        )}
                      </td>

                      <td className="px-4 py-2.5 text-xs text-[var(--wl-text-muted)]">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDept}
                            onChange={(e) => setEditDept(e.target.value)}
                            className="w-full rounded border border-[var(--wl-accent)] bg-[var(--wl-bg)] px-2 py-1 text-xs"
                          />
                        ) : (
                          p.department || "—"
                        )}
                      </td>

                      <td className="px-4 py-2.5 text-xs">
                        {p.disqualified ? (
                          <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 font-medium text-rose-300 [html[data-theme='light']_&]:text-rose-700">
                            ถูกตัดออก (ไม่อยู่)
                          </span>
                        ) : hasWon ? (
                          <span className="rounded-full bg-[#C9A24D]/25 px-2.5 py-0.5 font-medium text-[#F5D984] [html[data-theme='light']_&]:text-amber-900">
                            ได้รางวัลแล้ว
                          </span>
                        ) : p.present ? (
                          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-medium text-emerald-300 [html[data-theme='light']_&]:text-emerald-800">
                            พร้อมสุ่ม
                          </span>
                        ) : (
                          <span className="rounded-full bg-zinc-500/20 px-2.5 py-0.5 font-medium text-[var(--wl-text-muted)]">
                            ไม่มาร่วมงาน
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-2.5 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={saveEdit}
                              title="บันทึก"
                              className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300 hover:bg-emerald-500/35"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditError(null);
                              }}
                              title="ยกเลิก"
                              className="rounded-lg bg-zinc-500/20 p-1.5 text-[var(--wl-text-muted)] hover:bg-zinc-500/35"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(p)}
                              title="แก้ไข"
                              className="rounded-lg p-1.5 text-[var(--wl-text-muted)] hover:bg-white/10 hover:text-[var(--wl-accent-light)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteParticipant(p.id)}
                              title="ลบ"
                              className="rounded-lg p-1.5 text-[var(--wl-text-muted)] hover:bg-rose-500/20 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between border-t border-[var(--wl-border)] bg-[var(--wl-bg)]/45 px-4 py-2.5 text-xs text-[var(--wl-text-muted)]">
          <span>
            แสดง {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} จาก{" "}
            {filtered.length} รายการ
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[var(--wl-border)] px-3 py-1 hover:border-[var(--wl-accent)] disabled:opacity-40"
            >
              ก่อนหน้า
            </button>
            <span className="px-2">
              หน้า {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[var(--wl-border)] px-3 py-1 hover:border-[var(--wl-accent)] disabled:opacity-40"
            >
              ถัดไป
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
