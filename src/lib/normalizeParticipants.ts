import type { LoadReport, Participant, SkippedItem } from "@/types/lottery";

export interface NormalizedParticipantsResult {
  participants: Participant[];
  report: LoadReport;
}

const ID_KEYS = [
  "id",
  "empId",
  "emp_id",
  "employeeId",
  "employee_id",
  "code",
  "empCode",
  "emp_code",
  "no",
  "รหัสพนักงาน",
  "รหัส",
] as const;

const NAME_KEYS = [
  "name",
  "fullName",
  "fullname",
  "full_name",
  "employeeName",
  "empName",
  "displayName",
  "ชื่อ-นามสกุล",
  "ชื่อ-สกุล",
  "ชื่อสกุล",
  "ชื่อ",
] as const;

const FIRST_NAME_KEYS = ["firstName", "first_name", "fname", "ชื่อจริง"] as const;
const LAST_NAME_KEYS = ["lastName", "last_name", "lname", "นามสกุล"] as const;

const DEPT_KEYS = [
  "department",
  "dept",
  "division",
  "section",
  "team",
  "unit",
  "แผนก",
  "ฝ่าย",
  "สังกัด",
] as const;

const PRESENT_KEYS = [
  "present",
  "isPresent",
  "is_present",
  "attended",
  "attending",
  "status",
  "มาร่วมงาน",
  "เข้าร่วม",
] as const;

function pickFirstValue(
  record: Record<string, unknown>,
  keys: readonly string[],
): unknown {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(record, key)) {
      const val = record[key];
      if (val !== undefined && val !== null) {
        return val;
      }
    }
  }
  return undefined;
}

function toCleanString(val: unknown): string {
  if (typeof val === "string") {
    return val.trim();
  }
  if (typeof val === "number" && Number.isFinite(val)) {
    return String(val);
  }
  return "";
}

function parsePresentFlag(val: unknown): boolean {
  if (val === undefined || val === null || val === "") {
    return true;
  }
  if (typeof val === "boolean") {
    return val;
  }
  if (typeof val === "number") {
    return val !== 0;
  }
  if (typeof val === "string") {
    const normalized = val.trim().toLowerCase();
    if (
      normalized === "false" ||
      normalized === "0" ||
      normalized === "no" ||
      normalized === "n" ||
      normalized === "absent" ||
      normalized === "ไม่มา" ||
      normalized === "ขาด" ||
      normalized === "ไม่เข้าร่วม"
    ) {
      return false;
    }
    return true;
  }
  return true;
}

function buildPreview(item: unknown): string {
  try {
    const str = JSON.stringify(item);
    return str.length > 90 ? `${str.slice(0, 87)}...` : str;
  } catch {
    return String(item);
  }
}

function extractName(record: Record<string, unknown>): string {
  const direct = toCleanString(pickFirstValue(record, NAME_KEYS));
  if (direct) {
    return direct;
  }
  const first = toCleanString(pickFirstValue(record, FIRST_NAME_KEYS));
  const last = toCleanString(pickFirstValue(record, LAST_NAME_KEYS));
  return `${first} ${last}`.trim();
}

/**
 * Pure unified normalization & validation pipeline for participant JSON arrays.
 * Used identically for built-in data.json, fallback data.sample.json, and uploaded files.
 */
export function normalizeParticipants(
  raw: unknown,
  source: LoadReport["source"],
  options?: {
    usingSampleFallback?: boolean;
    fallbackReason?: string;
  },
): NormalizedParticipantsResult {
  const loadedAt = new Date().toISOString();

  if (!Array.isArray(raw)) {
    return {
      participants: [],
      report: {
        source,
        usingSampleFallback: options?.usingSampleFallback ?? false,
        fallbackReason: options?.fallbackReason,
        totalRaw: 0,
        loadedCount: 0,
        skippedCount: 0,
        skippedItems: [],
        structureError: "โครงสร้างไฟล์ JSON ไม่ใช่ Array (ต้องขึ้นต้นด้วย [ ... ])",
        loadedAt,
      },
    };
  }

  const participants: Participant[] = [];
  const skippedItems: SkippedItem[] = [];
  const seenIds = new Set<string>();

  // Reserve explicit IDs first so auto-generated 1..N never collide with existing IDs
  const explicitIdSet = new Set<string>();
  for (const item of raw) {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const explicitId = toCleanString(
        pickFirstValue(item as Record<string, unknown>, ID_KEYS),
      );
      if (explicitId) {
        explicitIdSet.add(explicitId.toLowerCase());
      }
    }
  }

  let autoSeq = 1;
  const nextAutoId = (): string => {
    while (
      explicitIdSet.has(String(autoSeq).toLowerCase()) ||
      seenIds.has(String(autoSeq).toLowerCase())
    ) {
      autoSeq++;
    }
    const assigned = String(autoSeq);
    autoSeq++;
    return assigned;
  };

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    const rowNumber = i + 1;

    if (!item || typeof item !== "object" || Array.isArray(item)) {
      skippedItems.push({
        rowNumber,
        reason: "รูปแบบรายการไม่ถูกต้อง (ไม่ใช่ Object)",
        preview: buildPreview(item),
      });
      continue;
    }

    const record = item as Record<string, unknown>;
    const name = extractName(record);
    if (!name) {
      skippedItems.push({
        rowNumber,
        reason: "ชื่อว่าง (จำเป็นต้องระบุ name)",
        preview: buildPreview(item),
      });
      continue;
    }

    const rawId = toCleanString(pickFirstValue(record, ID_KEYS));
    const id = rawId || nextAutoId();
    const idKey = id.toLowerCase();

    if (seenIds.has(idKey)) {
      skippedItems.push({
        rowNumber,
        reason: `รหัส (id: "${id}") ซ้ำกับรายการก่อนหน้า`,
        preview: buildPreview(item),
      });
      continue;
    }

    seenIds.add(idKey);

    const department = toCleanString(pickFirstValue(record, DEPT_KEYS));
    const present = parsePresentFlag(pickFirstValue(record, PRESENT_KEYS));
    const ballLabel = id.length <= 5 ? id : String(participants.length + 1);

    participants.push({
      id,
      ballLabel,
      name,
      department,
      present,
      disqualified: false,
    });
  }

  return {
    participants,
    report: {
      source,
      usingSampleFallback: options?.usingSampleFallback ?? false,
      fallbackReason: options?.fallbackReason,
      totalRaw: raw.length,
      loadedCount: participants.length,
      skippedCount: skippedItems.length,
      skippedItems,
      loadedAt,
    },
  };
}
