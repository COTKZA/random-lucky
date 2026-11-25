import { describe, expect, it } from "vitest";
import { cryptoRandomInt, drawRandomWinners } from "@/utils/random";

describe("random utilities", () => {
  it("cryptoRandomInt stays strictly within [0, maxExclusive)", () => {
    for (let i = 0; i < 200; i += 1) {
      const val = cryptoRandomInt(17);
      expect(Number.isInteger(val)).toBe(true);
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(17);
    }
    expect(cryptoRandomInt(1)).toBe(0);
    expect(() => cryptoRandomInt(0)).toThrow(RangeError);
  });

  it("drawRandomWinners returns unique items without mutating the source pool", () => {
    const source = Array.from({ length: 50 }, (_, idx) => `EMP-${idx + 1}`);
    const snapshot = [...source];

    const picked = drawRandomWinners(source, 10);
    expect(picked).toHaveLength(10);
    expect(new Set(picked).size).toBe(10);
    expect(source).toEqual(snapshot);

    for (const item of picked) {
      expect(source).toContain(item);
    }
  });

  it("clamps requested count to pool length and handles empty pools", () => {
    expect(drawRandomWinners(["A", "B", "C"], 10)).toHaveLength(3);
    expect(drawRandomWinners([], 5)).toEqual([]);
    expect(drawRandomWinners(["A", "B"], 0)).toEqual([]);
  });
});
