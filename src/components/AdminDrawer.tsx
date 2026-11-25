import { useState } from "react";
import {
  CloseIcon,
  HistoryIcon,
  SettingsIcon,
  UsersIcon,
} from "@/components/icons/Icons";
import { HistoryTab } from "@/components/admin/HistoryTab";
import { ParticipantsTab } from "@/components/admin/ParticipantsTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import type { DrawRecord, LuckyDrawSettings } from "@/types/luckyDraw";

type AdminTab = "settings" | "participants" | "history";

interface AdminDrawerProps {
  open: boolean;
  participants: readonly string[];
  history: readonly DrawRecord[];
  settings: LuckyDrawSettings;
  totalCount: number;
  remainingCount: number;
  totalWinnersCount: number;
  prizeAwardedCounts: Record<string, number>;
  isDrawing: boolean;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<LuckyDrawSettings>) => void;
  onAddPrizePreset: (name: string, quantity: number) => boolean;
  onUpdatePrizePreset: (
    index: number,
    newName: string,
    newQuantity: number,
  ) => boolean;
  onDeletePrizePreset: (index: number) => void;
  onSaveParticipants: (list: string[]) => void;
  onRequestResetSample: () => void;
  onRequestClearHistory: () => void;
  onExportCsv: () => void;
  onImportError: (message: string) => void;
}

export function AdminDrawer({
  open,
  participants,
  history,
  settings,
  totalCount,
  remainingCount,
  totalWinnersCount,
  prizeAwardedCounts,
  isDrawing,
  onClose,
  onUpdateSettings,
  onAddPrizePreset,
  onUpdatePrizePreset,
  onDeletePrizePreset,
  onSaveParticipants,
  onRequestResetSample,
  onRequestClearHistory,
  onExportCsv,
  onImportError,
}: AdminDrawerProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("settings");

  if (!open) {
    return null;
  }

  return (
    <div
      className="animate-fade-in fixed inset-0 z-40 flex justify-end bg-[#191C2C]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="แผงจัดการระบบสุ่มรางวัล"
      onClick={onClose}
    >
      <aside
        className="animate-slide-in-right flex h-full w-full max-w-lg flex-col border-l border-[#B39F71]/40 bg-[#24283D]/96 text-[#F1F1F3] shadow-[-24px_0_65px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#D4C39A] uppercase">
              Control Center
            </p>
            <h2 className="text-lg font-bold text-white">จัดการระบบสุ่มรางวัล</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-[#E0E0E3]/80 transition hover:bg-white/12 hover:text-white"
            aria-label="ปิดแผงจัดการระบบ"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-[#191C2C]/55 p-2">
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "settings"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <SettingsIcon className="h-4 w-4" />
            <span>ตั้งค่ารางวัล</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("participants")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "participants"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <UsersIcon className="h-4 w-4" />
            <span>รายชื่อ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "history"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <HistoryIcon className="h-4 w-4" />
            <span>ประวัติ ({history.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="luxury-scroll flex-1 overflow-y-auto p-6">
          {activeTab === "settings" ? (
            <SettingsTab
              settings={settings}
              totalCount={totalCount}
              remainingCount={remainingCount}
              totalWinnersCount={totalWinnersCount}
              prizeAwardedCounts={prizeAwardedCounts}
              isDrawing={isDrawing}
              onUpdateSettings={onUpdateSettings}
              onAddPrizePreset={onAddPrizePreset}
              onUpdatePrizePreset={onUpdatePrizePreset}
              onDeletePrizePreset={onDeletePrizePreset}
              onRequestClearHistory={onRequestClearHistory}
            />
          ) : activeTab === "participants" ? (
            <ParticipantsTab
              key={participants.length + (participants[0] ?? "")}
              participants={participants}
              isDrawing={isDrawing}
              onSaveParticipants={onSaveParticipants}
              onRequestResetSample={onRequestResetSample}
              onImportError={onImportError}
            />
          ) : (
            <HistoryTab history={history} onExportCsv={onExportCsv} />
          )}
        </div>
      </aside>
    </div>
  );
}
