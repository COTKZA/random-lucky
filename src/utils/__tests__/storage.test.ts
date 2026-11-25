import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRIZE_PRESETS, STORAGE_KEY, STORAGE_VERSION } from "@/constants/brand";
import { getDefaultParticipants } from "@/utils/participants";
import {
  clearLuckyDrawState,
  loadLuckyDrawState,
  saveLuckyDrawState,
} from "@/utils/storage";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe("storage utilities", () => {
  beforeEach(() => {
    const memoryStorage = createMemoryStorage();
    vi.stubGlobal("window", { localStorage: memoryStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves, loads, and clears Lucky Draw state with prize quantities", () => {
    const saved = saveLuckyDrawState({
      version: STORAGE_VERSION,
      participants: ["TCM-001 สมชาย ใจดี | ฝ่ายผลิต"],
      history: [
        {
          id: "r1",
          round: 1,
          timestamp: "2027-01-01T12:00:00.000Z",
          prizeName: "รางวัลใหญ่",
          winners: [
            {
              raw: "TCM-001 สมชาย ใจดี | ฝ่ายผลิต",
              code: "TCM-001",
              name: "สมชาย ใจดี",
              department: "ฝ่ายผลิต",
            },
          ],
        },
      ],
      settings: {
        prizeName: "รางวัลใหญ่",
        prizePresets: [
          { name: "รางวัลใหญ่", quantity: 2 },
          { name: "รางวัลเสริม", quantity: 15 },
        ],
        drawCount: 3,
        noRepeat: true,
        soundEnabled: false,
      },
    });

    expect(saved).toBe(true);
    const loaded = loadLuckyDrawState();
    expect(loaded).not.toBeNull();
    expect(loaded?.participants).toEqual(["TCM-001 สมชาย ใจดี | ฝ่ายผลิต"]);
    expect(loaded?.settings.drawCount).toBe(3);
    expect(loaded?.settings.prizePresets).toEqual([
      { name: "รางวัลใหญ่", quantity: 2 },
      { name: "รางวัลเสริม", quantity: 15 },
    ]);
    expect(loaded?.history[0].winners[0].department).toBe("ฝ่ายผลิต");

    clearLuckyDrawState();
    expect(loadLuckyDrawState()).toBeNull();
  });

  it("migrates legacy string[] prizePresets, clamps invalid quantities, and falls back when omitted", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["TCM-001 สมชาย ใจดี | ฝ่ายผลิต"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          prizePresets: ["รางวัลใหญ่ Grand Prize 2027", "รางวัลกำหนดเอง"],
          drawCount: 1,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const migrated = loadLuckyDrawState();
    expect(migrated?.settings.prizePresets).toEqual([
      { name: "รางวัลใหญ่ Grand Prize 2027", quantity: 1 },
      { name: "รางวัลกำหนดเอง", quantity: 1 },
    ]);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["TCM-001 สมชาย ใจดี | ฝ่ายผลิต"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          prizePresets: [{ name: "รางวัลทดสอบ", quantity: -5 }],
          drawCount: 1,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const clamped = loadLuckyDrawState();
    expect(clamped?.settings.prizePresets).toEqual([
      { name: "รางวัลทดสอบ", quantity: 1 },
    ]);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["TCM-001 สมชาย ใจดี | ฝ่ายผลิต"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          drawCount: 1,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const fallback = loadLuckyDrawState();
    expect(fallback?.settings.prizePresets).toEqual([...PRIZE_PRESETS]);
  });

  it("auto-migrates legacy TCM-001 placeholder list to official default employees while keeping custom settings", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: [
          "TCM-001 พนักงานคนที่ 1 | ฝ่ายผลิต",
          "TCM-002 พนักงานคนที่ 2 | ฝ่ายออกแบบ",
        ],
        history: [
          {
            id: "old-1",
            round: 1,
            timestamp: "2027-01-01T00:00:00.000Z",
            prizeName: "รางวัลพิเศษ",
            winners: [
              {
                raw: "TCM-001 พนักงานคนที่ 1 | ฝ่ายผลิต",
                code: "TCM-001",
                name: "พนักงานคนที่ 1",
                department: "ฝ่ายผลิต",
              },
            ],
          },
        ],
        settings: {
          prizeName: "รางวัลพิเศษที่ตั้งไว้",
          prizePresets: [{ name: "รางวัลพิเศษที่ตั้งไว้", quantity: 5 }],
          drawCount: 3,
          noRepeat: true,
          soundEnabled: false,
        },
      }),
    );

    const loaded = loadLuckyDrawState();
    expect(loaded).not.toBeNull();
    expect(loaded?.participants).toEqual(getDefaultParticipants());
    expect(loaded?.history).toEqual([]);
    expect(loaded?.settings.prizeName).toBe("รางวัลพิเศษที่ตั้งไว้");
    expect(loaded?.settings.prizePresets).toEqual([
      { name: "รางวัลพิเศษที่ตั้งไว้", quantity: 5 },
    ]);
  });

  it("returns null on corrupted JSON or mismatched version", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not-valid-json");
    expect(loadLuckyDrawState()).toBeNull();

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 999, participants: [] }),
    );
    expect(loadLuckyDrawState()).toBeNull();
  });
});
