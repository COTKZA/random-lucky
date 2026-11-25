import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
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

  const [showAddForm, setShowAddForm] = useState(false);
  const [newId, setNewId] = useState("");
  const [newName, setNewName] = useState("");
  const [newDept, setNewDept] = useState("");
  const [newPresent, setNewPresent] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editId, setEditId] = useState("");
  const [editName, setEditName] = useState("");
  const [editDept, setEditDept] = useState("");
  const [editPresent, setEditPresent] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const wonSet = useMemo(
    () => new Set(state.winners.map((w) => w.participantId)),
    [state.winners],
  );

  const departments = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; count: number }>();
    for (const p of state.participants) {
      const clean = p.department.trim();
      if (!clean) continue;
      const key = clean
        .replace(/\s*&\s*/g, "&")
        .replace(/\s+/g, " ")
        .toLowerCase();
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, { key, label: clean, count: 1 });
      }
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.label.localeCompare(b.label, "th"),
    );
  }, [state.participants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.participants.filter((p) => {
      if (deptFilter !== "all") {
        const pKey = p.department
          .trim()
          .replace(/\s*&\s*/g, "&")
          .replace(/\s+/g, " ")
          .toLowerCase();
        if (pKey !== deptFilter) return false;
      }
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
      {/* Unified Data Source & Load Validation Bar */}
      <div className="border border-[var(--wl-border)] bg-[var(--wl-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="tabular-nums font-thai text-sm font-semibold text-[var(--wl-text)]">
                โหลด {loadReport.loadedCount} คน, ข้าม {loadReport.skippedCount} รายการ
              </span>
              <span className="h-3.5 w-px bg-[var(--wl-border-strong)]" />
              <span className="text-xs text-[var(--wl-text-muted)]">
                แหล่งข้อมูล:{" "}
                <strong className="font-medium text-[var(--wl-text)]">
                  {loadReport.source === "upload"
                    ? "ไฟล์ JSON ที่อัปโหลด"
                    : "รายชื่อพนักงาน CMT (src/data/data.json)"}
                </strong>
              </span>
            </div>
            <p className="text-xs text-[var(--wl-text-muted)]">
              การแก้ไขในหน้านี้เก็บใน localStorage ไฟล์ต้นฉบับ data.json ไม่ถูกเขียนทับ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {loadReport.skippedCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSkipped(!showSkipped)}
                className="flex cursor-pointer items-center gap-1.5 border border-amber-500/45 px-3 py-2 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/10 [html[data-theme='light']_&]:text-amber-800"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                <span>รายการที่ข้าม ({loadReport.skippedCount})</span>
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
              className="btn-atelier-primary flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>อัปโหลด JSON</span>
            </button>
          </div>
        </div>

        {loadReport.structureError && (
          <div className="flex items-center gap-2 border-t border-rose-500/40 bg-rose-500/10 px-5 py-2.5 text-xs font-medium text-rose-200 [html[data-theme='light']_&]:text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadReport.structureError}</span>
          </div>
        )}

        {showSkipped && loadReport.skippedItems.length > 0 && (
          <div className="max-h-56 overflow-y-auto border-t border-[var(--wl-border)] bg-[var(--wl-bg-secondary)]/55">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--wl-border)] text-[var(--wl-text-muted)]">
                <tr>
                  <th className="px-5 py-2 font-medium">แถวที่</th>
                  <th className="px-4 py-2 font-medium">เหตุผลที่ข้าม</th>
                  <th className="px-4 py-2 font-medium">ข้อมูลต้นฉบับ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wl-border)]">
                {loadReport.skippedItems.map((item, idx) => (
                  <tr key={`${item.rowNumber}-${idx}`}>
                    <td className="tabular-nums px-5 py-2 font-mono text-[var(--wl-accent-text)]">
                      #{item.rowNumber}
                    </td>
                    <td className="px-4 py-2 font-medium text-rose-300 [html[data-theme='light']_&]:text-rose-700">
                      {item.reason}
                    </td>
                    <td className="px-4 py-2 font-mono text-[11px] text-[var(--wl-text-muted)]">
                      {item.preview}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Participant Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="border border-[var(--wl-accent)] bg-[var(--wl-surface)] p-5"
        >
          <div className="mb-3.5 flex items-center justify-between">
            <h3 className="font-thai text-sm font-semibold text-[var(--wl-text)]">
              เพิ่มผู้ร่วมงานใหม่
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="รหัส (เว้นว่าง = อัตโนมัติ)"
              className="sm:col-span-3 border border-[var(--wl-border)] bg-[var(--wl-bg)]/55 px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="ชื่อ-นามสกุล *"
              required
              className="sm:col-span-4 border border-[var(--wl-border)] bg-[var(--wl-bg)]/55 px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
            <input
              type="text"
              list="cmt-departments-list"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="แผนก (เลือกหรือพิมพ์ใหม่)"
              className="sm:col-span-3 border border-[var(--wl-border)] bg-[var(--wl-bg)]/55 px-3 py-2 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
            <div className="sm:col-span-2 flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--wl-text)]">
                <input
                  type="checkbox"
                  checked={newPresent}
                  onChange={(e) => setNewPresent(e.target.checked)}
                  className="h-4 w-4 accent-[#af9c71]"
                />
                <span>มางาน</span>
              </label>
              <button
                type="submit"
                className="btn-atelier-primary cursor-pointer px-4 py-2 text-xs font-semibold"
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

      {/* Main Data Surface: Integrated Toolbar + Table + Pagination */}
      <div className="border border-[var(--wl-border)] bg-[var(--wl-surface)]">
        {/* Filter & Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--wl-border)] px-4 py-3">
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
                aria-label="ค้นหารายชื่อผู้ร่วมงาน"
                placeholder="ค้นหารหัส, ชื่อ หรือแผนก..."
                className="w-full border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 py-1.5 pr-9 pl-9 text-sm text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  aria-label="ล้างคำค้นหา"
                  className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
              aria-label="กรองตามแผนก"
              className="border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-3 py-1.5 text-xs text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)] [&>option]:bg-[var(--wl-surface)]"
            >
              <option value="all">ทุกแผนก ({departments.length})</option>
              {departments.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label} ({d.count})
                </option>
              ))}
            </select>
            <datalist id="cmt-departments-list">
              {departments.map((d) => (
                <option key={d.key} value={d.label} />
              ))}
            </datalist>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              aria-label="กรองตามสถานะ"
              className="border border-[var(--wl-border)] bg-[var(--wl-bg)]/50 px-3 py-1.5 text-xs text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)] [&>option]:bg-[var(--wl-surface)]"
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
              className="cursor-pointer border border-[var(--wl-border)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)]"
            >
              ติ๊กมาทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => setAllParticipantsPresent(false)}
              className="cursor-pointer border border-[var(--wl-border)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text-muted)] transition-colors hover:border-[var(--wl-border-strong)] hover:text-[var(--wl-text)]"
            >
              ยกเลิกทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(!showAddForm);
                setFormError(null);
              }}
              className="flex cursor-pointer items-center gap-1.5 border border-[var(--wl-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--wl-text)] transition-colors hover:bg-[var(--wl-accent)] hover:text-[#1f2235]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>เพิ่มรายชื่อ</span>
            </button>
          </div>
        </div>

        {editError && (
          <div className="border-b border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-300 [html[data-theme='light']_&]:text-rose-700">
            {editError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--wl-border)] bg-[var(--wl-bg-secondary)]/55 text-xs font-medium text-[var(--wl-text-muted)]">
              <tr>
                <th className="w-24 px-4 py-3 text-center">มาร่วมงาน</th>
                <th className="w-32 px-4 py-3">รหัส</th>
                <th className="px-4 py-3">ชื่อ-นามสกุล</th>
                <th className="px-4 py-3">แผนก</th>
                <th className="w-40 px-4 py-3">สถานะ</th>
                <th className="w-24 px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--wl-border)]">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-[var(--wl-text-muted)]"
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
                      className="transition-colors hover:bg-[var(--wl-accent)]/[0.06]"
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

                      <td className="tabular-nums px-4 py-2.5 font-mono text-xs">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="แก้ไขรหัสพนักงาน"
                            value={editId}
                            onChange={(e) => setEditId(e.target.value)}
                            className="w-24 border border-[var(--wl-accent)] bg-[var(--wl-bg)] px-2 py-1 text-xs text-[var(--wl-text)] outline-none"
                          />
                        ) : (
                          <span className="inline-flex items-center gap-2 font-medium text-[var(--wl-text)]">
                            {p.id}
                            {isGold && (
                              <span
                                title="ลูกบอลสีทอง"
                                className="h-2 w-2 rounded-full bg-[#af9c71]"
                              />
                            )}
                          </span>
                        )}
                      </td>

                      <td className="font-thai px-4 py-2.5 font-medium text-[var(--wl-text)]">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="แก้ไขชื่อ-นามสกุล"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full border border-[var(--wl-accent)] bg-[var(--wl-bg)] px-2 py-1 text-sm text-[var(--wl-text)] outline-none"
                          />
                        ) : (
                          p.name
                        )}
                      </td>

                      <td className="px-4 py-2.5 text-xs text-[var(--wl-text-muted)]">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="แก้ไขแผนก"
                            list="cmt-departments-list"
                            value={editDept}
                            onChange={(e) => setEditDept(e.target.value)}
                            className="w-full border border-[var(--wl-accent)] bg-[var(--wl-bg)] px-2 py-1 text-xs text-[var(--wl-text)] outline-none"
                          />
                        ) : (
                          p.department || "—"
                        )}
                      </td>

                      <td className="px-4 py-2.5 text-xs">
                        {p.disqualified ? (
                          <span className="inline-flex items-center gap-2 text-rose-300 [html[data-theme='light']_&]:text-rose-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                            ถูกตัดออก (ไม่อยู่)
                          </span>
                        ) : hasWon ? (
                          <span className="inline-flex items-center gap-2 text-[var(--wl-accent-text)]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#af9c71]" />
                            ได้รางวัลแล้ว
                          </span>
                        ) : p.present ? (
                          <span className="inline-flex items-center gap-2 text-emerald-300 [html[data-theme='light']_&]:text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            พร้อมสุ่ม
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-[var(--wl-text-muted)]">
                            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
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
                              aria-label="บันทึกการแก้ไข"
                              className="cursor-pointer p-2 text-emerald-400 hover:bg-emerald-500/15 [html[data-theme='light']_&]:text-emerald-700"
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
                              aria-label="ยกเลิกการแก้ไข"
                              className="cursor-pointer p-2 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteParticipant(p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="cursor-pointer bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer border border-[var(--wl-border)] px-2 py-1 text-[11px] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                startEdit(p);
                              }}
                              title="แก้ไข"
                              aria-label={`แก้ไขข้อมูลของ ${p.name}`}
                              className="cursor-pointer p-2 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              title="ลบ"
                              aria-label={`ลบรายชื่อ ${p.name}`}
                              className="cursor-pointer p-2 text-[var(--wl-text-muted)] hover:text-rose-400"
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
        <div className="flex items-center justify-between border-t border-[var(--wl-border)] px-4 py-3 text-xs text-[var(--wl-text-muted)]">
          <span className="tabular-nums">
            แสดง {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} จาก{" "}
            {filtered.length} รายการ
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="cursor-pointer border border-[var(--wl-border)] px-3 py-1 text-[var(--wl-text)] hover:border-[var(--wl-accent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ก่อนหน้า
            </button>
            <span className="tabular-nums px-1.5">
              หน้า {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="cursor-pointer border border-[var(--wl-border)] px-3 py-1 text-[var(--wl-text)] hover:border-[var(--wl-accent)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ถัดไป
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
