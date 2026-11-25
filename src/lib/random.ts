import type { Participant } from "@/types/lottery";

/**
 * Generates a cryptographically secure, uniformly distributed integer in [0, max).
 * Uses rejection sampling over 32-bit unsigned integers to eliminate modulo bias.
 * Never uses Math.random().
 */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError(`max must be a positive integer, received ${max}`);
  }
  if (max === 1) {
    return 0;
  }

  const UINT32_RANGE = 0x100000000; // 2^32
  const limit = UINT32_RANGE - (UINT32_RANGE % max);
  const buffer = new Uint32Array(1);

  let value = 0;
  do {
    globalThis.crypto.getRandomValues(buffer);
    value = buffer[0]!;
  } while (value >= limit);

  return value % max;
}

/**
 * Generates a cryptographically secure floating point value in [0, 1).
 */
export function secureRandomFloat(): number {
  const buffer = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buffer);
  return buffer[0]! / 0x100000000;
}

/**
 * Draws `count` unique winners uniformly at random from `eligible` using
 * partial Fisher-Yates shuffle backed by crypto.getRandomValues().
 */
export function drawSecureWinners(
  eligible: readonly Participant[],
  count: number,
): Participant[] {
  if (count <= 0 || eligible.length === 0) {
    return [];
  }

  const drawCount = Math.min(count, eligible.length);
  const pool = [...eligible];
  const selected: Participant[] = [];

  for (let i = 0; i < drawCount; i++) {
    const remaining = pool.length - i;
    const offset = secureRandomInt(remaining);
    const pickIdx = i + offset;

    const chosen = pool[pickIdx]!;
    pool[pickIdx] = pool[i]!;
    pool[i] = chosen;
    selected.push(chosen);
  }

  return selected;
}

/**
 * Randomly assigns `goldCount` distinct participant IDs as Golden Yarn Balls
 * purely for visual & bonus celebration effects (never affects win probability).
 */
export function assignGoldenBallIds(
  participantIds: readonly string[],
  goldCount: number,
): string[] {
  if (participantIds.length === 0 || goldCount <= 0) {
    return [];
  }
  const actualCount = Math.min(goldCount, participantIds.length);
  const pool = [...participantIds];
  const chosen: string[] = [];

  for (let i = 0; i < actualCount; i++) {
    const pickIdx = i + secureRandomInt(pool.length - i);
    const id = pool[pickIdx]!;
    pool[pickIdx] = pool[i]!;
    pool[i] = id;
    chosen.push(id);
  }

  return chosen;
}

/**
 * Generates a compact random ID using Web Crypto.
 */
export function generateSecureId(prefix: string): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${Date.now().toString(36)}-${hex}`;
}
