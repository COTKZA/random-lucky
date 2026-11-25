import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_CLAIM_TIMER_SECONDS,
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
  filterParticipantsByDepartments,
  getDepartmentStats,
  getDefaultParticipants,
  parseParticipant,
} from "@/utils/participants";
import { drawRandomWinners } from "@/utils/random";
import { loadLuckyDrawState, saveLuckyDrawState } from "@/utils/storage";
import { sanitizeTimerSeconds } from "@/utils/timer";

function createInitialState(): PersistedLuckyDrawState {
  const saved = loadLuckyDrawState();
  if (saved) {
    return saved;
  }
  return {
    version: STORAGE_VERSION,
    participants: getDefaultParticipants(),
    history: [],
    excludedParticipants: [],
    settings: {
      prizeName: DEFAULT_PRIZE_NAME,
      prizePresets: PRIZE_PRESETS.map((p) => ({ ...p })),
      drawCount: 1,
      noRepeat: true,
      soundEnabled: true,
      selectedDepartments: [],
      autoAdvancePrize: false,
      capsuleShakeCount: 3,
      animationSpeed: "normal",
      backgroundTheme: "aurora-village",
      claimTimerEnabled: true,
      claimTimerSeconds: DEFAULT_CLAIM_TIMER_SECONDS,
      claimTimerAutoStart: true,
      claimTimerAutoRedraw: true,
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

function sanitizeDrawCount(value: number): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }
  const rounded = Math.floor(value);
  if (rounded < 1) {
    return null;
  }
  return Math.min(50, rounded);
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

  const excludedSet = useMemo(
    () => new Set<string>(state.excludedParticipants),
    [state.excludedParticipants],
  );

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

  const eligibleBeforeDepartmentFilter = useMemo(() => {
    return state.participants.filter((raw) => {
      if (excludedSet.has(raw)) return false;
      if (state.settings.noRepeat && wonRawSet.has(raw)) return false;
      return true;
    });
  }, [excludedSet, state.participants, state.settings.noRepeat, wonRawSet]);

  const eligibleBeforeDeptSet = useMemo(
    () => new Set<string>(eligibleBeforeDepartmentFilter),
    [eligibleBeforeDepartmentFilter],
  );

  const departmentStats = useMemo(
    () => getDepartmentStats(state.participants, eligibleBeforeDeptSet),
    [eligibleBeforeDeptSet, state.participants],
  );

  const eligibleParticipants = useMemo(
    () =>
      filterParticipantsByDepartments(
        eligibleBeforeDepartmentFilter,
        state.settings.selectedDepartments,
      ),
    [eligibleBeforeDepartmentFilter, state.settings.selectedDepartments],
  );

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

  const commitDrawWinners = useCallback((): {
    record: DrawRecord;
    autoAdvancedTo: string | null;
  } | null => {
    if (activePrizeRemaining !== null && activePrizeRemaining <= 0) {
      return null;
    }

    const effectiveCount =
      activePrizeRemaining !== null
        ? Math.min(state.settings.drawCount, activePrizeRemaining)
        : state.settings.drawCount;

    const pickedRaw = drawRandomWinners(eligibleParticipants, effectiveCount);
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

    const currentPrizeName =
      state.settings.prizeName.trim() || DEFAULT_PRIZE_NAME;

    const record: DrawRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      round: nextRound,
      timestamp: new Date().toISOString(),
      prizeName: currentPrizeName,
      winners,
    };

    let autoAdvancedTo: string | null = null;
    if (
      state.settings.autoAdvancePrize &&
      activePrizeItem &&
      activePrizeRemaining !== null &&
      activePrizeRemaining - winners.length <= 0
    ) {
      const updatedAwarded = {
        ...prizeAwardedCounts,
        [currentPrizeName]:
          (prizeAwardedCounts[currentPrizeName] ?? 0) + winners.length,
      };
      const currentIdx = state.settings.prizePresets.findIndex(
        (p) => p.name === activePrizeItem.name,
      );
      const ordered = [
        ...state.settings.prizePresets.slice(currentIdx + 1),
        ...state.settings.prizePresets.slice(0, Math.max(0, currentIdx)),
      ];
      const nextAvailable = ordered.find(
        (p) => p.quantity - (updatedAwarded[p.name] ?? 0) > 0,
      );
      if (nextAvailable) {
        autoAdvancedTo = nextAvailable.name;
      }
    }

    setState((prev) => ({
      ...prev,
      history: [record, ...prev.history],
      settings: autoAdvancedTo
        ? { ...prev.settings, prizeName: autoAdvancedTo }
        : prev.settings,
    }));
    setActiveRecord(record);
    return { record, autoAdvancedTo };
  }, [
    activePrizeItem,
    activePrizeRemaining,
    eligibleParticipants,
    prizeAwardedCounts,
    state.history,
    state.settings,
  ]);

  const closeWinnerModal = useCallback(() => {
    setActiveRecord(null);
  }, []);

  const updateSettings = useCallback(
    (partial: Partial<LuckyDrawSettings>) => {
      setState((prev) => {
        const nextDrawCount =
          partial.drawCount !== undefined
            ? sanitizeDrawCount(partial.drawCount) ?? prev.settings.drawCount
            : prev.settings.drawCount;
        const nextClaimTimerSeconds =
          partial.claimTimerSeconds !== undefined
            ? sanitizeTimerSeconds(
                partial.claimTimerSeconds,
                prev.settings.claimTimerSeconds,
                5,
                300,
              )
            : prev.settings.claimTimerSeconds;
        return {
          ...prev,
          settings: {
            ...prev.settings,
            ...partial,
            drawCount: nextDrawCount,
            claimTimerSeconds: nextClaimTimerSeconds,
          },
        };
      });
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

  const reorderPrizePreset = useCallback(
    (fromIndex: number, toIndex: number) => {
      setState((prev) => {
        const list = [...prev.settings.prizePresets];
        if (
          fromIndex < 0 ||
          fromIndex >= list.length ||
          toIndex < 0 ||
          toIndex >= list.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const [moved] = list.splice(fromIndex, 1);
        list.splice(toIndex, 0, moved);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            prizePresets: list,
          },
        };
      });
    },
    [],
  );

  const selectNextAvailablePrize = useCallback((): string | null => {
    const presets = state.settings.prizePresets;
    const currentIdx = presets.findIndex(
      (p) => p.name === state.settings.prizeName.trim(),
    );
    const ordered = [
      ...presets.slice(currentIdx + 1),
      ...presets.slice(0, Math.max(0, currentIdx)),
    ];
    const nextItem = ordered.find(
      (p) => p.quantity - (prizeAwardedCounts[p.name] ?? 0) > 0,
    );
    if (!nextItem) {
      return null;
    }
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        prizeName: nextItem.name,
      },
    }));
    return nextItem.name;
  }, [prizeAwardedCounts, state.settings.prizeName, state.settings.prizePresets]);

  const rerollWinner = useCallback(
    (
      recordId: string,
      winnerIndex: number,
      excludeAbsent = true,
    ): { ok: boolean; replacement?: Participant; absent?: Participant } => {
      const targetRecord = state.history.find((r) => r.id === recordId);
      if (
        !targetRecord ||
        winnerIndex < 0 ||
        winnerIndex >= targetRecord.winners.length
      ) {
        return { ok: false };
      }

      const absentWinner = targetRecord.winners[winnerIndex];
      const existingInRecord = new Set(targetRecord.winners.map((w) => w.raw));
      const pool = eligibleParticipants.filter(
        (raw) => !existingInRecord.has(raw),
      );
      const picked = drawRandomWinners(pool, 1);
      if (picked.length === 0) {
        return { ok: false };
      }

      const replacement = parseParticipant(picked[0]);
      const updatedWinners = targetRecord.winners.map((w, idx) =>
        idx === winnerIndex ? replacement : w,
      );
      const updatedRecord: DrawRecord = {
        ...targetRecord,
        winners: updatedWinners,
      };

      setState((prev) => ({
        ...prev,
        history: prev.history.map((r) =>
          r.id === recordId ? updatedRecord : r,
        ),
        excludedParticipants:
          excludeAbsent && !prev.excludedParticipants.includes(absentWinner.raw)
            ? [absentWinner.raw, ...prev.excludedParticipants]
            : prev.excludedParticipants,
      }));

      setActiveRecord((prev) =>
        prev && prev.id === recordId ? updatedRecord : prev,
      );

      return { ok: true, replacement, absent: absentWinner };
    },
    [eligibleParticipants, state.history],
  );

  const undoLastRound = useCallback((): DrawRecord | null => {
    if (state.history.length === 0) {
      return null;
    }
    const undone = state.history[0];
    setState((prev) => ({
      ...prev,
      history: prev.history.slice(1),
    }));
    setActiveRecord((prev) => (prev && prev.id === undone.id ? null : prev));
    return undone;
  }, [state.history]);

  const forfeitWinner = useCallback(
    (
      recordId: string,
      winnerIndex: number,
      restorePrizeName = false,
    ): { ok: boolean; forfeited?: Participant; roundRemoved?: boolean } => {
      const targetRecord = state.history.find((r) => r.id === recordId);
      if (
        !targetRecord ||
        winnerIndex < 0 ||
        winnerIndex >= targetRecord.winners.length
      ) {
        return { ok: false };
      }

      const forfeited = targetRecord.winners[winnerIndex];
      const remainingWinners = targetRecord.winners.filter(
        (_, idx) => idx !== winnerIndex,
      );
      const roundRemoved = remainingWinners.length === 0;
      const updatedRecord: DrawRecord | null = roundRemoved
        ? null
        : { ...targetRecord, winners: remainingWinners };

      setState((prev) => ({
        ...prev,
        history: roundRemoved
          ? prev.history.filter((r) => r.id !== recordId)
          : prev.history.map((r) =>
              r.id === recordId && updatedRecord ? updatedRecord : r,
            ),
        excludedParticipants: prev.excludedParticipants.includes(forfeited.raw)
          ? prev.excludedParticipants
          : [forfeited.raw, ...prev.excludedParticipants],
        settings: restorePrizeName
          ? { ...prev.settings, prizeName: targetRecord.prizeName }
          : prev.settings,
      }));

      setActiveRecord((prev) => {
        if (!prev || prev.id !== recordId) {
          return prev;
        }
        return updatedRecord;
      });

      return { ok: true, forfeited, roundRemoved };
    },
    [state.history],
  );

  const forfeitRoundForRedraw = useCallback(
    (
      recordId: string,
    ): { ok: boolean; forfeitedWinners: Participant[]; prizeName: string } => {
      const targetRecord = state.history.find((r) => r.id === recordId);
      if (!targetRecord) {
        return { ok: false, forfeitedWinners: [], prizeName: "" };
      }

      const forfeitedWinners = targetRecord.winners;

      setState((prev) => {
        const existingExcluded = new Set(prev.excludedParticipants);
        const newlyExcluded: string[] = [];
        for (const winner of forfeitedWinners) {
          if (!existingExcluded.has(winner.raw)) {
            existingExcluded.add(winner.raw);
            newlyExcluded.push(winner.raw);
          }
        }
        return {
          ...prev,
          history: prev.history.filter((r) => r.id !== recordId),
          excludedParticipants: [
            ...newlyExcluded,
            ...prev.excludedParticipants,
          ],
          settings: {
            ...prev.settings,
            prizeName: targetRecord.prizeName,
          },
        };
      });

      setActiveRecord((prev) => (prev && prev.id === recordId ? null : prev));

      return {
        ok: true,
        forfeitedWinners,
        prizeName: targetRecord.prizeName,
      };
    },
    [state.history],
  );

  const restoreExcludedParticipant = useCallback((raw: string) => {
    setState((prev) => ({
      ...prev,
      excludedParticipants: prev.excludedParticipants.filter(
        (item) => item !== raw,
      ),
    }));
  }, []);

  const clearExcludedParticipants = useCallback(() => {
    setState((prev) => ({
      ...prev,
      excludedParticipants: [],
    }));
  }, []);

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
    excludedParticipants: state.excludedParticipants,
    settings: state.settings,
    eligibleParticipants,
    departmentStats,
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
    reorderPrizePreset,
    selectNextAvailablePrize,
    rerollWinner,
    undoLastRound,
    forfeitWinner,
    forfeitRoundForRedraw,
    restoreExcludedParticipant,
    clearExcludedParticipants,
    replaceParticipants,
    resetToSampleParticipants,
    clearHistory,
    exportHistoryCsv,
  };
}
