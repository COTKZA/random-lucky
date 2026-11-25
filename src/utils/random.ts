/**
 * Generates a uniform random integer in [0, maxExclusive) using Web Crypto
 * with rejection sampling to eliminate modulo bias.
 */
export function cryptoRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError(
      `maxExclusive must be a positive integer, received ${maxExclusive}`,
    );
  }
  if (maxExclusive === 1) {
    return 0;
  }

  const maxUint32PlusOne = 0x100000000;
  if (maxExclusive > maxUint32PlusOne) {
    throw new RangeError(
      `maxExclusive must not exceed ${maxUint32PlusOne}`,
    );
  }

  const limit = Math.floor(maxUint32PlusOne / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);

  while (true) {
    crypto.getRandomValues(buf);
    const value = buf[0];
    if (value < limit) {
      return value % maxExclusive;
    }
  }
}

/**
 * Draws up to `count` unique items uniformly at random via partial Fisher-Yates shuffle.
 * Does not mutate the input pool.
 */
export function drawRandomWinners<T>(
  pool: readonly T[],
  count: number,
): T[] {
  const requested = Math.floor(count);
  if (pool.length === 0 || requested <= 0) {
    return [];
  }

  const targetCount = Math.min(requested, pool.length);
  const copy = [...pool];

  for (let i = 0; i < targetCount; i += 1) {
    const remaining = copy.length - i;
    const pickedOffset = cryptoRandomInt(remaining);
    const swapIndex = i + pickedOffset;
    const temp = copy[i];
    copy[i] = copy[swapIndex];
    copy[swapIndex] = temp;
  }

  return copy.slice(0, targetCount);
}
