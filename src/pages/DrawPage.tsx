import { useCallback, useEffect, useRef, useState } from "react";
import { useBeforeUnload, useBlocker } from "react-router";
import { DrawControls } from "@/components/draw/DrawControls";
import { LeaveDrawModal } from "@/components/draw/LeaveDrawModal";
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
import type { DockedBallEvent } from "@/physics/LoomEngine";
import type { DrawPhase, PendingDrawCandidate } from "@/types/lottery";

function getRouteDestinationLabel(pathname: string): string {
  switch (pathname) {
    case "/":
      return "หน้าแรก (Welcome)";
    case "/participants":
      return "หน้ารายชื่อพนักงาน";
    case "/setup":
      return "หน้าตั้งค่า";
    case "/results":
      return "หน้าสรุปผลรางวัล";
    case "/admin":
      return "หน้าเข้าสู่ระบบผู้จัดงาน";
    default:
      return pathname;
  }
}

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
  const [dockedBalls, setDockedBalls] = useState<DockedBallEvent[]>([]);
  const [isRevealExpired, setIsRevealExpired] = useState(false);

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

  // Fires right as the ball rockets upward through the transparent glass tube
  const handleBallShootStart = useCallback(() => {
    soundManager.playSuction();
  }, []);

  // Fires as each winning ball exits the top of the glass tube into the showcase tray
  const handleBallDocked = useCallback((ball: DockedBallEvent) => {
    setDockedBalls((prev) => {
      if (prev.some((b) => b.participantId === ball.participantId)) {
        return prev;
      }
      return [...prev, ball];
    });
  }, []);

  // Triggered once the final extracted ball finishes shooting through the top glass tube
  const handleExtractionComplete = useCallback(() => {
    const picked = pendingRef.current;
    if (picked.length === 0) {
      setPhase("idle");
      return;
    }

    const isSpecial =
      picked[0]?.prize.tier === "grand" || picked.some((c) => c.isGoldBall);
    const trayPauseMs = picked.length > 1 ? 420 : 180;

    schedule(() => {
      setPhase("revealing");
      cabinetRef.current?.setPhase("revealing", { isGrand: isSpecial });
      setPendingCandidates(picked);
      soundManager.playBallPop();

      // Fire carpet ribbon confetti + celebration music right as the carpet unfurls
      schedule(() => {
        cancelConfettiRef.current?.();
        cancelConfettiRef.current = fireYarnConfetti(isSpecial);
        soundManager.playCelebrate(isSpecial);
      }, 500);
    }, trayPauseMs);
  }, [schedule]);

  // Cryptographically Fair 5-Beat Theatrical Draw Choreography
  const handleStartDraw = useCallback(() => {
    if (phase !== "idle") return;
    if (!activePrize || remainingForPrize <= 0 || eligibleParticipants.length === 0) {
      return;
    }

    clearSequenceTimers();
    cancelConfettiRef.current?.();
    setDockedBalls([]);
    setIsRevealExpired(false);

    const drawCount = Math.min(
      state.settings.batchSize,
      remainingForPrize,
      eligibleParticipants.length,
    );

    // FAIRNESS GUARANTEE:
    // Winner(s) are selected upfront with crypto.getRandomValues() + rejection sampling.
    // Physics & spotlight never decide who wins.
    const chosenParticipants = drawSecureWinners(eligibleParticipants, drawCount);
    if (chosenParticipants.length === 0) return;

    const candidates: PendingDrawCandidate[] = chosenParticipants.map((p) => ({
      participant: p,
      isGoldBall: goldenBallSet.has(p.id),
      prize: activePrize,
      status: "pending",
    }));
    pendingRef.current = candidates;

    const winnerIds = candidates.map((c) => c.participant.id);
    const isGrand = activePrize.tier === "grand";
    const windMs = Math.round(
      Math.max(5, Math.min(8, state.settings.windDurationSec)) * 1000,
    );
    const spotlightMs = isGrand ? 1850 : 1500;

    const startWindAndSpotlight = () => {
      // Beat 1: Two-Stage Wind (Burst Bounce -> Accelerating Cyclone Vortex) + Drumroll
      setPhase("agitating");
      cabinetRef.current?.setPhase("agitating", {
        isGrand,
        windDurationMs: windMs,
      });
      soundManager.playDrumroll();

      // Beat 2: Hunting Spotlight sweeps across chamber and locks directly onto winner ball
      schedule(() => {
        setPhase("spotlight");
        cabinetRef.current?.setPhase("spotlight", {
          isGrand,
          targetWinnerIds: winnerIds,
          spotlightDurationMs: spotlightMs,
        });
        soundManager.fadeOutDrumroll(650);
        soundManager.playTension();
      }, windMs);

      // Beat 3 & 4: Mid-Air Number Tease (#252) -> High-Speed Glass Pneumatic Tube Suction
      schedule(() => {
        setPhase("ascending");
        cabinetRef.current?.startExtraction(winnerIds, isGrand);
      }, windMs + spotlightMs);
    };

    if (!hasDroppedOnceRef.current) {
      hasDroppedOnceRef.current = true;
      setPhase("cascading");
      cabinetRef.current?.setPhase("cascading", { isGrand });
      cabinetRef.current?.triggerCascadeDrop();
      schedule(startWindAndSpotlight, 1100);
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
      setDockedBalls([]);
      setIsRevealExpired(false);
      setPhase("idle");
      cabinetRef.current?.setPhase("idle");
    },
    [clearSequenceTimers, commitDrawOutcomes],
  );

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
    setDockedBalls([]);
    setIsRevealExpired(false);
    setPhase("idle");
    cabinetRef.current?.setPhase("idle");
  }, [clearSequenceTimers, commitDrawOutcomes]);

  // Guard browser tab close / page reload while on /draw
  useBeforeUnload(
    useCallback((event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    }, []),
  );

  // Guard in-app route transitions & browser back/forward while on /draw
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname,
  );
  const isLeaveBlocked = blocker.state === "blocked";
  const blockedLocationState =
    blocker.state === "blocked"
      ? (blocker.location.state as { lockAdminOnArrive?: boolean } | null)
      : null;
  const isLoggingOutOnLeave = Boolean(blockedLocationState?.lockAdminOnArrive);
  const blockedTargetLabel =
    blocker.state === "blocked"
      ? getRouteDestinationLabel(blocker.location.pathname)
      : undefined;

  useKeyboardShortcuts({
    onSpace: () => {
      if (isLeaveBlocked) return;
      if (phase === "idle") {
        handleStartDraw();
      } else if (
        phase === "revealing" &&
        pendingCandidates.length === 1 &&
        !isRevealExpired
      ) {
        handleConfirmAll(new Set());
      }
    },
    onFullscreen: () => void toggleFullscreen(),
    onRedraw: () => {
      if (isLeaveBlocked) return;
      if (phase === "revealing") {
        handleRedrawAll();
      }
    },
    onMuteToggle: () => updateSettings({ muted: !state.settings.muted }),
  });

  // Auto-Cinema Focus: gently dim surrounding chrome during climax spotlight & tube extraction
  const cinemaFocus = phase === "spotlight" || phase === "ascending";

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
        {/* Centerpiece Atelier Display Vitrine with 534 Yarn Balls + Glass Suction Conduit */}
        <div className="flex min-h-[540px] flex-1 flex-col">
          <LoomCabinet
            ref={cabinetRef}
            eligibleParticipants={eligibleParticipants}
            goldenBallSet={goldenBallSet}
            phase={phase}
            windDurationSec={state.settings.windDurationSec}
            isGrandPrize={activePrize?.tier === "grand"}
            bigScreenMode={bigScreenMode}
            dockedBalls={dockedBalls}
            onBallShootStart={handleBallShootStart}
            onBallDocked={handleBallDocked}
            onExtractionComplete={handleExtractionComplete}
          />
        </div>

        {/* Right Winner Ledger Sidebar (dims smoothly during Auto-Cinema Focus) */}
        {!bigScreenMode && (
          <div
            className={`min-h-[360px] transition-opacity duration-500 lg:max-h-[calc(100vh-180px)] ${
              cinemaFocus ? "opacity-35" : "opacity-100"
            }`}
          >
            <WinnerSidebar />
          </div>
        )}
      </div>

      {/* Bottom Stage Controls (dims smoothly during Auto-Cinema Focus) */}
      <div
        className={`transition-opacity duration-500 ${
          cinemaFocus ? "opacity-40" : "opacity-100"
        }`}
      >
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
      </div>

      {/* Full-Screen Yarn Expansion & Unrolling Carpet Winner Reveal */}
      <RevealOverlay
        candidates={pendingCandidates}
        claimCountdownSec={state.settings.claimCountdownSec}
        onConfirmAll={handleConfirmAll}
        onRedrawAll={handleRedrawAll}
        onTimeExpiredChange={setIsRevealExpired}
      />

      {/* Navigation & Logout Confirmation Modal while on /draw */}
      <LeaveDrawModal
        open={isLeaveBlocked}
        isDrawInProgress={phase !== "idle"}
        isLoggingOut={isLoggingOutOnLeave}
        targetLabel={blockedTargetLabel}
        onStay={() => {
          if (blocker.state === "blocked") {
            blocker.reset();
          }
        }}
        onLeave={() => {
          if (blocker.state === "blocked") {
            blocker.proceed();
          }
        }}
      />
    </div>
  );
}
