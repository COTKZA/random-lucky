import { useMemo, useState } from "react";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  FastForwardIcon,
  FilterIcon,
  RefreshIcon,
  TimerIcon,
  UndoIcon,
} from "@/components/icons/Icons";
import {
  ANIMATION_SPEED_OPTIONS,
  CLAIM_TIMER_PRESET_SECONDS,
  DRAW_COUNT_OPTIONS,
  SHAKE_COUNT_OPTIONS,
} from "@/constants/brand";
import type {
  AnimationSpeed,
  CapsuleShakeCount,
  LuckyDrawSettings,
} from "@/types/luckyDraw";
import { parseParticipant, type DepartmentStat } from "@/utils/participants";

interface DrawControlTabProps {
  settings: LuckyDrawSettings;
  departmentStats: readonly DepartmentStat[];
  prizeAwardedCounts: Record<string, number>;
  excludedParticipants: readonly string[];
  historyCount: number;
  isDrawing: boolean;
  onUpdateSettings: (partial: Partial<LuckyDrawSettings>) => void;
  onReorderPrizePreset: (fromIndex: number, toIndex: number) => void;
  onSelectNextPrize: () => void;
  onRequestUndoLastRound: () => void;
  onRestoreExcluded: (raw: string) => void;
  onClearExcluded: () => void;
}

export function DrawControlTab({
  settings,
  departmentStats,
  prizeAwardedCounts,
  excludedParticipants,
  historyCount,
  isDrawing,
  onUpdateSettings,
  onReorderPrizePreset,
  onSelectNextPrize,
  onRequestUndoLastRound,
  onRestoreExcluded,
  onClearExcluded,
}: DrawControlTabProps) {
  const [customDrawInput, setCustomDrawInput] = useState(
    String(settings.drawCount),
  );
  const [customClaimTimerInput, setCustomClaimTimerInput] = useState(
    String(settings.claimTimerSeconds),
  );

  const selectedDeptSet = useMemo(
    () => new Set(settings.selectedDepartments),
    [settings.selectedDepartments],
  );

  const parsedExcluded = useMemo(
    () =>
      excludedParticipants.map((raw) => ({
        raw,
        parsed: parseParticipant(raw),
      })),
    [excludedParticipants],
  );

  const handleApplyCustomDrawCount = (valueStr: string) => {
    setCustomDrawInput(valueStr);
    const parsed = Number(valueStr);
    if (Number.isFinite(parsed) && parsed >= 1) {
      const clamped = Math.min(50, Math.floor(parsed));
      onUpdateSettings({ drawCount: clamped });
    }
  };

  const handleApplyCustomClaimTimer = (valueStr: string) => {
    setCustomClaimTimerInput(valueStr);
    const parsed = Number(valueStr);
    if (Number.isFinite(parsed) && parsed >= 5) {
      const clamped = Math.min(300, Math.floor(parsed));
      onUpdateSettings({ claimTimerSeconds: clamped });
    }
  };

  const handleToggleDepartment = (deptName: string) => {
    if (selectedDeptSet.has(deptName)) {
      onUpdateSettings({
        selectedDepartments: settings.selectedDepartments.filter(
          (d) => d !== deptName,
        ),
      });
    } else {
      onUpdateSettings({
        selectedDepartments: [...settings.selectedDepartments, deptName],
      });
    }
  };

  const isFilteringDepartments = settings.selectedDepartments.length > 0;

  return (
    <div className="space-y-5">
      {/* Animation Speed & Capsule Shake */}
      <div className="space-y-3 rounded-2xl border border-[#B39F71]/30 bg-[#191C2C]/70 p-4">
        <p className="text-sm font-semibold text-[#EFE6CE]">
          ความเร็วและจังหวะเปิดลูกบอล 3 มิติ
        </p>

        <div>
          <span className="block text-xs text-[#E0E0E3]/70">
            ความเร็วแอนิเมชันการหมุนสุ่ม
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {ANIMATION_SPEED_OPTIONS.map((opt) => {
              const active = settings.animationSpeed === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isDrawing}
                  onClick={() =>
                    onUpdateSettings({
                      animationSpeed: opt.value as AnimationSpeed,
                    })
                  }
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    active
                      ? "border-[#D4C39A] bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                      : "border-white/12 bg-white/5 text-[#E0E0E3] hover:bg-white/10"
                  } disabled:opacity-50`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs text-[#E0E0E3]/70">
            จำนวนครั้งเขย่าลูกบอลทองก่อนแตกเปิด
          </span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {SHAKE_COUNT_OPTIONS.map((count: CapsuleShakeCount) => {
              const active = settings.capsuleShakeCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={isDrawing}
                  onClick={() =>
                    onUpdateSettings({ capsuleShakeCount: count })
                  }
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    active
                      ? "border-[#D4C39A] bg-gradient-to-r from-[#B39F71] to-[#D4C39A] text-[#191C2C] shadow"
                      : "border-white/12 bg-white/5 text-[#E0E0E3] hover:bg-white/10"
                  } disabled:opacity-50`}
                >
                  {count === 0 ? "ไม่เขย่า (0)" : `เขย่า ${count} ครั้ง`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Custom Draw Count + Quick Actions (Next Prize / Undo Round) */}
      <div className="space-y-3 rounded-2xl border border-white/12 bg-[#191C2C]/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[#EFE6CE]">
            จำนวนสุ่มต่อครั้ง (1–50 คน)
          </span>
          <input
            type="number"
            min={1}
            max={50}
            value={customDrawInput}
            disabled={isDrawing}
            aria-label="จำนวนสุ่มต่อครั้ง"
            onChange={(e) => handleApplyCustomDrawCount(e.target.value)}
            onBlur={() => setCustomDrawInput(String(settings.drawCount))}
            className="w-20 rounded-lg border border-[#B39F71]/45 bg-[#24283D] px-2.5 py-1 text-center text-xs font-bold text-[#EFE6CE] focus:border-[#D4C39A] focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {DRAW_COUNT_OPTIONS.map((count) => {
            const active = settings.drawCount === count;
            return (
              <button
                key={count}
                type="button"
                disabled={isDrawing}
                onClick={() => {
                  setCustomDrawInput(String(count));
                  onUpdateSettings({ drawCount: count });
                }}
                className={`rounded-xl border py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-[#D4C39A] bg-[#B39F71]/25 text-[#EFE6CE]"
                    : "border-white/10 bg-white/5 text-[#E0E0E3]/80 hover:bg-white/10"
                } disabled:opacity-50`}
              >
                {count} คน
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={isDrawing}
            onClick={onSelectNextPrize}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#B39F71]/40 bg-[#B39F71]/15 px-3 py-2 text-xs font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/25 disabled:opacity-45"
          >
            <FastForwardIcon className="h-3.5 w-3.5" />
            <span>ไปรางวัลถัดไป</span>
          </button>

          <button
            type="button"
            disabled={isDrawing || historyCount === 0}
            onClick={onRequestUndoLastRound}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UndoIcon className="h-3.5 w-3.5" />
            <span>ย้อนกลับรอบล่าสุด</span>
          </button>
        </div>
      </div>

      {/* Prize Queue & Auto-Advance */}
      <div className="space-y-3 rounded-2xl border border-white/12 bg-[#191C2C]/70 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              คิวลำดับรางวัลอัตโนมัติ
            </p>
            <p className="mt-0.5 text-[11px] text-[#E0E0E3]/65">
              เลื่อนไปรางวัลถัดไปในคิวทันทีเมื่อรางวัลปัจจุบันแจกครบ
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoAdvancePrize}
            disabled={isDrawing}
            onClick={() =>
              onUpdateSettings({
                autoAdvancePrize: !settings.autoAdvancePrize,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
              settings.autoAdvancePrize ? "bg-[#B39F71]" : "bg-white/20"
            } disabled:opacity-50`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                settings.autoAdvancePrize ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="space-y-1.5">
          {settings.prizePresets.map((preset, index) => {
            const active = settings.prizeName.trim() === preset.name;
            const awarded = prizeAwardedCounts[preset.name] ?? 0;
            const remaining = Math.max(0, preset.quantity - awarded);

            return (
              <div
                key={`queue-${index}-${preset.name}`}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${
                  active
                    ? "border-[#D4C39A] bg-[#B39F71]/18 text-[#EFE6CE]"
                    : "border-white/10 bg-white/5 text-[#E0E0E3]/80"
                }`}
              >
                <span className="w-4 shrink-0 text-center font-mono text-[11px] text-[#D4C39A]">
                  {index + 1}.
                </span>
                <button
                  type="button"
                  disabled={isDrawing}
                  onClick={() => onUpdateSettings({ prizeName: preset.name })}
                  className="min-w-0 flex-1 truncate text-left font-medium hover:text-white"
                >
                  {preset.name}
                </button>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    remaining === 0
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-[#191C2C]/80 text-[#D4C39A]"
                  }`}
                >
                  {remaining}/{preset.quantity}
                </span>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={isDrawing || index === 0}
                    onClick={() => onReorderPrizePreset(index, index - 1)}
                    aria-label={`เลื่อน ${preset.name} ขึ้น`}
                    className="rounded p-1 text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ChevronUpIcon className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      isDrawing || index === settings.prizePresets.length - 1
                    }
                    onClick={() => onReorderPrizePreset(index, index + 1)}
                    aria-label={`เลื่อน ${preset.name} ลง`}
                    className="rounded p-1 text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ChevronDownIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Department Filter */}
      <div className="space-y-3 rounded-2xl border border-white/12 bg-[#191C2C]/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FilterIcon className="h-4 w-4 text-[#D4C39A]" />
            <span className="text-sm font-semibold text-[#EFE6CE]">
              กรองสุ่มตามแผนก
            </span>
          </div>
          {isFilteringDepartments ? (
            <button
              type="button"
              disabled={isDrawing}
              onClick={() => onUpdateSettings({ selectedDepartments: [] })}
              className="rounded-lg border border-[#B39F71]/40 bg-[#B39F71]/15 px-2.5 py-1 text-[11px] font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/30"
            >
              รีเซ็ต (ทุกแผนก)
            </button>
          ) : (
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              สุ่มทุกแผนก
            </span>
          )}
        </div>

        <div className="luxury-scroll max-h-52 space-y-1 overflow-y-auto pr-1">
          {departmentStats.map((dept) => {
            const checked = selectedDeptSet.has(dept.name);
            return (
              <label
                key={dept.name}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                  checked
                    ? "border-[#D4C39A]/70 bg-[#B39F71]/18 text-white"
                    : "border-white/8 bg-white/4 text-[#E0E0E3]/80 hover:border-white/20"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isDrawing}
                    onChange={() => handleToggleDepartment(dept.name)}
                    className="h-3.5 w-3.5 rounded accent-[#B39F71]"
                  />
                  <span className="truncate">{dept.name}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[#D4C39A]">
                  {dept.eligible}/{dept.total}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Winner Claim Countdown Timer Settings */}
      <div className="space-y-3 rounded-2xl border border-white/12 bg-[#191C2C]/70 p-4">
        <div className="flex items-center gap-2">
          <TimerIcon className="h-4 w-4 text-[#D4C39A]" />
          <span className="text-sm font-semibold text-[#EFE6CE]">
            จับเวลารายงานตัวผู้โชคดี
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-white">
              แสดงตัวจับเวลารายงานตัวในหน้าผลรางวัล
            </p>
            <p className="mt-0.5 text-[11px] text-[#E0E0E3]/65">
              นับถอยหลังให้ผู้โชคดีมารายงานตัวรับรางวัลก่อนกดสุ่มแทน
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.claimTimerEnabled}
            disabled={isDrawing}
            onClick={() =>
              onUpdateSettings({
                claimTimerEnabled: !settings.claimTimerEnabled,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
              settings.claimTimerEnabled ? "bg-[#B39F71]" : "bg-white/20"
            } disabled:opacity-50`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                settings.claimTimerEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-white">
              เริ่มจับเวลาอัตโนมัติเมื่อได้ผู้โชคดี
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.claimTimerAutoStart}
            disabled={isDrawing || !settings.claimTimerEnabled}
            onClick={() =>
              onUpdateSettings({
                claimTimerAutoStart: !settings.claimTimerAutoStart,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
              settings.claimTimerAutoStart ? "bg-[#B39F71]" : "bg-white/20"
            } disabled:opacity-50`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                settings.claimTimerAutoStart ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-white">
              สุ่มใหม่อัตโนมัติทันทีเมื่อหมดเวลา
            </p>
            <p className="mt-0.5 text-[11px] text-[#E0E0E3]/65">
              หากผู้โชคดีมารายงานตัวไม่ทันเวลา ระบบจะสละสิทธิ์และสุ่มใหม่ทันที
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.claimTimerAutoRedraw}
            disabled={isDrawing || !settings.claimTimerEnabled}
            onClick={() =>
              onUpdateSettings({
                claimTimerAutoRedraw: !settings.claimTimerAutoRedraw,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
              settings.claimTimerAutoRedraw ? "bg-[#B39F71]" : "bg-white/20"
            } disabled:opacity-50`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                settings.claimTimerAutoRedraw
                  ? "translate-x-6"
                  : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs text-[#E0E0E3]/75">
            ระยะเวลารายงานตัว (5–300 วินาที)
          </span>
          <input
            type="number"
            min={5}
            max={300}
            value={customClaimTimerInput}
            disabled={isDrawing || !settings.claimTimerEnabled}
            aria-label="ระยะเวลารายงานตัวเป็นวินาที"
            onChange={(e) => handleApplyCustomClaimTimer(e.target.value)}
            onBlur={() =>
              setCustomClaimTimerInput(String(settings.claimTimerSeconds))
            }
            className="w-20 rounded-lg border border-[#B39F71]/45 bg-[#24283D] px-2.5 py-1 text-center text-xs font-bold text-[#EFE6CE] focus:border-[#D4C39A] focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {CLAIM_TIMER_PRESET_SECONDS.map((sec) => {
            const active = settings.claimTimerSeconds === sec;
            return (
              <button
                key={sec}
                type="button"
                disabled={isDrawing || !settings.claimTimerEnabled}
                onClick={() => {
                  setCustomClaimTimerInput(String(sec));
                  onUpdateSettings({ claimTimerSeconds: sec });
                }}
                className={`rounded-xl border py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? "border-[#D4C39A] bg-[#B39F71]/25 text-[#EFE6CE]"
                    : "border-white/10 bg-white/5 text-[#E0E0E3]/80 hover:bg-white/10"
                } disabled:opacity-45`}
              >
                {sec} วิ
              </button>
            );
          })}
        </div>
      </div>

      {/* Excluded / Absent Winners Pool */}
      <div className="space-y-2.5 rounded-2xl border border-white/12 bg-[#191C2C]/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[#EFE6CE]">
            รายชื่อผู้สละสิทธิ์ / พักสิทธิ์ ({parsedExcluded.length} คน)
          </span>
          {parsedExcluded.length > 0 ? (
            <button
              type="button"
              disabled={isDrawing}
              onClick={onClearExcluded}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#E0E0E3] transition hover:bg-white/12"
            >
              <RefreshIcon className="h-3 w-3" />
              <span>คืนสิทธิ์ทั้งหมด</span>
            </button>
          ) : null}
        </div>

        {parsedExcluded.length === 0 ? (
          <p className="text-xs text-[#E0E0E3]/55">
            ยังไม่มีผู้ถูกพักสิทธิ์ (หากกด “สละสิทธิ์ / สุ่มแทน” บนผู้โชคดี ชื่อเดิมจะมาอยู่ที่นี่)
          </p>
        ) : (
          <div className="luxury-scroll max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {parsedExcluded.map(({ raw, parsed }) => (
              <div
                key={raw}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs"
              >
                <span className="min-w-0 truncate text-[#F1F1F3]">
                  {parsed.code ? (
                    <strong className="mr-1.5 text-[#D4C39A]">
                      {parsed.code}
                    </strong>
                  ) : null}
                  {parsed.name}
                </span>
                <button
                  type="button"
                  disabled={isDrawing}
                  onClick={() => onRestoreExcluded(raw)}
                  className="shrink-0 rounded-lg border border-[#B39F71]/40 bg-[#B39F71]/15 px-2 py-0.5 text-[11px] font-semibold text-[#EFE6CE] transition hover:bg-[#B39F71]/30"
                >
                  คืนสิทธิ์
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
