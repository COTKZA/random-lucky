import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  formatCountdownDisplay,
  formatStopwatchDisplay,
} from "@/utils/timer";

export type TimerMode = "countdown" | "stopwatch";

export interface UseStageTimerOptions {
  initialMode?: TimerMode;
  initialSeconds?: number;
  autoStart?: boolean;
  urgentThresholdSeconds?: number;
  onUrgentTick?: (remainingSeconds: number) => void;
  onComplete?: () => void;
}

export interface StageTimerController {
  mode: TimerMode;
  initialSeconds: number;
  remainingMs: number;
  elapsedMs: number;
  isRunning: boolean;
  isExpired: boolean;
  progress: number;
  displayText: string;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  setMode: (mode: TimerMode) => void;
  setCountdownSeconds: (seconds: number, startImmediately?: boolean) => void;
  addSeconds: (deltaSeconds: number) => void;
}

interface ActiveSession {
  startTime: number;
  startRemaining: number;
  startElapsed: number;
  mode: TimerMode;
}

function clampInitialSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) {
    return 60;
  }
  return Math.max(1, Math.min(35999, Math.floor(seconds)));
}

/**
 * Drift-free countdown & stopwatch hook driven by Date.now() anchors.
 */
export function useStageTimer(
  options: UseStageTimerOptions = {},
): StageTimerController {
  const {
    initialMode = "countdown",
    initialSeconds: rawInitialSeconds = 60,
    autoStart = false,
    urgentThresholdSeconds = 5,
    onUrgentTick,
    onComplete,
  } = options;

  const safeDefaultSeconds = clampInitialSeconds(rawInitialSeconds);

  const [mode, setModeState] = useState<TimerMode>(initialMode);
  const [initialSeconds, setInitialSeconds] =
    useState<number>(safeDefaultSeconds);
  const [remainingMs, setRemainingMs] = useState<number>(
    safeDefaultSeconds * 1000,
  );
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(autoStart);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [anchorVersion, setAnchorVersion] = useState<number>(0);

  const onUrgentTickRef = useRef(onUrgentTick);
  const onCompleteRef = useRef(onComplete);
  const initialSecondsRef = useRef(safeDefaultSeconds);
  const remainingMsRef = useRef(safeDefaultSeconds * 1000);
  const elapsedMsRef = useRef(0);
  const modeRef = useRef<TimerMode>(initialMode);
  const isRunningRef = useRef<boolean>(autoStart);
  const activeSessionRef = useRef<ActiveSession | null>(null);
  const lastUrgentSecondRef = useRef<number | null>(null);
  const completedFiredRef = useRef<boolean>(false);

  useEffect(() => {
    onUrgentTickRef.current = onUrgentTick;
    onCompleteRef.current = onComplete;
  }, [onComplete, onUrgentTick]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) {
      activeSessionRef.current = null;
      return;
    }

    const startTime = Date.now();
    const startRemaining = remainingMsRef.current;
    const startElapsed = elapsedMsRef.current;
    const sessionMode = mode;

    activeSessionRef.current = {
      startTime,
      startRemaining,
      startElapsed,
      mode: sessionMode,
    };

    const tick = () => {
      const delta = Date.now() - startTime;
      if (sessionMode === "countdown") {
        const nextRemaining = Math.max(0, startRemaining - delta);
        remainingMsRef.current = nextRemaining;
        setRemainingMs(nextRemaining);

        if (nextRemaining <= 0) {
          activeSessionRef.current = null;
          isRunningRef.current = false;
          setIsRunning(false);
          setIsExpired(true);
          if (!completedFiredRef.current) {
            completedFiredRef.current = true;
            onCompleteRef.current?.();
          }
          return;
        }

        const wholeSeconds = Math.ceil(nextRemaining / 1000);
        if (
          wholeSeconds >= 1 &&
          wholeSeconds <= urgentThresholdSeconds &&
          wholeSeconds !== lastUrgentSecondRef.current
        ) {
          lastUrgentSecondRef.current = wholeSeconds;
          onUrgentTickRef.current?.(wholeSeconds);
        }
      } else {
        const nextElapsed = startElapsed + delta;
        elapsedMsRef.current = nextElapsed;
        setElapsedMs(nextElapsed);
      }
    };

    const intervalId = window.setInterval(tick, 100);
    return () => {
      activeSessionRef.current = null;
      window.clearInterval(intervalId);
    };
  }, [anchorVersion, isRunning, mode, urgentThresholdSeconds]);

  const flushSessionSnapshot = useCallback(() => {
    const session = activeSessionRef.current;
    if (!session) {
      return;
    }
    const delta = Date.now() - session.startTime;
    if (session.mode === "countdown") {
      const nextRemaining = Math.max(0, session.startRemaining - delta);
      remainingMsRef.current = nextRemaining;
      setRemainingMs(nextRemaining);
    } else {
      const nextElapsed = session.startElapsed + delta;
      elapsedMsRef.current = nextElapsed;
      setElapsedMs(nextElapsed);
    }
    activeSessionRef.current = null;
  }, []);

  const start = useCallback(() => {
    if (modeRef.current === "countdown" && remainingMsRef.current <= 0) {
      const fullMs = initialSecondsRef.current * 1000;
      remainingMsRef.current = fullMs;
      setRemainingMs(fullMs);
      setIsExpired(false);
      completedFiredRef.current = false;
      lastUrgentSecondRef.current = null;
    }
    isRunningRef.current = true;
    setIsRunning(true);
    setAnchorVersion((v) => v + 1);
  }, []);

  const pause = useCallback(() => {
    flushSessionSnapshot();
    isRunningRef.current = false;
    setIsRunning(false);
  }, [flushSessionSnapshot]);

  const toggle = useCallback(() => {
    if (isRunningRef.current) {
      pause();
    } else {
      start();
    }
  }, [pause, start]);

  const reset = useCallback(() => {
    activeSessionRef.current = null;
    isRunningRef.current = false;
    setIsRunning(false);
    setIsExpired(false);
    completedFiredRef.current = false;
    lastUrgentSecondRef.current = null;

    if (modeRef.current === "countdown") {
      const fullMs = initialSecondsRef.current * 1000;
      remainingMsRef.current = fullMs;
      setRemainingMs(fullMs);
    } else {
      elapsedMsRef.current = 0;
      setElapsedMs(0);
    }
  }, []);

  const setMode = useCallback((nextMode: TimerMode) => {
    activeSessionRef.current = null;
    isRunningRef.current = false;
    modeRef.current = nextMode;
    setIsRunning(false);
    setIsExpired(false);
    completedFiredRef.current = false;
    lastUrgentSecondRef.current = null;
    setModeState(nextMode);

    if (nextMode === "countdown") {
      const fullMs = initialSecondsRef.current * 1000;
      remainingMsRef.current = fullMs;
      setRemainingMs(fullMs);
    } else {
      elapsedMsRef.current = 0;
      setElapsedMs(0);
    }
  }, []);

  const setCountdownSeconds = useCallback(
    (seconds: number, startImmediately = false) => {
      const safeSeconds = clampInitialSeconds(seconds);
      activeSessionRef.current = null;
      modeRef.current = "countdown";
      initialSecondsRef.current = safeSeconds;
      const fullMs = safeSeconds * 1000;
      remainingMsRef.current = fullMs;

      setModeState("countdown");
      setInitialSeconds(safeSeconds);
      setRemainingMs(fullMs);
      setIsExpired(false);
      completedFiredRef.current = false;
      lastUrgentSecondRef.current = null;

      isRunningRef.current = startImmediately;
      setIsRunning(startImmediately);
      if (startImmediately) {
        setAnchorVersion((v) => v + 1);
      }
    },
    [],
  );

  const addSeconds = useCallback(
    (deltaSeconds: number) => {
      if (modeRef.current !== "countdown" || !Number.isFinite(deltaSeconds)) {
        return;
      }

      flushSessionSnapshot();
      const nextMs = Math.max(
        0,
        Math.min(35999 * 1000, remainingMsRef.current + deltaSeconds * 1000),
      );
      remainingMsRef.current = nextMs;
      setRemainingMs(nextMs);

      if (nextMs > initialSecondsRef.current * 1000) {
        const nextTotalSeconds = Math.ceil(nextMs / 1000);
        initialSecondsRef.current = nextTotalSeconds;
        setInitialSeconds(nextTotalSeconds);
      }

      if (nextMs > 0) {
        setIsExpired(false);
        completedFiredRef.current = false;
        lastUrgentSecondRef.current = null;
        if (isRunningRef.current) {
          setAnchorVersion((v) => v + 1);
        }
      } else {
        isRunningRef.current = false;
        setIsRunning(false);
        setIsExpired(true);
      }
    },
    [flushSessionSnapshot],
  );

  const progress = useMemo(() => {
    if (mode !== "countdown") {
      return 0;
    }
    const totalMs = Math.max(1, initialSeconds * 1000);
    return Math.max(0, Math.min(1, remainingMs / totalMs));
  }, [initialSeconds, mode, remainingMs]);

  const displayText = useMemo(() => {
    if (mode === "countdown") {
      return formatCountdownDisplay(remainingMs);
    }
    return formatStopwatchDisplay(elapsedMs, false);
  }, [elapsedMs, mode, remainingMs]);

  return {
    mode,
    initialSeconds,
    remainingMs,
    elapsedMs,
    isRunning,
    isExpired,
    progress,
    displayText,
    start,
    pause,
    toggle,
    reset,
    setMode,
    setCountdownSeconds,
    addSeconds,
  };
}
