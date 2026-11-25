import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_PRIZES } from "@/config/defaultPrizes";
import { THEME_CONFIG } from "@/config/theme";
import {
  getBundledDataSignature,
  loadInitialParticipants,
  parseUploadedParticipantsJson,
} from "@/lib/loadParticipants";
import {
  assignGoldenBallIds,
  generateSecureId,
} from "@/lib/random";
import { soundManager } from "@/lib/sound";
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
  STATE_VERSION,
} from "@/lib/storage";
import type {
  AppPersistedState,
  DrawLogEntry,
  DrawSettings,
  LoadReport,
  Participant,
  Prize,
  WinnerRecord,
} from "@/types/lottery";

const DEFAULT_SETTINGS: DrawSettings = {
  noDuplicateWinners: true,
  themeMode: "dark",
  muted: false,
  volume: 0.85,
  windDurationSec: 6,
  batchSize: 1,
  claimCountdownSec: 10,
};

function createFreshState(): AppPersistedState {
  const { participants, report } = loadInitialParticipants();
  const prizes = DEFAULT_PRIZES.map((p) => ({ ...p }));
  const goldenBallIds = assignGoldenBallIds(
    participants.map((p) => p.id),
    THEME_CONFIG.yarnBalls.goldBallCount,
  );

  return {
    version: STATE_VERSION,
    dataSignature: getBundledDataSignature(),
    participants,
    loadReport: report,
    prizes,
    activePrizeId: prizes[0]?.id ?? "",
    winners: [],
    logs: [],
    goldenBallIds,
    settings: { ...DEFAULT_SETTINGS },
  };
}

interface LotteryContextValue {
  state: AppPersistedState;
  eligibleParticipants: Participant[];
  goldenBallSet: ReadonlySet<string>;
  activePrize: Prize | null;
  getRemainingCountForPrize: (prizeId: string) => number;
  getWonCountForPrize: (prizeId: string) => number;
  // Participant actions
  uploadParticipantsJson: (jsonText: string) => LoadReport;
  toggleParticipantPresent: (participantId: string) => void;
  setAllParticipantsPresent: (present: boolean) => void;
  addParticipant: (input: {
    id?: string;
    name: string;
    department: string;
    present: boolean;
  }) => { ok: boolean; error?: string };
  updateParticipant: (
    originalId: string,
    updates: { id: string; name: string; department: string; present: boolean },
  ) => { ok: boolean; error?: string };
  deleteParticipant: (participantId: string) => void;
  // Prize actions
  setActivePrizeId: (prizeId: string) => void;
  addPrize: (prize: Omit<Prize, "id">) => void;
  updatePrize: (prizeId: string, updates: Partial<Omit<Prize, "id">>) => void;
  deletePrize: (prizeId: string) => void;
  movePrize: (prizeId: string, direction: "up" | "down") => void;
  // Draw results actions
  commitDrawOutcomes: (
    outcomes: Array<{
      participant: Participant;
      prize: Prize;
      isGoldBall: boolean;
      status: "confirmed" | "redrawn";
    }>,
    batchId?: string,
  ) => void;
  // Settings & Reset
  updateSettings: (partial: Partial<DrawSettings>) => void;
  resetAllData: () => void;
  // Stage Big Screen mode (session UI state)
  bigScreenMode: boolean;
  setBigScreenMode: (value: boolean) => void;
}

const LotteryContext = createContext<LotteryContextValue | null>(null);

export function LotteryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppPersistedState>(() => {
    const saved = loadPersistedState();
    if (saved) {
      const currentSig = getBundledDataSignature();
      if (
        saved.loadReport.source === "data.json" &&
        saved.dataSignature !== currentSig
      ) {
        const fresh = loadInitialParticipants();
        const prevById = new Map(saved.participants.map((p) => [p.id, p]));
        const mergedParticipants = fresh.participants.map((p) => {
          const prev = prevById.get(p.id);
          return prev
            ? {
                ...p,
                present: prev.present,
                disqualified: prev.disqualified,
              }
            : p;
        });
        return {
          ...saved,
          dataSignature: currentSig,
          participants: mergedParticipants,
          loadReport: fresh.report,
          settings: { ...DEFAULT_SETTINGS, ...saved.settings },
        };
      }
      return {
        ...saved,
        settings: { ...DEFAULT_SETTINGS, ...saved.settings },
      };
    }
    return createFreshState();
  });

  const [bigScreenMode, setBigScreenMode] = useState(false);

  // Sync to localStorage on every state update
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Apply theme mode CSS variables onto document root
  useEffect(() => {
    const mode = state.settings.themeMode;
    const palette = THEME_CONFIG.palettes[mode];
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.style.setProperty("--wl-bg", palette.bg);
    root.style.setProperty("--wl-bg-secondary", palette.bgSecondary);
    root.style.setProperty("--wl-surface", palette.surface);
    root.style.setProperty("--wl-surface-elevated", palette.surfaceElevated);
    root.style.setProperty("--wl-text", palette.text);
    root.style.setProperty("--wl-text-muted", palette.textMuted);
    root.style.setProperty("--wl-border", palette.border);
    root.style.setProperty("--wl-border-strong", palette.borderStrong);
    root.style.setProperty("--wl-accent", THEME_CONFIG.accent.primary);
    root.style.setProperty("--wl-accent-light", palette.accentLight);
    root.style.setProperty("--wl-accent-text", palette.accentText);
    root.style.setProperty("--wl-accent-dark", THEME_CONFIG.accent.dark);
    root.style.setProperty("--wl-accent-glow", THEME_CONFIG.accent.glow);
    root.style.setProperty("--wl-font-display", THEME_CONFIG.fonts.display);
    root.style.setProperty("--wl-font-thai", THEME_CONFIG.fonts.thai);
    root.style.setProperty("--wl-font-body", THEME_CONFIG.fonts.body);
  }, [state.settings.themeMode]);

  // Sync Howler audio volume & mute
  useEffect(() => {
    soundManager.setMuted(state.settings.muted);
    soundManager.setVolume(state.settings.volume);
  }, [state.settings.muted, state.settings.volume]);

  const wonParticipantIds = useMemo(
    () => new Set(state.winners.map((w) => w.participantId)),
    [state.winners],
  );

  const eligibleParticipants = useMemo(() => {
    return state.participants.filter((p) => {
      if (!p.present || p.disqualified) return false;
      if (state.settings.noDuplicateWinners && wonParticipantIds.has(p.id)) {
        return false;
      }
      return true;
    });
  }, [state.participants, state.settings.noDuplicateWinners, wonParticipantIds]);

  const goldenBallSet = useMemo(
    () => new Set(state.goldenBallIds),
    [state.goldenBallIds],
  );

  const wonCountByPrize = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of state.winners) {
      map.set(w.prizeId, (map.get(w.prizeId) ?? 0) + 1);
    }
    return map;
  }, [state.winners]);

  const getWonCountForPrize = useCallback(
    (prizeId: string) => wonCountByPrize.get(prizeId) ?? 0,
    [wonCountByPrize],
  );

  const getRemainingCountForPrize = useCallback(
    (prizeId: string) => {
      const prize = state.prizes.find((p) => p.id === prizeId);
      if (!prize) return 0;
      return Math.max(0, prize.count - (wonCountByPrize.get(prizeId) ?? 0));
    },
    [state.prizes, wonCountByPrize],
  );

  const activePrize = useMemo(() => {
    const current = state.prizes.find((p) => p.id === state.activePrizeId);
    if (current) return current;
    return state.prizes[0] ?? null;
  }, [state.prizes, state.activePrizeId]);

  const uploadParticipantsJson = useCallback((jsonText: string): LoadReport => {
    const result = parseUploadedParticipantsJson(jsonText);
    if (result.participants.length > 0 && !result.report.structureError) {
      const newGold = assignGoldenBallIds(
        result.participants.map((p) => p.id),
        THEME_CONFIG.yarnBalls.goldBallCount,
      );
      setState((prev) => ({
        ...prev,
        participants: result.participants,
        loadReport: result.report,
        goldenBallIds: newGold,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        loadReport: result.report,
      }));
    }
    return result.report;
  }, []);

  const toggleParticipantPresent = useCallback((participantId: string) => {
    setState((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.id === participantId ? { ...p, present: !p.present } : p,
      ),
    }));
  }, []);

  const setAllParticipantsPresent = useCallback((present: boolean) => {
    setState((prev) => ({
      ...prev,
      participants: prev.participants.map((p) => ({ ...p, present })),
    }));
  }, []);

  const addParticipant = useCallback(
    (input: { id?: string; name: string; department: string; present: boolean }) => {
      const cleanName = input.name.trim();
      if (!cleanName) {
        return { ok: false, error: "กรุณาระบุชื่อพนักงาน" };
      }

      let resolvedId = (input.id ?? "").trim();
      const existingLower = new Set(state.participants.map((p) => p.id.toLowerCase()));

      if (!resolvedId) {
        let seq = state.participants.length + 1;
        while (existingLower.has(String(seq).toLowerCase())) {
          seq++;
        }
        resolvedId = String(seq);
      } else if (existingLower.has(resolvedId.toLowerCase())) {
        return { ok: false, error: `รหัส "${resolvedId}" มีอยู่แล้วในรายชื่อ` };
      }

      const newParticipant: Participant = {
        id: resolvedId,
        ballLabel:
          resolvedId.length <= 5 ? resolvedId : String(state.participants.length + 1),
        name: cleanName,
        department: input.department.trim(),
        present: input.present,
        disqualified: false,
      };

      setState((prev) => ({
        ...prev,
        participants: [newParticipant, ...prev.participants],
      }));

      return { ok: true };
    },
    [state.participants],
  );

  const updateParticipant = useCallback(
    (
      originalId: string,
      updates: { id: string; name: string; department: string; present: boolean },
    ) => {
      const cleanId = updates.id.trim();
      const cleanName = updates.name.trim();
      if (!cleanId) return { ok: false, error: "กรุณาระบุรหัส (ID)" };
      if (!cleanName) return { ok: false, error: "กรุณาระบุชื่อ-นามสกุล" };

      const duplicate = state.participants.some(
        (p) =>
          p.id !== originalId &&
          p.id.toLowerCase() === cleanId.toLowerCase(),
      );
      if (duplicate) {
        return { ok: false, error: `รหัส "${cleanId}" ซ้ำกับรายการอื่น` };
      }

      setState((prev) => ({
        ...prev,
        participants: prev.participants.map((p, idx) =>
          p.id === originalId
            ? {
                ...p,
                id: cleanId,
                ballLabel: cleanId.length <= 5 ? cleanId : String(idx + 1),
                name: cleanName,
                department: updates.department.trim(),
                present: updates.present,
              }
            : p,
        ),
        goldenBallIds: prev.goldenBallIds.map((gid) =>
          gid === originalId ? cleanId : gid,
        ),
      }));

      return { ok: true };
    },
    [state.participants],
  );

  const deleteParticipant = useCallback((participantId: string) => {
    setState((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== participantId),
      goldenBallIds: prev.goldenBallIds.filter((gid) => gid !== participantId),
    }));
  }, []);

  const setActivePrizeId = useCallback((prizeId: string) => {
    setState((prev) => ({ ...prev, activePrizeId: prizeId }));
  }, []);

  const addPrize = useCallback((prize: Omit<Prize, "id">) => {
    const newPrize: Prize = {
      id: generateSecureId("prize"),
      name: prize.name.trim() || "รางวัลพิเศษ",
      count: Math.max(1, Math.floor(prize.count)),
      tier: prize.tier,
    };
    setState((prev) => ({
      ...prev,
      prizes: [...prev.prizes, newPrize],
      activePrizeId: prev.activePrizeId || newPrize.id,
    }));
  }, []);

  const updatePrize = useCallback(
    (prizeId: string, updates: Partial<Omit<Prize, "id">>) => {
      setState((prev) => ({
        ...prev,
        prizes: prev.prizes.map((p) =>
          p.id === prizeId
            ? {
                ...p,
                ...updates,
                count:
                  updates.count !== undefined
                    ? Math.max(1, Math.floor(updates.count))
                    : p.count,
              }
            : p,
        ),
      }));
    },
    [],
  );

  const deletePrize = useCallback((prizeId: string) => {
    setState((prev) => {
      const nextPrizes = prev.prizes.filter((p) => p.id !== prizeId);
      const nextActive =
        prev.activePrizeId === prizeId
          ? nextPrizes[0]?.id ?? ""
          : prev.activePrizeId;
      return {
        ...prev,
        prizes: nextPrizes,
        activePrizeId: nextActive,
      };
    });
  }, []);

  const movePrize = useCallback((prizeId: string, direction: "up" | "down") => {
    setState((prev) => {
      const idx = prev.prizes.findIndex((p) => p.id === prizeId);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.prizes.length) return prev;
      const next = [...prev.prizes];
      const temp = next[idx]!;
      next[idx] = next[targetIdx]!;
      next[targetIdx] = temp;
      return { ...prev, prizes: next };
    });
  }, []);

  const commitDrawOutcomes = useCallback(
    (
      outcomes: Array<{
        participant: Participant;
        prize: Prize;
        isGoldBall: boolean;
        status: "confirmed" | "redrawn";
      }>,
      batchId?: string,
    ) => {
      if (outcomes.length === 0) return;
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const newWinners: WinnerRecord[] = [];
        const newLogs: DrawLogEntry[] = [];
        const disqualifiedIds = new Set<string>();

        for (const item of outcomes) {
          newLogs.push({
            logId: generateSecureId("log"),
            timestamp: nowIso,
            prizeId: item.prize.id,
            prizeName: item.prize.name,
            prizeTier: item.prize.tier,
            participantId: item.participant.id,
            ballLabel: item.participant.ballLabel,
            participantName: item.participant.name,
            department: item.participant.department,
            isGoldBall: item.isGoldBall,
            status: item.status,
            batchId,
          });

          if (item.status === "confirmed") {
            newWinners.push({
              recordId: generateSecureId("win"),
              prizeId: item.prize.id,
              prizeName: item.prize.name,
              prizeTier: item.prize.tier,
              participantId: item.participant.id,
              ballLabel: item.participant.ballLabel,
              participantName: item.participant.name,
              department: item.participant.department,
              isGoldBall: item.isGoldBall,
              drawnAt: nowIso,
              batchId,
            });
          } else {
            // Absent / re-drawn ball is permanently removed from the chamber and NOT awarded
            disqualifiedIds.add(item.participant.id);
          }
        }

        const updatedParticipants =
          disqualifiedIds.size > 0
            ? prev.participants.map((p) =>
                disqualifiedIds.has(p.id) ? { ...p, disqualified: true } : p,
              )
            : prev.participants;

        const nextWinners = [...newWinners, ...prev.winners];

        // Auto-advance active prize if the current prize is now fully awarded
        let nextActivePrizeId = prev.activePrizeId;
        const currentPrize = prev.prizes.find((p) => p.id === prev.activePrizeId);
        if (currentPrize) {
          const wonNow = nextWinners.filter(
            (w) => w.prizeId === currentPrize.id,
          ).length;
          if (wonNow >= currentPrize.count) {
            const nextAvailable = prev.prizes.find((p) => {
              const count = nextWinners.filter((w) => w.prizeId === p.id).length;
              return count < p.count;
            });
            if (nextAvailable) {
              nextActivePrizeId = nextAvailable.id;
            }
          }
        }

        return {
          ...prev,
          participants: updatedParticipants,
          winners: nextWinners,
          logs: [...newLogs, ...prev.logs],
          activePrizeId: nextActivePrizeId,
        };
      });
    },
    [],
  );

  const updateSettings = useCallback((partial: Partial<DrawSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const resetAllData = useCallback(() => {
    soundManager.stopAll();
    clearPersistedState();
    setState(createFreshState());
  }, []);

  const value = useMemo<LotteryContextValue>(
    () => ({
      state,
      eligibleParticipants,
      goldenBallSet,
      activePrize,
      getRemainingCountForPrize,
      getWonCountForPrize,
      uploadParticipantsJson,
      toggleParticipantPresent,
      setAllParticipantsPresent,
      addParticipant,
      updateParticipant,
      deleteParticipant,
      setActivePrizeId,
      addPrize,
      updatePrize,
      deletePrize,
      movePrize,
      commitDrawOutcomes,
      updateSettings,
      resetAllData,
      bigScreenMode,
      setBigScreenMode,
    }),
    [
      state,
      eligibleParticipants,
      goldenBallSet,
      activePrize,
      getRemainingCountForPrize,
      getWonCountForPrize,
      uploadParticipantsJson,
      toggleParticipantPresent,
      setAllParticipantsPresent,
      addParticipant,
      updateParticipant,
      deleteParticipant,
      setActivePrizeId,
      addPrize,
      updatePrize,
      deletePrize,
      movePrize,
      commitDrawOutcomes,
      updateSettings,
      resetAllData,
      bigScreenMode,
    ],
  );

  return (
    <LotteryContext.Provider value={value}>{children}</LotteryContext.Provider>
  );
}

export function useLottery(): LotteryContextValue {
  const ctx = useContext(LotteryContext);
  if (!ctx) {
    throw new Error("useLottery must be used within a LotteryProvider");
  }
  return ctx;
}
