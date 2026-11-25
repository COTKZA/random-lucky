import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { THEME_CONFIG } from "@/config/theme";
import {
  LoomEngine,
  type DockedBallEvent,
  type SetPhaseOptions,
} from "@/physics/LoomEngine";
import type { DrawPhase, Participant } from "@/types/lottery";

export interface LoomCabinetHandle {
  triggerCascadeDrop: () => void;
  setPhase: (phase: DrawPhase, options?: SetPhaseOptions) => void;
  startExtraction: (winnerIds: readonly string[], isGrandPrize: boolean) => void;
}

interface LoomCabinetProps {
  eligibleParticipants: readonly Participant[];
  goldenBallSet: ReadonlySet<string>;
  phase: DrawPhase;
  windDurationSec: number;
  isGrandPrize: boolean;
  bigScreenMode: boolean;
  dockedBalls: readonly DockedBallEvent[];
  onBallShootStart: () => void;
  onBallDocked: (ball: DockedBallEvent) => void;
  onExtractionComplete: () => void;
}

const STAGE_STATUS_TEXT: Record<DrawPhase, string> = {
  idle: "พร้อมจับรางวัล",
  cascading: "กำลังปล่อยลูกไหมพรมลงตู้",
  agitating: "แรงลมกำลังปั่นคละลูกบอล...",
  spotlight: "สปอตไลต์กำลังล็อกเป้าหมาย...",
  ascending: "กำลังดูดลูกบอลผู้โชคดีขึ้นท่อแก้ว!",
  revealing: "เปิดผลรางวัล",
};

export const LoomCabinet = forwardRef<LoomCabinetHandle, LoomCabinetProps>(
  function LoomCabinet(
    {
      eligibleParticipants,
      goldenBallSet,
      phase,
      windDurationSec,
      isGrandPrize,
      bigScreenMode,
      dockedBalls,
      onBallShootStart,
      onBallDocked,
      onExtractionComplete,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<LoomEngine | null>(null);

    const onExtractionRef = useRef(onExtractionComplete);
    const onBallDockedRef = useRef(onBallDocked);
    const onBallShootRef = useRef(onBallShootStart);
    const [fps, setFps] = useState(60);

    useEffect(() => {
      onExtractionRef.current = onExtractionComplete;
      onBallDockedRef.current = onBallDocked;
      onBallShootRef.current = onBallShootStart;
    }, [onExtractionComplete, onBallDocked, onBallShootStart]);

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

    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const engine = new LoomEngine(canvas, {
        onFpsUpdate: (nextFps) => setFps(nextFps),
        onBallShootStart: () => onBallShootRef.current(),
        onBallDocked: (ball) => onBallDockedRef.current(ball),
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

    useEffect(() => {
      if (phase === "idle" || phase === "cascading") {
        engineRef.current?.syncParticipants(eligibleParticipants, goldenBallSet);
      }
    }, [eligibleParticipants, goldenBallSet, phase]);

    const windActive = phase === "agitating";
    const isBusy = phase !== "idle";

    return (
      <div className="relative flex h-full w-full flex-col select-none">
        {/* Architectural Display Vitrine Outer Frame */}
        <div
          className="relative flex flex-1 flex-col border border-[#af9c71] bg-[#2d314a] p-2.5 [box-shadow:var(--wl-shadow-soft)]"
          style={{
            minHeight: bigScreenMode ? "74vh" : "560px",
          }}
        >
          {/* Integrated Vitrine Header Plaque */}
          <div className="relative flex items-center justify-between gap-4 border-b border-[#af9c71]/45 bg-[#363a55] px-5 py-3">
            {/* Left: Brand Identity */}
            <div className="flex items-center gap-3">
              <img
                src={THEME_CONFIG.logoUrl}
                alt={THEME_CONFIG.companyName}
                className="h-8 w-auto object-contain"
              />
              <span className="h-4 w-px bg-[#af9c71]/45" />
              <div className="flex items-baseline gap-2 leading-none">
                <span className="font-display text-base font-semibold tracking-tight text-white sm:text-lg">
                  {THEME_CONFIG.projectName}
                </span>
                <span className="font-display text-sm italic text-[#dfd2b2]">
                  {THEME_CONFIG.eventYear}
                </span>
              </div>
              {isGrandPrize && (
                <span className="hidden items-center border border-[#dfd2b2]/70 bg-[#af9c71]/25 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#fbf3dc] sm:inline-flex">
                  MONSILK™ GRAND EDITION
                </span>
              )}
            </div>

            {/* Center: Live Stage Choreography Status during active draw */}
            {isBusy && (
              <div className="hidden items-center gap-2 text-xs font-medium tracking-wide text-[#efe5ce] md:flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#dfd2b2]" />
                <span>{STAGE_STATUS_TEXT[phase]}</span>
              </div>
            )}

            {/* Right: Quiet Drop Trigger + Live Telemetry */}
            <div className="flex items-center gap-3 text-xs text-[#d5d8e8]">
              {!isBusy && eligibleParticipants.length > 0 && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerCascadeDrop()}
                  title="ปล่อยลูกบอล 534 ลูกร่วงลงกองใหม่"
                  className="hidden cursor-pointer items-center gap-1.5 border border-[#af9c71]/40 px-2.5 py-1 text-[11px] font-medium text-[#dfd2b2] transition-colors hover:border-[#dfd2b2] hover:text-white sm:inline-flex"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>ปล่อยลูกใหม่</span>
                </button>
              )}

              <div className="tabular-nums flex items-center gap-2 font-medium text-white">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    fps >= 30 ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>{eligibleParticipants.length} ลูก</span>
                <span className="text-[#af9c71]">·</span>
                <span className="text-[#c8cde0]">{fps} FPS</span>
              </div>
            </div>

            {/* Subtle 2px Brass Phase Progress Line along bottom edge of header */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-transparent">
              {phase === "agitating" && (
                <motion.div
                  key="progress-agitating"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: windDurationSec, ease: "linear" }}
                  style={{ transformOrigin: "left center" }}
                  className="h-full w-full bg-[#dfd2b2]"
                />
              )}
              {(phase === "spotlight" || phase === "ascending") && (
                <div
                  className={`h-full w-full ${
                    isGrandPrize ? "bg-[#fbf3dc]" : "bg-[#af9c71]"
                  }`}
                />
              )}
            </div>
          </div>

          {/* Live Top Extracted Ball Showcase Tray (visible as balls shoot up the glass tube!) */}
          <AnimatePresence>
            {dockedBalls.length > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden border-x border-b border-[#af9c71]/55 bg-[#24283e]"
              >
                <div className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5">
                  <span className="mr-1 text-[11px] font-medium tracking-wider uppercase text-[#dfd2b2]">
                    ลูกบอลที่ถูกดูดขึ้นมา
                  </span>
                  {dockedBalls.map((ball) => (
                    <motion.div
                      key={ball.participantId}
                      initial={{ y: 20, scale: 0.6, opacity: 0 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className={`tabular-nums flex items-center gap-1.5 border px-3 py-1 font-mono text-sm font-semibold ${
                        ball.isGold || isGrandPrize
                          ? "border-[#efe5ce] bg-[#af9c71] text-[#1f2235]"
                          : "border-[#af9c71]/70 bg-[#363a55] text-white"
                      }`}
                    >
                      <span>#{ball.ballLabel}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Inner Glass Chamber with Layered Transparent Pneumatic Conduit */}
          <div className="relative flex flex-1 flex-col overflow-hidden border-x border-b border-[#af9c71]/45 bg-[#23263b] [html[data-theme='light']_&]:bg-[#f7f5ef]">
            {/* Quiet vertical loom warp lines */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.06] [html[data-theme='light']_&]:opacity-[0.14]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, #af9c71 0px, #af9c71 1px, transparent 1px, transparent 32px)",
              }}
            />

            {/* Physics Canvas Viewport (renders both 534 balls AND the 2-layer glass suction tube!) */}
            <div
              ref={containerRef}
              className="relative min-h-[430px] flex-1 w-full overflow-hidden"
            >
              <canvas
                ref={canvasRef}
                className="absolute inset-0 block h-full w-full"
                aria-label="ตู้จับรางวัลลูกบอลไหมพรม 534 ลูก พร้อมท่อแก้วดูดลม"
              />

              {/* Architectural Brass Corner Brackets (Hand-Tufting Atelier Frame) */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-2.5 z-10 h-3.5 w-3.5 border-t border-l border-[#dfd2b2]/75 [html[data-theme='light']_&]:border-[#af9c71]/90"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-2.5 z-10 h-3.5 w-3.5 border-t border-r border-[#dfd2b2]/75 [html[data-theme='light']_&]:border-[#af9c71]/90"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 h-3.5 w-3.5 border-b border-l border-[#dfd2b2]/75 [html[data-theme='light']_&]:border-[#af9c71]/90"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 h-3.5 w-3.5 border-b border-r border-[#dfd2b2]/75 [html[data-theme='light']_&]:border-[#af9c71]/90"
              />

              {eligibleParticipants.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#23263b]/85 p-6 text-center [html[data-theme='light']_&]:bg-[#f7f5ef]/92">
                  <div className="font-thai text-xl font-semibold text-white [html[data-theme='light']_&]:text-[#363a55]">
                    ไม่มีลูกบอลที่พร้อมสุ่มในตู้
                  </div>
                  <p className="text-sm text-[#c8cde0] [html[data-theme='light']_&]:text-[#5c6180]">
                    กรุณาตรวจสอบรายชื่อผู้มาร่วมงานหรือกติกาการสุ่มในหน้า ตั้งค่า
                  </p>
                </div>
              )}
            </div>

            {/* Hand-Tufted Cut & Loop Carpet Runner Base with Recessed Air Vents */}
            <div className="loom-carpet-base relative h-8 w-full shrink-0 border-t-2 border-[#af9c71]/85">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[2px] h-px bg-[#dfd2b2]/45"
              />
              <div className="flex h-full items-center justify-around px-12">
                {[0, 1, 2].map((nozzle) => (
                  <div
                    key={nozzle}
                    className={`h-1.5 w-16 border border-[#af9c71]/80 transition-colors duration-300 ${
                      windActive ? "bg-[#efe5ce]" : "bg-[#1f2235]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
