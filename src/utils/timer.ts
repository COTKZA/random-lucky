/**
 * Formats non-negative whole seconds as MM:SS or H:MM:SS.
 */
export function formatSecondsClock(totalSeconds: number): string {
  const safeSeconds =
    Number.isFinite(totalSeconds) && totalSeconds > 0
      ? Math.floor(totalSeconds)
      : 0;

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Formats countdown remaining milliseconds using ceiling seconds so 00:00 appears only at expiry.
 */
export function formatCountdownDisplay(remainingMs: number): string {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return "00:00";
  }
  const wholeSeconds = Math.ceil(remainingMs / 1000);
  return formatSecondsClock(wholeSeconds);
}

/**
 * Formats stopwatch elapsed milliseconds using floor seconds, with optional tenths of a second.
 */
export function formatStopwatchDisplay(
  elapsedMs: number,
  includeTenths = false,
): string {
  const safeMs =
    Number.isFinite(elapsedMs) && elapsedMs > 0 ? Math.floor(elapsedMs) : 0;
  const wholeSeconds = Math.floor(safeMs / 1000);
  const base = formatSecondsClock(wholeSeconds);

  if (!includeTenths) {
    return base;
  }

  const tenths = Math.floor((safeMs % 1000) / 100);
  return `${base}.${tenths}`;
}

/**
 * Sanitizes and clamps a timer duration in seconds to [min, max].
 */
export function sanitizeTimerSeconds(
  value: number,
  fallback: number,
  min = 5,
  max = 300,
): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  const floored = Math.floor(value);
  return Math.max(min, Math.min(max, floored));
}

/**
 * Combines minutes and seconds inputs into total seconds clamped to [1, maxSeconds].
 */
export function parseMinutesSecondsToTotalSeconds(
  minutes: number,
  seconds: number,
  maxSeconds = 35999,
): number {
  const safeMinutes =
    Number.isFinite(minutes) && minutes > 0 ? Math.floor(minutes) : 0;
  const safeSeconds =
    Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const total = safeMinutes * 60 + safeSeconds;
  return Math.max(1, Math.min(maxSeconds, total));
}
