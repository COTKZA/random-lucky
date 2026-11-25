import sampleParticipantsRaw from "@/data/data.sample.json";
import {
  normalizeParticipants,
  type NormalizedParticipantsResult,
} from "@/lib/normalizeParticipants";

export { normalizeParticipants, type NormalizedParticipantsResult };

/**
 * Uses Vite's raw eager glob so the project builds cleanly even when
 * src/data/data.json is excluded by .gitignore (missing after clone/deploy) or empty.
 * Never writes back to data.json (strictly read-only).
 */
const realDataModules = import.meta.glob<string>("../data/data.json", {
  eager: true,
  query: "?raw",
  import: "default",
});

export function loadInitialParticipants(): NormalizedParticipantsResult {
  const rawContents: string | undefined = Object.values(realDataModules)[0];

  if (typeof rawContents !== "string") {
    return normalizeParticipants(sampleParticipantsRaw, "sample", {
      usingSampleFallback: true,
      fallbackReason: "ไม่พบไฟล์ src/data/data.json — กำลังใช้ข้อมูลตัวอย่าง (500 คน)",
    });
  }

  const trimmed = rawContents.replace(/^\uFEFF/, "").trim();
  if (!trimmed) {
    return normalizeParticipants(sampleParticipantsRaw, "sample", {
      usingSampleFallback: true,
      fallbackReason: "ไฟล์ src/data/data.json ยังว่างอยู่ — กำลังใช้ข้อมูลตัวอย่าง (500 คน)",
    });
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    return normalizeParticipants(parsed, "data.json", {
      usingSampleFallback: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON syntax";
    const fallback = normalizeParticipants(sampleParticipantsRaw, "sample", {
      usingSampleFallback: true,
      fallbackReason: `อ่านไฟล์ src/data/data.json ไม่สำเร็จ (${message}) — สลับมาใช้ข้อมูลตัวอย่าง`,
    });
    fallback.report.structureError = `JSON Parse Error ใน data.json: ${message}`;
    return fallback;
  }
}

export function parseUploadedParticipantsJson(
  jsonText: string,
): NormalizedParticipantsResult {
  try {
    const parsed: unknown = JSON.parse(jsonText.replace(/^\uFEFF/, ""));
    return normalizeParticipants(parsed, "upload", {
      usingSampleFallback: false,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON syntax";
    return {
      participants: [],
      report: {
        source: "upload",
        usingSampleFallback: false,
        totalRaw: 0,
        loadedCount: 0,
        skippedCount: 0,
        skippedItems: [],
        structureError: `ไฟล์ JSON ไม่ถูกต้อง: ${message}`,
        loadedAt: new Date().toISOString(),
      },
    };
  }
}
