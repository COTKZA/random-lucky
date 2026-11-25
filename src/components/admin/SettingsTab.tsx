import { useState } from "react";
import { BACKGROUND_THEME_OPTIONS } from "@/constants/brand";
import type { BackgroundTheme, LuckyDrawSettings } from "@/types/luckyDraw";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons/Icons";

interface SettingsTabProps {
  settings: LuckyDrawSettings;
  totalCount: number;
  remainingCount: number;
  totalWinnersCount: number;
  prizeAwardedCounts: Record<string, number>;
  isDrawing: boolean;
  onUpdateSettings: (partial: Partial<LuckyDrawSettings>) => void;
  onAddPrizePreset: (name: string, quantity: number) => boolean;
  onUpdatePrizePreset: (
    index: number,
    newName: string,
    newQuantity: number,
  ) => boolean;
  onDeletePrizePreset: (index: number) => void;
  onRequestClearHistory: () => void;
}

export function SettingsTab({
  settings,
  totalCount,
  remainingCount,
  totalWinnersCount,
  prizeAwardedCounts,
  isDrawing,
  onUpdateSettings,
  onAddPrizePreset,
  onUpdatePrizePreset,
  onDeletePrizePreset,
  onRequestClearHistory,
}: SettingsTabProps) {
  const [newPrizeInput, setNewPrizeInput] = useState("");
  const [newPrizeQty, setNewPrizeQty] = useState("1");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [editingQtyDraft, setEditingQtyDraft] = useState("1");

  const handleAddSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isDrawing) return;
    const qty = Number(newPrizeQty);
    if (onAddPrizePreset(newPrizeInput, qty)) {
      setNewPrizeInput("");
      setNewPrizeQty("1");
    }
  };

  const handleStartEdit = (
    index: number,
    currentName: string,
    currentQty: number,
  ) => {
    setEditingIndex(index);
    setEditingDraft(currentName);
    setEditingQtyDraft(String(currentQty));
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditingDraft("");
    setEditingQtyDraft("1");
  };

  const handleSaveEdit = (index: number) => {
    const qty = Number(editingQtyDraft);
    if (onUpdatePrizePreset(index, editingDraft, qty)) {
      setEditingIndex(null);
      setEditingDraft("");
      setEditingQtyDraft("1");
    }
  };

  const canDeletePreset = settings.prizePresets.length > 1;

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-white/10 bg-[#191C2C]/70 p-3.5 text-center">
          <p className="text-xs text-[#E0E0E3]/65">รายชื่อทั้งหมด</p>
          <p className="mt-1 text-xl font-bold text-white">
            {totalCount.toLocaleString("th-TH")}
          </p>
        </div>
        <div className="rounded-2xl border border-[#B39F71]/35 bg-[#191C2C]/70 p-3.5 text-center">
          <p className="text-xs text-[#D4C39A]">เหลือสิทธิ์</p>
          <p className="mt-1 text-xl font-bold text-[#EFE6CE]">
            {remainingCount.toLocaleString("th-TH")}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-400/25 bg-[#191C2C]/70 p-3.5 text-center">
          <p className="text-xs text-emerald-300/80">ได้รางวัลแล้ว</p>
          <p className="mt-1 text-xl font-bold text-emerald-200">
            {totalWinnersCount.toLocaleString("th-TH")}
          </p>
        </div>
      </div>

      {/* Active Prize Name Input */}
      <div>
        <label
          htmlFor="admin-prize-name"
          className="block text-sm font-semibold text-[#EFE6CE]"
        >
          ชื่อรางวัลประจำรอบ (แสดงบนหน้าจอและตู้ 3 มิติ)
        </label>
        <input
          id="admin-prize-name"
          type="text"
          value={settings.prizeName}
          disabled={isDrawing}
          onChange={(e) => onUpdateSettings({ prizeName: e.target.value })}
          placeholder="ระบุชื่อรางวัล..."
          className="mt-2 w-full rounded-xl border border-white/15 bg-[#191C2C]/85 px-4 py-2.5 text-sm text-white placeholder-white/40 transition focus:border-[#B39F71] focus:outline-none disabled:opacity-50"
        />
      </div>

      {/* Editable & Addable Prize Presets with Quantity */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#EFE6CE]">
            รายการรางวัลและจำนวน ({settings.prizePresets.length} รายการ)
          </span>
          <span className="text-[11px] text-[#E0E0E3]/60">
            คลิกเพื่อเลือก • แก้ไขจำนวนได้
          </span>
        </div>

        <div className="mt-2 space-y-2">
          {settings.prizePresets.map((preset, index) => {
            const isEditing = editingIndex === index;
            const active = settings.prizeName === preset.name;
            const awarded = prizeAwardedCounts[preset.name] ?? 0;
            const remaining = Math.max(0, preset.quantity - awarded);

            if (isEditing) {
              return (
                <div
                  key={`edit-${index}`}
                  className="flex items-center gap-1.5 rounded-xl border border-[#D4C39A]/70 bg-[#191C2C]/90 p-1.5"
                >
                  <input
                    type="text"
                    value={editingDraft}
                    autoFocus
                    disabled={isDrawing}
                    onChange={(e) => setEditingDraft(e.target.value)}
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
                    placeholder="ชื่อรางวัล..."
                    className="min-w-0 flex-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-white placeholder-white/40 focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={editingQtyDraft}
                    disabled={isDrawing}
                    aria-label="จำนวนรางวัล"
                    onChange={(e) => setEditingQtyDraft(e.target.value)}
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
                    className="w-16 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-center text-xs font-semibold text-[#EFE6CE] focus:border-[#B39F71] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isDrawing}
                    onClick={() => handleSaveEdit(index)}
                    title="บันทึกการแก้ไข"
                    aria-label="บันทึกการแก้ไข"
                    className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300 transition hover:bg-emerald-500/35 disabled:opacity-40"
                  >
                    <CheckIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    title="ยกเลิกการแก้ไข"
                    aria-label="ยกเลิกการแก้ไข"
                    className="rounded-lg bg-white/8 p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={`${index}-${preset.name}`}
                className={`flex items-center gap-1.5 rounded-xl border p-1 transition ${active
                    ? "border-[#D4C39A] bg-[#B39F71]/22"
                    : "border-white/10 bg-white/5 hover:border-[#B39F71]/40"
                  }`}
              >
                <button
                  type="button"
                  disabled={isDrawing}
                  onClick={() => onUpdateSettings({ prizeName: preset.name })}
                  className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${active
                      ? "font-semibold text-[#EFE6CE]"
                      : "text-[#E0E0E3]/85 hover:text-white"
                    } disabled:opacity-50`}
                >
                  <span className="truncate">{preset.name}</span>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${remaining === 0
                        ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                        : "border-[#B39F71]/45 bg-[#191C2C]/75 text-[#D4C39A]"
                      }`}
                  >
                    {remaining === 0
                      ? `ครบแล้ว ${awarded}/${preset.quantity}`
                      : `เหลือ ${remaining}/${preset.quantity}`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isDrawing}
                  onClick={() =>
                    handleStartEdit(index, preset.name, preset.quantity)
                  }
                  title="แก้ไขชื่อและจำนวนรางวัล"
                  aria-label={`แก้ไข ${preset.name}`}
                  className="rounded-lg p-1.5 text-[#E0E0E3]/65 transition hover:bg-white/10 hover:text-[#EFE6CE] disabled:opacity-40"
                >
                  <EditIcon className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  disabled={isDrawing || !canDeletePreset}
                  onClick={() => onDeletePrizePreset(index)}
                  title={
                    canDeletePreset
                      ? "ลบรางวัลนี้"
                      : "ต้องมีรายการรางวัลอย่างน้อย 1 รายการ"
                  }
                  aria-label={`ลบ ${preset.name}`}
                  className="rounded-lg p-1.5 text-[#E0E0E3]/65 transition hover:bg-rose-500/20 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Add New Prize Form */}
        <form onSubmit={handleAddSubmit} className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={newPrizeInput}
            disabled={isDrawing}
            onChange={(e) => setNewPrizeInput(e.target.value)}
            placeholder="เพิ่มชื่อรางวัลใหม่..."
            className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#191C2C]/85 px-3.5 py-2 text-xs text-white placeholder-white/40 transition focus:border-[#B39F71] focus:outline-none disabled:opacity-50"
          />
          <input
            type="number"
            min={1}
            max={9999}
            value={newPrizeQty}
            disabled={isDrawing}
            aria-label="จำนวนรางวัลใหม่"
            title="จำนวนรางวัล"
            onChange={(e) => setNewPrizeQty(e.target.value)}
            className="w-16 shrink-0 rounded-xl border border-white/15 bg-[#191C2C]/85 px-2 py-2 text-center text-xs font-semibold text-[#EFE6CE] transition focus:border-[#B39F71] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isDrawing || newPrizeInput.trim().length === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#B39F71] to-[#D4C39A] px-3.5 py-2 text-xs font-bold text-[#191C2C] shadow transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>เพิ่ม</span>
          </button>
        </form>
      </div>



      {/* Stage Background Theme Switcher */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#EFE6CE]">
            ธีมพื้นหลังเวทีคริสต์มาส
          </span>
          <span className="text-[11px] text-[#E0E0E3]/60">
            เปลี่ยนได้ทันที
          </span>
        </div>

        <div className="mt-2 space-y-2">
          {BACKGROUND_THEME_OPTIONS.map((option) => {
            const active = settings.backgroundTheme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={isDrawing}
                onClick={() =>
                  onUpdateSettings({
                    backgroundTheme: option.value as BackgroundTheme,
                  })
                }
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-[#D4C39A] bg-[#B39F71]/22 shadow"
                    : "border-white/12 bg-white/5 hover:border-[#B39F71]/45 hover:bg-white/8"
                } disabled:opacity-50`}
              >
                <span
                  aria-hidden="true"
                  className="h-9 w-11 shrink-0 rounded-lg border border-white/20 shadow-inner"
                  style={{
                    background: `linear-gradient(135deg, ${option.previewColors[0]} 0%, ${option.previewColors[1]} 55%, ${option.previewColors[2]} 100%)`,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-xs font-semibold ${
                      active ? "text-[#EFE6CE]" : "text-white"
                    }`}
                  >
                    {option.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-[#E0E0E3]/65">
                    {option.description}
                  </span>
                </span>
                {active ? (
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C]">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* No-Repeat Toggle */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-[#191C2C]/70 p-4">
        <div>
          <p className="text-sm font-semibold text-white">
            โหมดไม่สุ่มซ้ำ (No Repeat)
          </p>
          <p className="mt-0.5 text-xs text-[#E0E0E3]/70">
            ตัดรายชื่อผู้ที่ได้รับรางวัลแล้วออกจากการสุ่มรอบถัดไปอัตโนมัติ
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={settings.noRepeat}
          disabled={isDrawing}
          onClick={() => onUpdateSettings({ noRepeat: !settings.noRepeat })}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${settings.noRepeat ? "bg-[#B39F71]" : "bg-white/20"
            } disabled:opacity-50`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${settings.noRepeat ? "translate-x-6" : "translate-x-1"
              }`}
          />
        </button>
      </div>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-rose-400/25 bg-rose-950/20 p-4">
        <p className="text-sm font-semibold text-rose-200">
          จัดการประวัติการสุ่ม
        </p>
        <p className="mt-1 text-xs text-rose-200/70">
          การล้างประวัติจะคืนสิทธิ์ผู้ได้รับรางวัลทั้งหมดกลับเข้าสู่ตู้กาชาปอง
        </p>
        <button
          type="button"
          disabled={isDrawing || totalWinnersCount === 0}
          onClick={onRequestClearHistory}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-rose-600/20 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-600/35 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <TrashIcon className="h-4 w-4" />
          <span>ล้างประวัติการสุ่มทั้งหมด</span>
        </button>
      </div>
    </div>
  );
}
