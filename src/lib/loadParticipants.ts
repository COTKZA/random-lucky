import {
  normalizeParticipants,
  type NormalizedParticipantsResult,
} from "@/lib/normalizeParticipants";

export { normalizeParticipants, type NormalizedParticipantsResult };

/**
 * Uses Vite's raw eager glob to read src/data/data.json (strictly read-only)
 * without crashing builds if the file is absent on a fresh clone.
 */
const realDataModules = import.meta.glob<string>("@/data/data.json", {
  eager: true,
  query: "?raw",
  import: "default",
});

/**
 * Returns a fast deterministic fingerprint of src/data/data.json so the app can
 * automatically refresh cached participant names/departments when data.json is edited.
 */
export function getBundledDataSignature(): string {
  const rawContents: string | undefined = Object.values(realDataModules)[0];
  if (typeof rawContents !== "string") return "missing";
  let h = 2166136261;
  for (let i = 0; i < rawContents.length; i++) {
    h ^= rawContents.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${rawContents.length}:${(h >>> 0).toString(16)}`;
}

export function loadInitialParticipants(): NormalizedParticipantsResult {
  const rawContents: string | undefined = Object.values(realDataModules)[0];

  if (typeof rawContents !== "string" || !rawContents.replace(/^\uFEFF/, "").trim()) {
    return {
      participants: [],
      report: {
        source: "data.json",
        totalRaw: 0,
        loadedCount: 0,
        skippedCount: 0,
        skippedItems: [],
        structureError:
          "ไม่พบข้อมูลรายชื่อใน src/data/data.json กรุณาวางไฟล์ข้อมูลหรืออัปโหลด JSON ในหน้า ตั้งค่า",
        loadedAt: new Date().toISOString(),
      },
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawContents.replace(/^\uFEFF/, "").trim());
    return normalizeParticipants(parsed, "data.json");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON syntax";
    return {
      participants: [],
      report: {
        source: "data.json",
        totalRaw: 0,
        loadedCount: 0,
        skippedCount: 0,
        skippedItems: [],
        structureError: `อ่านไฟล์ src/data/data.json ไม่สำเร็จ: ${message}`,
        loadedAt: new Date().toISOString(),
      },
    };
  }
}

export function parseUploadedParticipantsJson(
  jsonText: string,
): NormalizedParticipantsResult {
  try {
    const parsed: unknown = JSON.parse(jsonText.replace(/^\uFEFF/, ""));
    return normalizeParticipants(parsed, "upload");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid JSON syntax";
    return {
      participants: [],
      report: {
        source: "upload",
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
