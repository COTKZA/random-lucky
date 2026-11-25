import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PRIZE_NAME,
  PRIZE_PRESETS,
  STORAGE_VERSION,
} from "@/constants/brand";
import type {
  DrawRecord,
  LuckyDrawSettings,
  Participant,
  PersistedLuckyDrawState,
} from "@/types/luckyDraw";
import { downloadHistoryCsv } from "@/utils/csv";
import {
  getDefaultParticipants,
  parseParticipant,
} from "@/utils/participants";
import { drawRandomWinners } from "@/utils/random";
import { loadLuckyDrawState, saveLuckyDrawState } from "@/utils/storage";

function createInitialState(): PersistedLuckyDrawState {
  const saved = loadLuckyDrawState();
  if (saved) {
    return saved;
  }
  return {
    version: STORAGE_VERSION,
    participants: getDefaultParticipants(),
    history: [],
    settings: {
      prizeName: DEFAULT_PRIZE_NAME,
      prizePresets: PRIZE_PRESETS.map((p) => ({ ...p })),
      drawCount: 1,
      noRepeat: true,
      soundEnabled: true,
    },
  };
}

function sanitizeQuantity(value: number): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }
  const rounded = Math.floor(value);
  if (rounded < 1) {
    return null;
  }
  return Math.min(9999, rounded);
}

export function useLuckyDraw() {
  const [state, setState] = useState<PersistedLuckyDrawState>(() =>
    createInitialState(),
  );
  const [isDrawing, setIsDrawing] = useState(false);
  const [activeRecord, setActiveRecord] = useState<DrawRecord | null>(null);
  const isDrawingRef = useRef(false);
  const latestStateRef = useRef(state);
  const saveTimerRef = useRef<number | null>(null);
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    latestStateRef.current = state;
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      saveLuckyDrawState(latestStateRef.current);
    }, 400);
  }, [state]);

  useEffect(() => {
    const flushPendingSave = () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        saveLuckyDrawState(latestStateRef.current);
      }
    };
    window.addEventListener("beforeunload", flushPendingSave);
    return () => {
      window.removeEventListener("beforeunload", flushPendingSave);
      flushPendingSave();
    };
  }, []);

  const wonRawSet = useMemo(() => {
    const set = new Set<string>();
    for (const record of state.history) {
      for (const winner of record.winners) {
        set.add(winner.raw);
      }
    }
    return set;
  }, [state.history]);

  const prizeAwardedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const record of state.history) {
      counts[record.prizeName] =
        (counts[record.prizeName] ?? 0) + record.winners.length;
    }
    return counts;
  }, [state.history]);

  const activePrizeItem = useMemo(() => {
    const trimmed = state.settings.prizeName.trim();
    return (
      state.settings.prizePresets.find((item) => item.name === trimmed) ?? null
    );
  }, [state.settings.prizeName, state.settings.prizePresets]);

  const activePrizeTotal = activePrizeItem ? activePrizeItem.quantity : null;
  const activePrizeRemaining = activePrizeItem
    ? Math.max(
        0,
        activePrizeItem.quantity -
          (prizeAwardedCounts[activePrizeItem.name] ?? 0),
      )
    : null;

  const eligibleParticipants = useMemo(() => {
    if (!state.settings.noRepeat) {
      return state.participants;
    }
    return state.participants.filter((raw) => !wonRawSet.has(raw));
  }, [state.participants, state.settings.noRepeat, wonRawSet]);

  const totalCount = state.participants.length;
  const remainingCount = eligibleParticipants.length;

  const totalWinnersCount = useMemo(
    () =>
      state.history.reduce((sum, record) => sum + record.winners.length, 0),
    [state.history],
  );

  const lockDraw = useCallback((): boolean => {
    if (isDrawingRef.current) {
      return false;
    }
    isDrawingRef.current = true;
    setIsDrawing(true);
    return true;
  }, []);

  const unlockDraw = useCallback(() => {
    isDrawingRef.current = false;
    setIsDrawing(false);
  }, []);

  const commitDrawWinners = useCallback((): DrawRecord | null => {
    if (activePrizeRemaining !== null && activePrizeRemaining <= 0) {
      return null;
    }

    const currentPool = state.settings.noRepeat
      ? state.participants.filter((raw) => !wonRawSet.has(raw))
      : state.participants;

    const effectiveCount =
      activePrizeRemaining !== null
        ? Math.min(state.settings.drawCount, activePrizeRemaining)
        : state.settings.drawCount;

    const pickedRaw = drawRandomWinners(currentPool, effectiveCount);
    if (pickedRaw.length === 0) {
      return null;
    }

    const winners: Participant[] = pickedRaw.map((raw) =>
      parseParticipant(raw),
    );
    const nextRound =
      state.history.length > 0
        ? Math.max(...state.history.map((r) => r.round)) + 1
        : 1;

    const record: DrawRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      round: nextRound,
      timestamp: new Date().toISOString(),
      prizeName: state.settings.prizeName.trim() || DEFAULT_PRIZE_NAME,
      winners,
    };

    setState((prev) => ({
      ...prev,
      history: [record, ...prev.history],
    }));
    setActiveRecord(record);
    return record;
  }, [
    activePrizeRemaining,
    state.history,
    state.participants,
    state.settings,
    wonRawSet,
  ]);

  const closeWinnerModal = useCallback(() => {
    setActiveRecord(null);
  }, []);

  const updateSettings = useCallback(
    (partial: Partial<LuckyDrawSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
        },
      }));
    },
    [],
  );

  const addPrizePreset = useCallback(
    (
      name: string,
      quantity: number,
    ): { ok: boolean; reason?: "empty" | "duplicate" | "invalidQuantity" } => {
      const trimmed = name.trim();
      if (!trimmed) {
        return { ok: false, reason: "empty" };
      }
      const validQty = sanitizeQuantity(quantity);
      if (validQty === null) {
        return { ok: false, reason: "invalidQuantity" };
      }
      if (state.settings.prizePresets.some((item) => item.name === trimmed)) {
        return { ok: false, reason: "duplicate" };
      }
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          prizePresets: [
            ...prev.settings.prizePresets,
            { name: trimmed, quantity: validQty },
          ],
          prizeName: trimmed,
        },
      }));
      return { ok: true };
    },
    [state.settings.prizePresets],
  );

  const updatePrizePreset = useCallback(
    (
      index: number,
      newName: string,
      newQuantity: number,
    ): {
      ok: boolean;
      reason?: "empty" | "duplicate" | "invalidQuantity" | "invalid";
    } => {
      const trimmed = newName.trim();
      if (!trimmed) {
        return { ok: false, reason: "empty" };
      }
      const validQty = sanitizeQuantity(newQuantity);
      if (validQty === null) {
        return { ok: false, reason: "invalidQuantity" };
      }
      const presets = state.settings.prizePresets;
      if (index < 0 || index >= presets.length) {
        return { ok: false, reason: "invalid" };
      }
      const hasDuplicate = presets.some(
        (item, idx) => idx !== index && item.name === trimmed,
      );
      if (hasDuplicate) {
        return { ok: false, reason: "duplicate" };
      }

      const previousName = presets[index].name;
      setState((prev) => {
        const nextPresets = [...prev.settings.prizePresets];
        if (index < 0 || index >= nextPresets.length) {
          return prev;
        }
        nextPresets[index] = { name: trimmed, quantity: validQty };
        const shouldSyncActive = prev.settings.prizeName === previousName;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            prizePresets: nextPresets,
            prizeName: shouldSyncActive ? trimmed : prev.settings.prizeName,
          },
        };
      });
      return { ok: true };
    },
    [state.settings.prizePresets],
  );

  const deletePrizePreset = useCallback(
    (index: number): { ok: boolean; reason?: "last" | "invalid" } => {
      const presets = state.settings.prizePresets;
      if (index < 0 || index >= presets.length) {
        return { ok: false, reason: "invalid" };
      }
      if (presets.length <= 1) {
        return { ok: false, reason: "last" };
      }

      const removedName = presets[index].name;
      setState((prev) => {
        if (prev.settings.prizePresets.length <= 1) {
          return prev;
        }
        const nextPresets = prev.settings.prizePresets.filter(
          (_, idx) => idx !== index,
        );
        const nextPrizeName =
          prev.settings.prizeName === removedName
            ? nextPresets[0].name
            : prev.settings.prizeName;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            prizePresets: nextPresets,
            prizeName: nextPrizeName,
          },
        };
      });
      return { ok: true };
    },
    [state.settings.prizePresets],
  );

  const replaceParticipants = useCallback((participants: string[]) => {
    setState((prev) => ({
      ...prev,
      participants,
    }));
  }, []);

  const resetToSampleParticipants = useCallback(() => {
    const defaults = getDefaultParticipants();
    setState((prev) => ({
      ...prev,
      participants: defaults,
    }));
    return defaults.length;
  }, []);

  const clearHistory = useCallback(() => {
    setState((prev) => ({
      ...prev,
      history: [],
    }));
    setActiveRecord(null);
  }, []);

  const exportHistoryCsv = useCallback(() => {
    downloadHistoryCsv(state.history);
  }, [state.history]);

  return {
    participants: state.participants,
    history: state.history,
    settings: state.settings,
    eligibleParticipants,
    remainingCount,
    totalCount,
    totalWinnersCount,
    prizeAwardedCounts,
    activePrizeTotal,
    activePrizeRemaining,
    isDrawing,
    activeRecord,
    lockDraw,
    unlockDraw,
    commitDrawWinners,
    closeWinnerModal,
    updateSettings,
    addPrizePreset,
    updatePrizePreset,
    deletePrizePreset,
    replaceParticipants,
    resetToSampleParticipants,
    clearHistory,
    exportHistoryCsv,
  };
}
