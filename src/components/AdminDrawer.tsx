import { useState } from "react";
import {
  CloseIcon,
  HistoryIcon,
  SettingsIcon,
  SlidersIcon,
  UsersIcon,
} from "@/components/icons/Icons";
import { DrawControlTab } from "@/components/admin/DrawControlTab";
import { HistoryTab } from "@/components/admin/HistoryTab";
import { ParticipantsTab } from "@/components/admin/ParticipantsTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import type { DrawRecord, LuckyDrawSettings } from "@/types/luckyDraw";
import type { DepartmentStat } from "@/utils/participants";

type AdminTab = "settings" | "drawControl" | "participants" | "history";

interface AdminDrawerProps {
  open: boolean;
  participants: readonly string[];
  history: readonly DrawRecord[];
  excludedParticipants: readonly string[];
  departmentStats: readonly DepartmentStat[];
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
  onReorderPrizePreset: (fromIndex: number, toIndex: number) => void;
  onSelectNextPrize: () => void;
  onRequestUndoLastRound: () => void;
  onRerollWinner: (recordId: string, winnerIndex: number) => void;
  onRestoreExcluded: (raw: string) => void;
  onClearExcluded: () => void;
  onSaveParticipants: (list: string[], toastMessage?: string) => void;
  onRequestResetSample: () => void;
  onRequestClearHistory: () => void;
  onExportCsv: () => void;
  onImportError: (message: string) => void;
}

export function AdminDrawer({
  open,
  participants,
  history,
  excludedParticipants,
  departmentStats,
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
  onReorderPrizePreset,
  onSelectNextPrize,
  onRequestUndoLastRound,
  onRerollWinner,
  onRestoreExcluded,
  onClearExcluded,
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

        {/* 4-Tab Bar */}
        <div className="grid grid-cols-4 gap-1 border-b border-white/10 bg-[#191C2C]/55 p-2">
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === "settings"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <SettingsIcon className="h-3.5 w-3.5 shrink-0" />
            <span>รางวัล</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("drawControl")}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === "drawControl"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <SlidersIcon className="h-3.5 w-3.5 shrink-0" />
            <span>จัดการสุ่ม</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("participants")}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === "participants"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <UsersIcon className="h-3.5 w-3.5 shrink-0" />
            <span>รายชื่อ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition sm:text-xs ${
              activeTab === "history"
                ? "bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                : "text-[#E0E0E3]/80 hover:bg-white/8 hover:text-white"
            }`}
          >
            <HistoryIcon className="h-3.5 w-3.5 shrink-0" />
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
          ) : activeTab === "drawControl" ? (
            <DrawControlTab
              settings={settings}
              departmentStats={departmentStats}
              prizeAwardedCounts={prizeAwardedCounts}
              excludedParticipants={excludedParticipants}
              historyCount={history.length}
              isDrawing={isDrawing}
              onUpdateSettings={onUpdateSettings}
              onReorderPrizePreset={onReorderPrizePreset}
              onSelectNextPrize={onSelectNextPrize}
              onRequestUndoLastRound={onRequestUndoLastRound}
              onRestoreExcluded={onRestoreExcluded}
              onClearExcluded={onClearExcluded}
            />
          ) : activeTab === "participants" ? (
            <ParticipantsTab
              participants={participants}
              isDrawing={isDrawing}
              onSaveParticipants={onSaveParticipants}
              onRequestResetSample={onRequestResetSample}
              onImportError={onImportError}
            />
          ) : (
            <HistoryTab
              history={history}
              remainingCount={remainingCount}
              isDrawing={isDrawing}
              onExportCsv={onExportCsv}
              onRerollWinner={onRerollWinner}
              onRequestUndoLastRound={onRequestUndoLastRound}
            />
          )}
        </div>
      </aside>
    </div>
  );
}
