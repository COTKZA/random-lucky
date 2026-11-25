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

  it("saves, loads, and clears Lucky Draw state with draw management fields", () => {
    const saved = saveLuckyDrawState({
      version: STORAGE_VERSION,
      participants: ["6850001 สักกฉัฐ ศิวะบวร | CEO Office"],
      history: [
        {
          id: "r1",
          round: 1,
          timestamp: "2027-01-01T12:00:00.000Z",
          prizeName: "รางวัลใหญ่",
          winners: [
            {
              raw: "6850001 สักกฉัฐ ศิวะบวร | CEO Office",
              code: "6850001",
              name: "สักกฉัฐ ศิวะบวร",
              department: "CEO Office",
            },
          ],
        },
      ],
      excludedParticipants: ["6730063 พิมพ์กมล จุลบาท"],
      settings: {
        prizeName: "รางวัลใหญ่",
        prizePresets: [
          { name: "รางวัลใหญ่", quantity: 2 },
          { name: "รางวัลเสริม", quantity: 15 },
        ],
        drawCount: 7,
        noRepeat: true,
        soundEnabled: false,
        selectedDepartments: ["CEO Office", "ทอ"],
        autoAdvancePrize: true,
        capsuleShakeCount: 5,
        animationSpeed: "fast",
        backgroundTheme: "royal-gala",
        claimTimerEnabled: false,
        claimTimerSeconds: 45,
        claimTimerAutoStart: false,
        claimTimerAutoRedraw: false,
      },
    });

    expect(saved).toBe(true);
    const loaded = loadLuckyDrawState();
    expect(loaded).not.toBeNull();
    expect(loaded?.participants).toEqual(["6850001 สักกฉัฐ ศิวะบวร | CEO Office"]);
    expect(loaded?.excludedParticipants).toEqual(["6730063 พิมพ์กมล จุลบาท"]);
    expect(loaded?.settings.drawCount).toBe(7);
    expect(loaded?.settings.selectedDepartments).toEqual(["CEO Office", "ทอ"]);
    expect(loaded?.settings.autoAdvancePrize).toBe(true);
    expect(loaded?.settings.capsuleShakeCount).toBe(5);
    expect(loaded?.settings.animationSpeed).toBe("fast");
    expect(loaded?.settings.backgroundTheme).toBe("royal-gala");
    expect(loaded?.settings.claimTimerEnabled).toBe(false);
    expect(loaded?.settings.claimTimerSeconds).toBe(45);
    expect(loaded?.settings.claimTimerAutoStart).toBe(false);
    expect(loaded?.settings.claimTimerAutoRedraw).toBe(false);
    expect(loaded?.settings.prizePresets).toEqual([
      { name: "รางวัลใหญ่", quantity: 2 },
      { name: "รางวัลเสริม", quantity: 15 },
    ]);
    expect(loaded?.history[0].winners[0].department).toBe("CEO Office");

    clearLuckyDrawState();
    expect(loadLuckyDrawState()).toBeNull();
  });

  it("migrates legacy string[] prizePresets, clamps invalid quantities, and falls back for new settings", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["6850001 สักกฉัฐ ศิวะบวร | CEO Office"],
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
    expect(migrated?.settings.capsuleShakeCount).toBe(3);
    expect(migrated?.settings.animationSpeed).toBe("normal");
    expect(migrated?.settings.backgroundTheme).toBe("aurora-village");
    expect(migrated?.settings.selectedDepartments).toEqual([]);
    expect(migrated?.settings.autoAdvancePrize).toBe(false);
    expect(migrated?.settings.claimTimerEnabled).toBe(true);
    expect(migrated?.settings.claimTimerSeconds).toBe(10);
    expect(migrated?.settings.claimTimerAutoStart).toBe(true);
    expect(migrated?.settings.claimTimerAutoRedraw).toBe(true);
    expect(migrated?.excludedParticipants).toEqual([]);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["6850001 สักกฉัฐ ศิวะบวร | CEO Office"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          claimTimerSeconds: 30,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const migratedFrom30 = loadLuckyDrawState();
    expect(migratedFrom30?.settings.claimTimerSeconds).toBe(10);
    expect(migratedFrom30?.settings.claimTimerAutoRedraw).toBe(true);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["6850001 สักกฉัฐ ศิวะบวร | CEO Office"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          claimTimerSeconds: 30,
          claimTimerAutoRedraw: true,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const preserved30 = loadLuckyDrawState();
    expect(preserved30?.settings.claimTimerSeconds).toBe(30);
    expect(preserved30?.settings.claimTimerAutoRedraw).toBe(true);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["6850001 สักกฉัฐ ศิวะบวร | CEO Office"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          prizePresets: [{ name: "รางวัลทดสอบ", quantity: -5 }],
          drawCount: 999,
          capsuleShakeCount: 99,
          animationSpeed: "turbo",
          backgroundTheme: "neon-disco",
          claimTimerSeconds: 9999,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const clamped = loadLuckyDrawState();
    expect(clamped?.settings.prizePresets).toEqual([
      { name: "รางวัลทดสอบ", quantity: 1 },
    ]);
    expect(clamped?.settings.drawCount).toBe(50);
    expect(clamped?.settings.capsuleShakeCount).toBe(3);
    expect(clamped?.settings.animationSpeed).toBe("normal");
    expect(clamped?.settings.backgroundTheme).toBe("aurora-village");
    expect(clamped?.settings.claimTimerSeconds).toBe(300);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        participants: ["6850001 สักกฉัฐ ศิวะบวร | CEO Office"],
        history: [],
        settings: {
          prizeName: "รางวัลเดิม",
          claimTimerSeconds: -5,
          drawCount: 1,
          noRepeat: true,
          soundEnabled: true,
        },
      }),
    );
    const fallback = loadLuckyDrawState();
    expect(fallback?.settings.prizePresets).toEqual([...PRIZE_PRESETS]);
    expect(fallback?.settings.claimTimerSeconds).toBe(5);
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
