import { memo, useState } from "react";
import {
  BrandCarpetEmblem,
  CameraResetIcon,
  ExitFullscreenIcon,
  FilterIcon,
  FullscreenIcon,
  HistoryIcon,
  SettingsIcon,
  TrophyIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from "@/components/icons/Icons";
import { COMPANY_NAME, EVENT_TITLE } from "@/constants/brand";

interface StageHudProps {
  prizeName: string;
  prizeRemaining: number | null;
  prizeTotal: number | null;
  remainingCount: number;
  totalCount: number;
  totalWinnersCount: number;
  selectedDepartmentCount: number;
  soundEnabled: boolean;
  isFullscreen: boolean;
  isDrawing: boolean;
  onToggleSound: () => void;
  onResetCamera: () => void;
  onToggleFullscreen: () => void;
  onOpenHistory: () => void;
  onOpenAdmin: () => void;
}

export const StageHud = memo(function StageHud({
  prizeName,
  prizeRemaining,
  prizeTotal,
  remainingCount,
  totalCount,
  totalWinnersCount,
  selectedDepartmentCount,
  soundEnabled,
  isFullscreen,
  isDrawing,
  onToggleSound,
  onResetCamera,
  onToggleFullscreen,
  onOpenHistory,
  onOpenAdmin,
}: StageHudProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const prizeExhausted = prizeRemaining !== null && prizeRemaining <= 0;

  const hintText = isDrawing
    ? "กำลังหมุนสุ่มรางวัล..."
    : prizeExhausted
      ? "รางวัลนี้แจกครบแล้ว — เปลี่ยนรางวัลหรือเพิ่มจำนวนในจัดการระบบ"
      : remainingCount === 0
        ? "ไม่มีผู้มีสิทธิ์คงเหลือ"
        : "ลากเพื่อหมุนดูตู้ 3 มิติ • คลิกที่ลูกบิดสีทองบนตู้ หรือกด Spacebar เพื่อเริ่มสุ่ม";

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Row: Left Brand + Prize Info | Right Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* Top-Left HUD */}
        <div className="pointer-events-auto flex max-w-xl items-center gap-3.5 rounded-2xl border border-[#B39F71]/35 bg-[#191C2C]/88 px-4 py-3 shadow-[0_18px_45px_rgba(0,0,0,0.42)] backdrop-blur-[2px]">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#B39F71]/45 bg-[#24283D]/95 p-1.5 shadow-inner">
            {logoFailed ? (
              <BrandCarpetEmblem className="h-full w-full" />
            ) : (
              <img
                src="/logo-tcm.png"
                alt={COMPANY_NAME}
                decoding="async"
                onError={() => setLogoFailed(true)}
                className="h-full w-full object-contain"
              />
            )}
          </div>

          <div className="min-w-0">
            <p className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#D4C39A] uppercase">
              {COMPANY_NAME}
            </p>
            <h1 className="truncate text-base font-bold tracking-wide text-white sm:text-lg">
              {EVENT_TITLE}
            </h1>

            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex max-w-[290px] items-center gap-1.5 rounded-full border border-[#B39F71]/45 bg-[#B39F71]/15 px-2.5 py-0.5 text-xs font-medium text-[#EFE6CE]">
                <TrophyIcon className="h-3.5 w-3.5 shrink-0 text-[#D4C39A]" />
                <span className="truncate">{prizeName}</span>
                {prizeTotal !== null && prizeRemaining !== null ? (
                  <span
                    className={`ml-0.5 shrink-0 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      prizeRemaining === 0
                        ? "bg-rose-500/30 text-rose-200"
                        : "bg-[#191C2C]/75 text-[#D4C39A]"
                    }`}
                  >
                    {prizeRemaining}/{prizeTotal}
                  </span>
                ) : null}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-xs font-medium text-[#F1F1F3]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    remainingCount > 0 ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                <span>
                  เหลือสิทธิ์{" "}
                  <strong className="font-semibold text-[#D4C39A]">
                    {remainingCount.toLocaleString("th-TH")}
                  </strong>{" "}
                  / {totalCount.toLocaleString("th-TH")} คน
                </span>
              </span>

              {selectedDepartmentCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D4C39A]/45 bg-[#363A55]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#EFE6CE]">
                  <FilterIcon className="h-3 w-3 text-[#D4C39A]" />
                  <span>กรอง {selectedDepartmentCount} แผนก</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Top-Right HUD */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-[#B39F71]/30 bg-[#191C2C]/88 p-2 shadow-[0_18px_45px_rgba(0,0,0,0.42)] backdrop-blur-[2px]">
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? "ปิดเสียงเอฟเฟกต์" : "เปิดเสียงเอฟเฟกต์"}
            aria-label={soundEnabled ? "ปิดเสียงเอฟเฟกต์" : "เปิดเสียงเอฟเฟกต์"}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
              soundEnabled
                ? "border-[#B39F71]/40 bg-[#B39F71]/15 text-[#EFE6CE] hover:bg-[#B39F71]/25"
                : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
            }`}
          >
            {soundEnabled ? (
              <VolumeOnIcon className="h-5 w-5" />
            ) : (
              <VolumeOffIcon className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            title="รีเซ็ตมุมกล้อง"
            aria-label="รีเซ็ตมุมกล้อง"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#F1F1F3] transition hover:border-[#B39F71]/40 hover:bg-white/12 hover:text-[#EFE6CE]"
          >
            <CameraResetIcon className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "ออกจากโหมดเต็มจอ" : "แสดงผลเต็มจอ"}
            aria-label={isFullscreen ? "ออกจากโหมดเต็มจอ" : "แสดงผลเต็มจอ"}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#F1F1F3] transition hover:border-[#B39F71]/40 hover:bg-white/12 hover:text-[#EFE6CE]"
          >
            {isFullscreen ? (
              <ExitFullscreenIcon className="h-5 w-5" />
            ) : (
              <FullscreenIcon className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            title="ดูประวัติการสุ่มรางวัล"
            aria-label="ดูประวัติการสุ่มรางวัล"
            className="flex h-10 items-center gap-2 rounded-xl border border-[#B39F71]/40 bg-[#24283D]/95 px-3.5 text-sm font-medium text-[#EFE6CE] transition hover:border-[#D4C39A]/60 hover:bg-[#363A55]"
          >
            <HistoryIcon className="h-4 w-4 shrink-0 text-[#D4C39A]" />
            <span className="hidden sm:inline">ประวัติการสุ่ม</span>
            <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-gradient-to-r from-[#B39F71] to-[#D4C39A] px-1.5 py-0.5 text-xs font-bold text-[#191C2C]">
              {totalWinnersCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#B39F71]/45 bg-[#363A55]/95 px-3.5 text-sm font-medium text-[#EFE6CE] transition hover:bg-[#474C6D]"
          >
            <SettingsIcon className="h-4 w-4 text-[#D4C39A]" />
            <span className="hidden sm:inline">จัดการระบบ</span>
          </button>
        </div>
      </div>

      {/* Minimal Bottom Hint */}
      <div className="flex justify-center">
        <p className="rounded-full border border-white/10 bg-[#191C2C]/75 px-4 py-1 text-center text-xs tracking-wide text-[#E0E0E3]/80">
          {hintText}
        </p>
      </div>
    </div>
  );
});
