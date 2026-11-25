import type { AppPersistedState } from "@/types/lottery";

export const STORAGE_KEY = "weave_of_luck_2027_state_v1";
export const STATE_VERSION = 1;

export function loadPersistedState(): AppPersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
    if (
      !parsed ||
      parsed.version !== STATE_VERSION ||
      !Array.isArray(parsed.participants) ||
      !Array.isArray(parsed.prizes) ||
      !Array.isArray(parsed.winners) ||
      !Array.isArray(parsed.logs)
    ) {
      return null;
    }
    return parsed as AppPersistedState;
  } catch {
    return null;
  }
}

export function savePersistedState(state: AppPersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode failures without interrupting draw
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
