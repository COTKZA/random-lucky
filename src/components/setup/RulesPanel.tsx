import {
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Volume2,
  Wind,
} from "lucide-react";
import { useState } from "react";
import { useLottery } from "@/context/LotteryContext";
import { soundManager } from "@/lib/sound";

export function RulesPanel() {
  const { state, updateSettings, resetAllData } = useLottery();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Draw Rules Card */}
      <div className="space-y-5 rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-5">
        <h3 className="font-thai flex items-center gap-2 text-base font-semibold text-[var(--wl-accent-light)]">
          <ShieldCheck className="h-5 w-5" />
          <span>กติกาการสุ่มและความยุติธรรม</span>
        </h3>

        {/* No Duplicate Winners */}
        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 p-4">
          <div>
            <div className="font-thai text-sm font-semibold text-[var(--wl-text)]">
              ห้ามได้รางวัลซ้ำ (No Duplicate Winners)
            </div>
            <p className="mt-0.5 text-xs text-[var(--wl-text-muted)]">
              เมื่อผู้โชคดีได้รับรางวัลแล้ว ลูกบอลจะถูกตัดออกจากตู้ทันที (เปิดเป็นค่าเริ่มต้น)
            </p>
          </div>
          <input
            type="checkbox"
            checked={state.settings.noDuplicateWinners}
            onChange={(e) =>
              updateSettings({ noDuplicateWinners: e.target.checked })
            }
            className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#af9c71]"
          />
        </label>

        {/* Wind Duration */}
        <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold text-[var(--wl-text)]">
              <Wind className="h-4 w-4 text-[var(--wl-accent)]" />
              ระยะเวลาลมเป่าปั่นลูกบอล
            </span>
            <span className="font-mono text-sm font-bold text-[var(--wl-accent-light)]">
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
          <div className="mt-1 flex justify-between text-[11px] text-[var(--wl-text-muted)]">
            <span>5 วินาที (กระชับ)</span>
            <span>6.5 วินาที</span>
            <span>8 วินาที (ลุ้นสุดขีด)</span>
          </div>
        </div>

        {/* Cryptographic guarantee note */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 [html[data-theme='light']_&]:text-emerald-900">
          <strong>มาตรฐานการสุ่ม:</strong> ใช้{" "}
          <code className="rounded bg-black/25 px-1.5 py-0.5">
            crypto.getRandomValues()
          </code>{" "}
          ร่วมกับ Rejection Sampling เพื่อกำจัด modulo bias 100% โดยสุ่มผู้ชนะจากรายชื่อที่มีสิทธิ์ก่อนเริ่มอนิเมชันเสมอ
        </div>
      </div>

      {/* Appearance, Audio & Reset Card */}
      <div className="space-y-5 rounded-2xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/85 p-5">
        <h3 className="font-thai flex items-center gap-2 text-base font-semibold text-[var(--wl-accent-light)]">
          <Volume2 className="h-5 w-5" />
          <span>ธีมหน้าจอ เสียง และการรีเซ็ตข้อมูล</span>
        </h3>

        {/* Theme Switcher */}
        <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 p-4">
          <div className="mb-2.5 text-sm font-semibold text-[var(--wl-text)]">
            ธีมสีเวที (Theme)
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => updateSettings({ themeMode: "dark" })}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                state.settings.themeMode === "dark"
                  ? "border-[var(--wl-accent)] bg-[#363a55] text-white shadow-[0_0_16px_rgba(175,156,113,0.35)]"
                  : "border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>ธีมหลัก (#363a55)</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ themeMode: "light" })}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                state.settings.themeMode === "light"
                  ? "border-[#af9c71] bg-[#f7f6f2] text-[#363a55] shadow-[0_0_16px_rgba(175,156,113,0.38)] ring-1 ring-[#363a55]/20"
                  : "border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              }`}
            >
              <Sun className="h-4 w-4 text-[#af9c71]" />
              <span>ธีมสว่าง (#363a55 / #af9c71)</span>
            </button>
          </div>
        </div>

        {/* Audio Volume & Preview */}
        <div className="rounded-xl border border-[var(--wl-border)] bg-[var(--wl-bg)]/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--wl-text)]">
              ระดับเสียงเอฟเฟกต์ (Howler.js)
            </span>
            <button
              type="button"
              onClick={() => soundManager.playCelebrate(false)}
              className="rounded-lg border border-[var(--wl-border-strong)] px-3 py-1 text-xs font-semibold text-[var(--wl-accent-light)] hover:bg-[var(--wl-accent)] hover:text-[#1E1B18]"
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
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4">
          <div className="font-thai text-sm font-semibold text-rose-200 [html[data-theme='light']_&]:text-rose-900">
            รีเซ็ตข้อมูลและผลการจับรางวัลทั้งหมด
          </div>
          <p className="mt-1 text-xs text-rose-200/80 [html[data-theme='light']_&]:text-rose-800">
            ล้างข้อมูลใน localStorage ทั้งหมด (ผลรางวัล, Log, การแก้ไขรายชื่อ) แล้วโหลดต้นฉบับจาก{" "}
            <code>src/data/data.json</code> ใหม่ (ไฟล์ต้นฉบับไม่ถูกลบหรือแก้ไข)
          </p>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="mt-3 flex items-center gap-2 rounded-xl border border-rose-400/60 bg-rose-600/20 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-600/40 [html[data-theme='light']_&]:text-rose-900"
            >
              <RotateCcw className="h-4 w-4" />
              <span>รีเซ็ตข้อมูลกลับเป็นค่าเริ่มต้น</span>
            </button>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                ยืนยันล้างข้อมูลและโหลดใหม่
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-[var(--wl-border)] px-4 py-2 text-xs text-[var(--wl-text)]"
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
