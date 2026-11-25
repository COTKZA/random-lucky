import {
  DEFAULT_CLAIM_TIMER_SECONDS,
  DEFAULT_PRIZE_NAME,
  PRIZE_PRESETS,
  STORAGE_KEY,
  STORAGE_VERSION,
} from "@/constants/brand";
import type {
  AnimationSpeed,
  BackgroundTheme,
  CapsuleShakeCount,
  DrawCount,
  DrawRecord,
  LuckyDrawSettings,
  Participant,
  PersistedLuckyDrawState,
  PrizeItem,
} from "@/types/luckyDraw";
import { getDefaultParticipants } from "@/utils/participants";
import { sanitizeTimerSeconds } from "@/utils/timer";

const LEGACY_PLACEHOLDER_REGEX = /^TCM-\d{3}\s+พนักงานคนที่\s+\d+/;

function isLegacyPlaceholderList(participants: readonly string[]): boolean {
  return (
    participants.length > 0 &&
    participants.every((item) => LEGACY_PLACEHOLDER_REGEX.test(item))
  );
}

function normalizeDrawCount(value: unknown): DrawCount {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 1;
  }
  return Math.max(1, Math.min(50, Math.floor(value)));
}

function normalizeSelectedDepartments(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of input) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result;
}

function normalizeShakeCount(value: unknown): CapsuleShakeCount {
  if (value === 0 || value === 3 || value === 5) {
    return value;
  }
  return 3;
}

function normalizeAnimationSpeed(value: unknown): AnimationSpeed {
  if (value === "slow" || value === "normal" || value === "fast") {
    return value;
  }
  return "normal";
}

function normalizeBackgroundTheme(value: unknown): BackgroundTheme {
  if (
    value === "aurora-village" ||
    value === "royal-gala" ||
    value === "winter-minimal"
  ) {
    return value;
  }
  return "aurora-village";
}

function normalizeWinner(input: unknown): Participant | null {
  if (!input || typeof input !== "object") {
    return null;
  }
  const obj = input as Record<string, unknown>;
  if (typeof obj.raw !== "string" || typeof obj.name !== "string") {
    return null;
  }
  return {
    raw: obj.raw,
    code: typeof obj.code === "string" ? obj.code : "",
    name: obj.name,
    department: typeof obj.department === "string" ? obj.department : "",
  };
}

function normalizeRecord(input: unknown): DrawRecord | null {
  if (!input || typeof input !== "object") {
    return null;
  }
  const obj = input as Record<string, unknown>;
  if (
    typeof obj.id !== "string" ||
    typeof obj.round !== "number" ||
    typeof obj.timestamp !== "string" ||
    typeof obj.prizeName !== "string" ||
    !Array.isArray(obj.winners)
  ) {
    return null;
  }

  const winners: Participant[] = [];
  for (const w of obj.winners) {
    const normalized = normalizeWinner(w);
    if (normalized) {
      winners.push(normalized);
    }
  }

  return {
    id: obj.id,
    round: obj.round,
    timestamp: obj.timestamp,
    prizeName: obj.prizeName,
    winners,
  };
}

function clampPrizeQuantity(value: unknown, fallback = 1): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(1, Math.min(9999, Math.floor(value)));
}

function normalizePrizePresets(input: unknown): PrizeItem[] {
  if (!Array.isArray(input)) {
    return PRIZE_PRESETS.map((p) => ({ ...p }));
  }
  const seen = new Set<string>();
  const normalized: PrizeItem[] = [];
  for (const item of input) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        const matchingDefault = PRIZE_PRESETS.find((p) => p.name === trimmed);
        normalized.push({
          name: trimmed,
          quantity: matchingDefault?.quantity ?? 1,
        });
      }
    } else if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      if (typeof obj.name === "string") {
        const trimmed = obj.name.trim();
        if (trimmed.length > 0 && !seen.has(trimmed)) {
          seen.add(trimmed);
          normalized.push({
            name: trimmed,
            quantity: clampPrizeQuantity(obj.quantity, 1),
          });
        }
      }
    }
  }
  return normalized.length > 0
    ? normalized
    : PRIZE_PRESETS.map((p) => ({ ...p }));
}

function normalizeSettings(input: unknown): LuckyDrawSettings {
  const obj =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  const hasAutoRedrawFlag = typeof obj.claimTimerAutoRedraw === "boolean";
  const rawClaimSeconds = obj.claimTimerSeconds;
  const claimTimerSeconds =
    !hasAutoRedrawFlag && rawClaimSeconds === 30
      ? DEFAULT_CLAIM_TIMER_SECONDS
      : typeof rawClaimSeconds === "number"
        ? sanitizeTimerSeconds(
            rawClaimSeconds,
            DEFAULT_CLAIM_TIMER_SECONDS,
            5,
            300,
          )
        : DEFAULT_CLAIM_TIMER_SECONDS;

  return {
    prizeName:
      typeof obj.prizeName === "string" && obj.prizeName.trim().length > 0
        ? obj.prizeName
        : DEFAULT_PRIZE_NAME,
    prizePresets: normalizePrizePresets(obj.prizePresets),
    drawCount: normalizeDrawCount(obj.drawCount),
    noRepeat: typeof obj.noRepeat === "boolean" ? obj.noRepeat : true,
    soundEnabled:
      typeof obj.soundEnabled === "boolean" ? obj.soundEnabled : true,
    selectedDepartments: normalizeSelectedDepartments(obj.selectedDepartments),
    autoAdvancePrize:
      typeof obj.autoAdvancePrize === "boolean" ? obj.autoAdvancePrize : false,
    capsuleShakeCount: normalizeShakeCount(obj.capsuleShakeCount),
    animationSpeed: normalizeAnimationSpeed(obj.animationSpeed),
    backgroundTheme: normalizeBackgroundTheme(obj.backgroundTheme),
    claimTimerEnabled:
      typeof obj.claimTimerEnabled === "boolean"
        ? obj.claimTimerEnabled
        : true,
    claimTimerSeconds,
    claimTimerAutoStart:
      typeof obj.claimTimerAutoStart === "boolean"
        ? obj.claimTimerAutoStart
        : true,
    claimTimerAutoRedraw: hasAutoRedrawFlag
      ? (obj.claimTimerAutoRedraw as boolean)
      : true,
  };
}

/**
 * Loads and validates persisted Lucky Draw state from localStorage.
 */
export function loadLuckyDrawState(): PersistedLuckyDrawState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.version !== STORAGE_VERSION || !Array.isArray(obj.participants)) {
      return null;
    }

    const rawParticipants = obj.participants.filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    );
    const migratedFromLegacy = isLegacyPlaceholderList(rawParticipants);
    const participants = migratedFromLegacy
      ? getDefaultParticipants()
      : rawParticipants;

    const history: DrawRecord[] = [];
    if (Array.isArray(obj.history)) {
      for (const item of obj.history) {
        const normalized = normalizeRecord(item);
        if (normalized) {
          if (
            migratedFromLegacy &&
            normalized.winners.every((w) => LEGACY_PLACEHOLDER_REGEX.test(w.raw))
          ) {
            continue;
          }
          history.push(normalized);
        }
      }
    }

    const excludedParticipants =
      !migratedFromLegacy && Array.isArray(obj.excludedParticipants)
        ? obj.excludedParticipants.filter(
            (item): item is string =>
              typeof item === "string" && item.trim().length > 0,
          )
        : [];

    return {
      version: STORAGE_VERSION,
      participants,
      history,
      excludedParticipants,
      settings: normalizeSettings(obj.settings),
    };
  } catch {
    return null;
  }
}

/**
 * Persists Lucky Draw state to localStorage safely.
 */
export function saveLuckyDrawState(state: PersistedLuckyDrawState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Clears saved Lucky Draw state from localStorage.
 */
export function clearLuckyDrawState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted environments.
  }
}
