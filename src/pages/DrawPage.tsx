import { useCallback, useEffect, useRef, useState } from "react";
import { DrawControls } from "@/components/draw/DrawControls";
import {
  LoomCabinet,
  type LoomCabinetHandle,
} from "@/components/draw/LoomCabinet";
import { RevealOverlay } from "@/components/draw/RevealOverlay";
import { WinnerSidebar } from "@/components/draw/WinnerSidebar";
import { useLottery } from "@/context/LotteryContext";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { fireYarnConfetti } from "@/lib/confetti";
import { drawSecureWinners, generateSecureId } from "@/lib/random";
import { soundManager } from "@/lib/sound";
import type { DrawPhase, PendingDrawCandidate } from "@/types/lottery";

export function DrawPage() {
  const {
    state,
    eligibleParticipants,
    goldenBallSet,
    activePrize,
    getRemainingCountForPrize,
    commitDrawOutcomes,
    updateSettings,
    bigScreenMode,
  } = useLottery();

  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const cabinetRef = useRef<LoomCabinetHandle | null>(null);

  const [phase, setPhase] = useState<DrawPhase>("idle");
  const [pendingCandidates, setPendingCandidates] = useState<
    PendingDrawCandidate[]
  >([]);

  const hasDroppedOnceRef = useRef(false);
  const pendingRef = useRef<PendingDrawCandidate[]>([]);
  const timersRef = useRef<number[]>([]);
  const cancelConfettiRef = useRef<(() => void) | null>(null);

  const clearSequenceTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
  }, []);

  // Cleanup timers, confetti, and audio on unmount
  useEffect(() => {
    return () => {
      clearSequenceTimers();
      cancelConfettiRef.current?.();
      soundManager.stopAll();
    };
  }, [clearSequenceTimers]);

  const remainingForPrize = activePrize
    ? getRemainingCountForPrize(activePrize.id)
    : 0;

  const effectiveBatchCount = Math.max(
    1,
    Math.min(
      state.settings.batchSize,
      Math.max(1, remainingForPrize),
      Math.max(1, eligibleParticipants.length),
    ),
  );

  // Step 5 & 6 triggered when the winning ball finishes ascending up the golden tube
  const handleExtractionComplete = useCallback(() => {
    const picked = pendingRef.current;
    if (picked.length === 0) {
      setPhase("idle");
      return;
    }

    const isSpecial =
      picked[0]?.prize.tier === "grand" || picked.some((c) => c.isGoldBall);

    setPhase("revealing");
    cabinetRef.current?.setPhase("revealing", { isGrand: isSpecial });
    setPendingCandidates(picked);
    soundManager.playBallPop();

    // Fire carpet ribbon confetti + celebration music right as the carpet unrolls
    schedule(() => {
      cancelConfettiRef.current?.();
      cancelConfettiRef.current = fireYarnConfetti(isSpecial);
      soundManager.playCelebrate(isSpecial);
    }, 540);
  }, [schedule]);

  // 7-Stage Cryptographically Fair Draw Choreography
  const handleStartDraw = useCallback(() => {
    if (phase !== "idle") return;
    if (!activePrize || remainingForPrize <= 0 || eligibleParticipants.length === 0) {
      return;
    }

    clearSequenceTimers();
    cancelConfettiRef.current?.();

    const drawCount = Math.min(
      state.settings.batchSize,
      remainingForPrize,
      eligibleParticipants.length,
    );

    // FAIRNESS GUARANTEE:
    // Cryptographically pick winner(s) BEFORE physics animation using crypto.getRandomValues()
    // with unbiased rejection sampling. Physics NEVER decides who wins.
    const chosenParticipants = drawSecureWinners(eligibleParticipants, drawCount);
    if (chosenParticipants.length === 0) return;

    const candidates: PendingDrawCandidate[] = chosenParticipants.map((p) => ({
      participant: p,
      isGoldBall: goldenBallSet.has(p.id),
      prize: activePrize,
      status: "pending",
    }));
    pendingRef.current = candidates;

    const isGrand = activePrize.tier === "grand";
    const windMs = Math.round(
      Math.max(5, Math.min(8, state.settings.windDurationSec)) * 1000,
    );

    const startWindAndSpotlight = () => {
      // Stage 2: Wind turbulence from carpet vents (5-8s) + Drumroll
      setPhase("agitating");
      cabinetRef.current?.setPhase("agitating", { isGrand });
      soundManager.playDrumroll();

      // Stage 3: Wind gently subsides, silence/tension chime, golden spotlight sweeps down
      schedule(() => {
        setPhase("spotlight");
        cabinetRef.current?.setPhase("spotlight", { isGrand });
        soundManager.fadeOutDrumroll(650);
        soundManager.playTension();
      }, windMs);

      // Stage 4: Pre-selected winner ball(s) glow gold & ascend up the golden suction tube
      schedule(() => {
        setPhase("ascending");
        soundManager.playSuction();
        cabinetRef.current?.startExtraction(
          candidates.map((c) => c.participant.id),
          isGrand,
        );
      }, windMs + 1380);
    };

    // Stage 1: On first draw of session, cascade all 500 yarn balls down into the chamber
    if (!hasDroppedOnceRef.current) {
      hasDroppedOnceRef.current = true;
      setPhase("cascading");
      cabinetRef.current?.setPhase("cascading", { isGrand });
      cabinetRef.current?.triggerCascadeDrop();
      schedule(startWindAndSpotlight, 1150);
    } else {
      startWindAndSpotlight();
    }
  }, [
    phase,
    activePrize,
    remainingForPrize,
    eligibleParticipants,
    clearSequenceTimers,
    state.settings.batchSize,
    state.settings.windDurationSec,
    goldenBallSet,
    schedule,
  ]);

  // Stage 7A: Confirm winners (plus optionally mark absent people in batch mode)
  const handleConfirmAll = useCallback(
    (absentIds: ReadonlySet<string>) => {
      const current = pendingRef.current;
      if (current.length === 0) return;

      clearSequenceTimers();
      cancelConfettiRef.current?.();
      cancelConfettiRef.current = null;
      soundManager.stopAll();

      const batchId =
        current.length > 1 ? generateSecureId("batch") : undefined;

      commitDrawOutcomes(
        current.map((c) => ({
          participant: c.participant,
          prize: c.prize,
          isGoldBall: c.isGoldBall,
          status: absentIds.has(c.participant.id) ? "redrawn" : "confirmed",
        })),
        batchId,
      );

      pendingRef.current = [];
      setPendingCandidates([]);
      setPhase("idle");
      cabinetRef.current?.setPhase("idle");
    },
    [clearSequenceTimers, commitDrawOutcomes],
  );

  // Stage 7B: Re-draw (winner is absent — ball removed, logged as redrawn, prize count unchanged)
  const handleRedrawAll = useCallback(() => {
    const current = pendingRef.current;
    if (current.length === 0) return;

    clearSequenceTimers();
    cancelConfettiRef.current?.();
    cancelConfettiRef.current = null;
    soundManager.stopAll();

    const batchId = current.length > 1 ? generateSecureId("batch") : undefined;

    commitDrawOutcomes(
      current.map((c) => ({
        participant: c.participant,
        prize: c.prize,
        isGoldBall: c.isGoldBall,
        status: "redrawn",
      })),
      batchId,
    );

    pendingRef.current = [];
    setPendingCandidates([]);
    setPhase("idle");
    cabinetRef.current?.setPhase("idle");
  }, [clearSequenceTimers, commitDrawOutcomes]);

  // Keyboard shortcuts: Space = START / Confirm, F = Fullscreen, R = Re-draw, M = Mute
  useKeyboardShortcuts({
    onSpace: () => {
      if (phase === "idle") {
        handleStartDraw();
      } else if (phase === "revealing" && pendingCandidates.length === 1) {
        handleConfirmAll(new Set());
      }
    },
    onFullscreen: () => void toggleFullscreen(),
    onRedraw: () => {
      if (phase === "revealing") {
        handleRedrawAll();
      }
    },
    onMuteToggle: () => updateSettings({ muted: !state.settings.muted }),
  });

  return (
    <div
      className={`mx-auto flex w-full max-w-[1880px] flex-1 flex-col gap-3 ${
        bigScreenMode ? "h-screen p-3" : "px-5 py-4"
      }`}
    >
      {/* Main Stage Area */}
      <div
        className={`grid flex-1 gap-4 ${
          bigScreenMode
            ? "grid-cols-1"
            : "grid-cols-1 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]"
        }`}
      >
        {/* Centerpiece Atelier Display Vitrine with 500 Yarn Balls */}
        <div className="flex min-h-[540px] flex-1 flex-col">
          <LoomCabinet
            ref={cabinetRef}
            eligibleParticipants={eligibleParticipants}
            goldenBallSet={goldenBallSet}
            phase={phase}
            isGrandPrize={activePrize?.tier === "grand"}
            bigScreenMode={bigScreenMode}
            onExtractionComplete={handleExtractionComplete}
          />
        </div>

        {/* Right Winner Ledger Sidebar (hidden in Big Screen mode) */}
        {!bigScreenMode && (
          <div className="min-h-[360px] lg:max-h-[calc(100vh-180px)]">
            <WinnerSidebar />
          </div>
        )}
      </div>

      {/* Bottom Stage Controls */}
      <DrawControls
        phase={phase}
        activePrize={activePrize}
        remainingForPrize={remainingForPrize}
        eligibleCount={eligibleParticipants.length}
        totalParticipants={state.participants.length}
        effectiveBatchCount={effectiveBatchCount}
        isFullscreen={isFullscreen}
        onStartDraw={handleStartDraw}
        onToggleFullscreen={() => void toggleFullscreen()}
      />

      {/* Full-Screen Yarn Expansion & Unrolling Carpet Winner Reveal */}
      <RevealOverlay
        candidates={pendingCandidates}
        onConfirmAll={handleConfirmAll}
        onRedrawAll={handleRedrawAll}
      />
    </div>
  );
}
