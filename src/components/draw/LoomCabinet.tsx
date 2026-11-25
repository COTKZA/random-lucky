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

    useEffect(() => {
      if (phase === "idle" || phase === "cascading") {
        engineRef.current?.syncParticipants(eligibleParticipants, goldenBallSet);
      }
    }, [eligibleParticipants, goldenBallSet, phase]);

    const tubeActive =
      phase === "spotlight" || phase === "ascending" || phase === "revealing";
    const windActive = phase === "agitating";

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
            </div>

            {/* Right: Quiet Live Telemetry */}
            <div className="flex items-center gap-3 text-xs text-[#d5d8e8]">
              <span className="hidden tracking-wide sm:inline">
                {THEME_CONFIG.eventSubtitle}
              </span>
              <span className="hidden h-3 w-px bg-[#af9c71]/40 sm:inline-block" />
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
          </div>

          {/* Inner Glass Chamber with Architectural Loom Warp Lines */}
          <div className="relative flex flex-1 flex-col overflow-hidden border-x border-b border-[#af9c71]/45 bg-[#23263b] [html[data-theme='light']_&]:bg-[#f7f5ef]">
            {/* Precision Machined Brass Suction Conduit centered at ceiling */}
            <div className="pointer-events-none absolute top-0 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
              <div
                className="h-8 w-16 border-x border-b transition-colors duration-300"
                style={{
                  borderColor: tubeActive ? "#efe5ce" : "#af9c71",
                  background:
                    "linear-gradient(90deg, #746442 0%, #c1af85 30%, #efe5ce 50%, #af9c71 75%, #68593a 100%)",
                }}
              />
              {/* Machined aperture collar */}
              <div
                className="h-2 w-20 border transition-all duration-300"
                style={{
                  borderColor: tubeActive ? "#ffffff" : "#af9c71",
                  backgroundColor: tubeActive
                    ? isGrandPrize
                      ? "#efe5ce"
                      : "#d4c59e"
                    : "#8e7c55",
                }}
              />
            </div>

            {/* Quiet vertical loom warp lines */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.06] [html[data-theme='light']_&]:opacity-[0.14]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, #af9c71 0px, #af9c71 1px, transparent 1px, transparent 32px)",
              }}
            />

            {/* Physics Canvas Viewport */}
            <div
              ref={containerRef}
              className="relative min-h-[430px] flex-1 w-full overflow-hidden"
            >
              <canvas
                ref={canvasRef}
                className="absolute inset-0 block h-full w-full"
                aria-label="ตู้จับรางวัลลูกบอลไหมพรม 500 ลูก"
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

            {/* Woven Tapestry Carpet Runner Base with Recessed Air Vents */}
            <div className="loom-carpet-base relative h-7 w-full shrink-0 border-t border-[#af9c71]/75">
              <div className="flex h-full items-center justify-around px-12">
                {[0, 1, 2].map((nozzle) => (
                  <div
                    key={nozzle}
                    className={`h-1.5 w-16 border border-[#af9c71]/70 transition-colors duration-300 ${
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
