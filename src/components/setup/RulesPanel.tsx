import { Moon, RotateCcw, Sun } from "lucide-react";
import { useState } from "react";
import { useLottery } from "@/context/LotteryContext";
import { soundManager } from "@/lib/sound";

const COUNTDOWN_PRESETS = [0, 10, 15, 20, 30, 45, 60] as const;

export function RulesPanel() {
  const { state, updateSettings, resetAllData } = useLottery();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Column 1: Draw Rules & Fairness */}
      <div className="divide-y divide-[var(--wl-border)] border border-[var(--wl-border)] bg-[var(--wl-surface)]">
        <div className="px-6 py-4">
          <h3 className="font-thai text-base font-semibold text-[var(--wl-text)]">
            กติกาการสุ่มและความยุติธรรม
          </h3>
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-4 px-6 py-5">
          <div>
            <div className="font-thai text-sm font-semibold text-[var(--wl-text)]">
              ห้ามได้รางวัลซ้ำ (No Duplicate Winners)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--wl-text-muted)]">
              เมื่อยืนยันผู้โชคดีแล้ว ลูกบอลจะถูกตัดออกจากตู้ทันที (เปิดเป็นค่าเริ่มต้น)
            </p>
          </div>
          <input
            type="checkbox"
            checked={state.settings.noDuplicateWinners}
            onChange={(e) =>
              updateSettings({ noDuplicateWinners: e.target.checked })
            }
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#af9c71]"
          />
        </label>

        <div className="px-6 py-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--wl-text)]">
              ระยะเวลาลมเป่าปั่นลูกบอล
            </span>
            <span className="tabular-nums font-mono text-sm font-semibold text-[var(--wl-accent-light)]">
              {state.settings.windDurationSec} วินาที
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={8}
            step={0.5}
            value={state.settings.windDurationSec}
            onChange={(e) =>
              updateSettings({ windDurationSec: Number(e.target.value) })
            }
            className="mt-3 w-full accent-[#af9c71]"
          />
          <div className="mt-1.5 flex justify-between text-[11px] text-[var(--wl-text-muted)]">
            <span>5 วินาที</span>
            <span>6.5 วินาที</span>
            <span>8 วินาที</span>
          </div>
        </div>

        {/* Claim Countdown Timer Configuration */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-thai text-sm font-semibold text-[var(--wl-text)]">
              เวลานับถอยหลังรอผู้โชคดีแสดงตัว
            </span>
            <span className="tabular-nums font-mono text-sm font-semibold text-[var(--wl-accent-light)]">
              {state.settings.claimCountdownSec === 0
                ? "ปิดอยู่"
                : `${state.settings.claimCountdownSec} วินาที`}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--wl-text-muted)]">
            หลังผืนพรมคลี่เปิดชื่อผู้โชคดี ระบบจะนับถอยหลังตามเวลาที่ตั้งไว้ก่อนกดยืนยันหรือกดไม่อยู่ในงาน (ตั้งเป็น 0 เพื่อปิด)
          </p>

          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {COUNTDOWN_PRESETS.map((sec) => {
              const active = state.settings.claimCountdownSec === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => updateSettings({ claimCountdownSec: sec })}
                  className={`tabular-nums cursor-pointer border py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--wl-accent)] bg-[var(--wl-accent)]/20 text-[var(--wl-text)]"
                      : "border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
                  }`}
                >
                  {sec === 0 ? "ปิด" : `${sec} วิ`}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-3">
            <label
              htmlFor="custom-claim-countdown"
              className="text-xs text-[var(--wl-text-muted)]"
            >
              กำหนดเวลาเอง (0–180 วินาที):
            </label>
            <input
              id="custom-claim-countdown"
              type="number"
              min={0}
              max={180}
              step={1}
              value={state.settings.claimCountdownSec}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                const clamped = Number.isFinite(parsed)
                  ? Math.max(0, Math.min(180, Math.round(parsed)))
                  : 0;
                updateSettings({ claimCountdownSec: clamped });
              }}
              className="tabular-nums w-20 border border-[var(--wl-border-strong)] bg-[var(--wl-bg)]/50 px-2.5 py-1 font-mono text-xs text-[var(--wl-text)] outline-none focus:border-[var(--wl-accent)]"
            />
          </div>
        </div>

        <div className="px-6 py-4 text-xs leading-relaxed text-[var(--wl-text-muted)]">
          <strong className="font-semibold text-[var(--wl-text)]">
            มาตรฐานการสุ่ม:
          </strong>{" "}
          ระบบสุ่มผู้ชนะด้วย{" "}
          <code className="border border-[var(--wl-border)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--wl-text)]">
            crypto.getRandomValues()
          </code>{" "}
          แบบ Rejection Sampling เพื่อป้องกัน modulo bias 100% ก่อนเริ่มอนิเมชันเสมอ
        </div>
      </div>

      {/* Column 2: Appearance, Audio & Reset */}
      <div className="divide-y divide-[var(--wl-border)] border border-[var(--wl-border)] bg-[var(--wl-surface)]">
        <div className="px-6 py-4">
          <h3 className="font-thai text-base font-semibold text-[var(--wl-text)]">
            ธีมหน้าจอ เสียง และการรีเซ็ต
          </h3>
        </div>

        {/* Theme Mode */}
        <div className="px-6 py-5">
          <div className="mb-3 text-sm font-semibold text-[var(--wl-text)]">
            ธีมหน้าจอเวที
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => updateSettings({ themeMode: "dark" })}
              className={`flex cursor-pointer items-center justify-center gap-2 border py-2.5 text-xs font-semibold transition-colors ${
                state.settings.themeMode === "dark"
                  ? "border-[#af9c71] bg-[#363a55] text-white"
                  : "border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>ธีมเข้ม (#363a55)</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ themeMode: "light" })}
              className={`flex cursor-pointer items-center justify-center gap-2 border py-2.5 text-xs font-semibold transition-colors ${
                state.settings.themeMode === "light"
                  ? "border-[#363a55] bg-[#f7f6f2] text-[#363a55]"
                  : "border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-[#af9c71]" />
              <span>ธีมสว่าง (#363a55 / #af9c71)</span>
            </button>
          </div>
        </div>

        {/* Audio Volume */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--wl-text)]">
              ระดับเสียงเอฟเฟกต์ (Howler.js)
            </span>
            <button
              type="button"
              onClick={() => soundManager.playCelebrate(false)}
              className="cursor-pointer border border-[var(--wl-border-strong)] px-3 py-1 text-xs font-medium text-[var(--wl-text)] transition-colors hover:border-[var(--wl-accent)] hover:text-[var(--wl-accent)]"
            >
              ทดสอบเสียง
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={state.settings.volume}
            onChange={(e) =>
              updateSettings({ volume: Number(e.target.value), muted: false })
            }
            className="mt-3 w-full accent-[#af9c71]"
          />
        </div>

        {/* Reset localStorage */}
        <div className="px-6 py-5">
          <div className="font-thai text-sm font-semibold text-[var(--wl-text)]">
            รีเซ็ตข้อมูลและผลการจับรางวัลทั้งหมด
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--wl-text-muted)]">
            ล้างสถานะใน localStorage (ผลรางวัล, Log, การแก้ไขรายชื่อ) แล้วโหลดต้นฉบับจาก{" "}
            <code className="font-mono">src/data/data.json</code> ใหม่
          </p>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="mt-3.5 inline-flex cursor-pointer items-center gap-2 border border-rose-400/60 px-4 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/15 [html[data-theme='light']_&]:text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้น</span>
            </button>
          ) : (
            <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="cursor-pointer bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                ยืนยันล้างข้อมูลและโหลดใหม่
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer border border-[var(--wl-border)] px-4 py-2 text-xs text-[var(--wl-text)]"
              >
                ยกเลิก
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
