import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { THEME_CONFIG } from "@/config/theme";
import { LoomEngine } from "@/physics/LoomEngine";
import type { DrawPhase, Participant } from "@/types/lottery";

export interface LoomCabinetHandle {
  triggerCascadeDrop: () => void;
  setPhase: (phase: DrawPhase, options?: { isGrand?: boolean }) => void;
  startExtraction: (winnerIds: readonly string[], isGrandPrize: boolean) => void;
}

interface LoomCabinetProps {
  eligibleParticipants: readonly Participant[];
  goldenBallSet: ReadonlySet<string>;
  phase: DrawPhase;
  isGrandPrize: boolean;
  bigScreenMode: boolean;
  onExtractionComplete: () => void;
}

export const LoomCabinet = forwardRef<LoomCabinetHandle, LoomCabinetProps>(
  function LoomCabinet(
    {
      eligibleParticipants,
      goldenBallSet,
      phase,
      isGrandPrize,
      bigScreenMode,
      onExtractionComplete,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<LoomEngine | null>(null);
    const onExtractionRef = useRef(onExtractionComplete);
    const [fps, setFps] = useState(60);

    useEffect(() => {
      onExtractionRef.current = onExtractionComplete;
    }, [onExtractionComplete]);

    useImperativeHandle(
      ref,
      () => ({
        triggerCascadeDrop: () => engineRef.current?.triggerCascadeDrop(),
        setPhase: (nextPhase, opts) => engineRef.current?.setPhase(nextPhase, opts),
        startExtraction: (winnerIds, grand) =>
          engineRef.current?.startExtraction(winnerIds, grand),
      }),
      [],
    );

    // Initialize Matter.js + Offscreen Sprite LoomEngine once
    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const engine = new LoomEngine(canvas, {
        onFpsUpdate: (nextFps) => setFps(nextFps),
        onExtractionComplete: () => onExtractionRef.current(),
      });
      engineRef.current = engine;
      engine.resize(container.clientWidth, container.clientHeight);
      engine.start();

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const { width, height } = entry.contentRect;
        if (width > 80 && height > 80) {
          engine.resize(width, height);
        }
      });
      ro.observe(container);

      return () => {
        ro.disconnect();
        engine.destroy();
        engineRef.current = null;
      };
    }, []);

    // Sync eligible yarn balls into physics world whenever idle & participants change
    useEffect(() => {
      if (phase === "idle" || phase === "cascading") {
        engineRef.current?.syncParticipants(eligibleParticipants, goldenBallSet);
      }
    }, [eligibleParticipants, goldenBallSet, phase]);

    const tubeGlowing =
      phase === "spotlight" || phase === "ascending" || phase === "revealing";
    const windActive = phase === "agitating";

    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center select-none">
        {/* Top Wooden & Brass Loom Header Plaque */}
        <div className="relative z-20 flex w-full max-w-[96%] flex-col items-center">
          <div
            className="relative flex w-full items-center justify-between gap-4 rounded-t-2xl border-2 px-6 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.4)]"
            style={{
              background:
                "linear-gradient(180deg, #434869 0%, #363a55 55%, #272a40 100%)",
              borderColor: THEME_CONFIG.cabinet.brassMid,
            }}
          >
            {/* Decorative brass corner studs */}
            <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#EFE4C8] to-[#7B6B48] shadow" />

            <div className="flex items-center gap-3.5">
              <img
                src={THEME_CONFIG.logoUrl}
                alt={THEME_CONFIG.companyName}
                className="h-9 w-auto object-contain drop-shadow-[0_2px_8px_rgba(175,156,113,0.45)]"
              />
              <div className="text-center sm:text-left">
                <div className="font-display text-lg font-bold tracking-wider text-white sm:text-xl">
                  {THEME_CONFIG.eventHeadline}
                </div>
                <div className="text-[11px] tracking-wide text-[#dfd2b2]">
                  {THEME_CONFIG.eventSubtitle} • {THEME_CONFIG.companyName}
                </div>
              </div>
            </div>

            <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#EFE4C8] to-[#7B6B48] shadow" />
          </div>

          {/* Golden Suction Tube descending from loom header into glass chamber */}
          <div className="relative z-30 -mt-1 flex flex-col items-center">
            <div
              className="relative h-10 w-20 rounded-b-lg border-x-2 border-b-2 transition-all duration-500"
              style={{
                borderColor: "#E5D8B8",
                background:
                  "linear-gradient(90deg, #746442 0%, #C2B086 24%, #F2E8D0 48%, #AF9C71 74%, #68593A 100%)",
                boxShadow: tubeGlowing
                  ? isGrandPrize
                    ? "0 0 38px rgba(236,222,184,0.95), inset 0 -6px 14px rgba(255,255,255,0.85)"
                    : "0 0 28px rgba(175,156,113,0.88), inset 0 -4px 10px rgba(245,236,214,0.75)"
                  : "0 6px 14px rgba(0,0,0,0.4)",
              }}
            >
              {/* Brass collar rings */}
              <div className="absolute inset-x-[-4px] top-1.5 h-1.5 rounded-full bg-gradient-to-r from-[#746442] via-[#F4EBD6] to-[#746442]" />
              <div className="absolute inset-x-[-6px] bottom-0 h-2.5 rounded-full bg-gradient-to-r from-[#665739] via-[#EFE3C4] to-[#665739] shadow-md" />
              {/* Suction light beam indicator at mouth */}
              {tubeGlowing && (
                <div className="absolute -bottom-3 left-1/2 h-4 w-16 -translate-x-1/2 rounded-full bg-[#EFE3C4] opacity-85 blur-md" />
              )}
            </div>
          </div>
        </div>

        {/* Main Loom Glass Chamber wrapped in Midnight Navy & Champagne Brass Frame */}
        <div
          className="relative -mt-4 flex w-full flex-1 flex-col overflow-hidden rounded-2xl border-[5px] p-2 shadow-[0_24px_70px_rgba(14,16,28,0.62)]"
          style={{
            background:
              "linear-gradient(145deg, #474d70 0%, #2b2e45 48%, #3c4160 100%)",
            borderColor: THEME_CONFIG.cabinet.brassMid,
            minHeight: bigScreenMode ? "68vh" : "520px",
          }}
        >
          {/* Inner brass trim inlay */}
          <div className="relative flex flex-1 flex-col overflow-hidden rounded-xl border border-[#af9c71]/60 bg-[#222538]/88 shadow-[inset_0_0_50px_rgba(12,14,26,0.7)] [html[data-theme='light']_&]:bg-[#f7f5ef]/95 [html[data-theme='light']_&]:shadow-[inset_0_0_32px_rgba(54,58,85,0.14)]">
            {/* Subtle loom vertical warp threads in background behind balls */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.08] [html[data-theme='light']_&]:opacity-[0.14]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, #af9c71 0px, #af9c71 1px, transparent 1px, transparent 28px)",
              }}
            />

            {/* Physics Canvas Viewport */}
            <div
              ref={containerRef}
              className="relative min-h-[420px] flex-1 w-full overflow-hidden"
            >
              <canvas
                ref={canvasRef}
                className="absolute inset-0 block h-full w-full"
                aria-label="ตู้จับรางวัลลูกบอลไหมพรม 500 ลูก"
              />

              {/* Subtle empty state if zero eligible balls */}
              {eligibleParticipants.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#23263a]/70 p-6 text-center backdrop-blur-xs [html[data-theme='light']_&]:bg-[#f7f6f2]/85">
                  <div className="font-thai text-xl font-semibold text-white [html[data-theme='light']_&]:text-[#363a55]">
                    ไม่มีลูกบอลที่พร้อมสุ่มในตู้
                  </div>
                  <p className="text-sm text-[#d5d8e8] [html[data-theme='light']_&]:text-[#5c6180]">
                    กรุณาตรวจสอบรายชื่อผู้มาร่วมงานหรือกติกาการสุ่มในหน้า ตั้งค่า (Setup)
                  </p>
                </div>
              )}

              {/* Subtle status telemetry pill */}
              <div className="pointer-events-none absolute right-3 bottom-2.5 flex items-center gap-2 rounded-full border border-[#af9c71]/55 bg-[#363a55]/85 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    fps >= 30 ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>{fps} FPS</span>
                <span className="opacity-45">•</span>
                <span>{eligibleParticipants.length} ลูกในตู้</span>
              </div>
            </div>

            {/* Woven Carpet Base Runner inside bottom of Loom Cabinet */}
            <div className="loom-carpet-base relative h-7 w-full shrink-0 border-t-2 border-[#af9c71]/80 shadow-[0_-6px_18px_rgba(0,0,0,0.4)]">
              {/* Decorative golden woven diamond strip */}
              <div className="flex h-full items-center justify-around px-8">
                {[0, 1, 2].map((nozzle) => (
                  <div
                    key={nozzle}
                    className={`h-2 w-16 rounded-full border border-[#dfd2b2]/70 transition-all duration-300 ${
                      windActive
                        ? "bg-[#f3e9cf] shadow-[0_0_18px_#e5d8b8]"
                        : "bg-[#23263a]/85"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Carved Loom Pedestal Feet */}
        <div className="flex w-[88%] items-start justify-between px-4">
          <div className="h-3.5 w-24 rounded-b-lg border-x border-b border-[#af9c71]/70 bg-gradient-to-b from-[#3f4463] to-[#23263a] shadow-lg" />
          <div className="h-2 flex-1 mx-4 rounded-b bg-gradient-to-r from-transparent via-[#af9c71]/35 to-transparent" />
          <div className="h-3.5 w-24 rounded-b-lg border-x border-b border-[#af9c71]/70 bg-gradient-to-b from-[#3f4463] to-[#23263a] shadow-lg" />
        </div>
      </div>
    );
  },
);
