import {
  SAMPLE_DEPARTMENTS,
  UNASSIGNED_DEPARTMENT_LABEL,
} from "@/constants/brand";
import defaultEmployees from "@/data/employees.json";
import type { Participant } from "@/types/luckyDraw";

const CODE_TOKEN_REGEX = /^[A-Za-z0-9_-]*\d[A-Za-z0-9_-]*$/;
const PAREN_DEPT_REGEX = /^(.*?)\s*\(([^()]+)\)\s*$/;
const HEADER_TOKENS = new Set([
  "code",
  "emp_id",
  "empid",
  "employee_id",
  "employee id",
  "id",
  "รหัส",
  "รหัสพนักงาน",
  "รหัสประจำตัว",
  "name",
  "fullname",
  "full name",
  "ชื่อ",
  "ชื่อพนักงาน",
  "ชื่อ-นามสกุล",
  "ชื่อ นามสกุล",
  "ชื่อ-สกุล",
  "ชื่อ สกุล",
  "ชื่อสกุล",
  "department",
  "dept",
  "แผนก",
  "ฝ่าย",
]);

let cachedDefaultParticipants: string[] | null = null;

function collapseSpaces(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeHeaderToken(token: string): string {
  return token
    .trim()
    .toLowerCase()
    .replace(/\s*-\s*/g, "-")
    .replace(/\s+/g, " ");
}

/**
 * Returns the default official TCM employee list loaded from src/data/employees.json.
 */
export function getDefaultParticipants(): string[] {
  if (!cachedDefaultParticipants) {
    cachedDefaultParticipants = defaultEmployees.map((emp) =>
      formatParticipantRaw({
        raw: "",
        code: emp.code,
        name: emp.name,
        department: emp.department,
      }),
    );
  }
  return [...cachedDefaultParticipants];
}

/**
 * Generates or returns sample employee entries formatted with code, name, and department.
 */
export function generateSampleParticipants(count?: number): string[] {
  const defaults = getDefaultParticipants();
  if (count === undefined) {
    return defaults;
  }
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount <= defaults.length) {
    return defaults.slice(0, safeCount);
  }
  const result = [...defaults];
  for (let i = defaults.length + 1; i <= safeCount; i += 1) {
    const padded = String(i).padStart(3, "0");
    const dept = SAMPLE_DEPARTMENTS[(i - 1) % SAMPLE_DEPARTMENTS.length];
    result.push(`TCM-${padded} พนักงานคนที่ ${i} | ${dept}`);
  }
  return result;
}

function splitCodeAndName(text: string): { code: string; name: string } {
  const trimmed = collapseSpaces(text);
  if (!trimmed) {
    return { code: "", name: "" };
  }
  const parts = trimmed.split(" ");
  if (parts.length >= 2 && CODE_TOKEN_REGEX.test(parts[0])) {
    return {
      code: parts[0],
      name: parts.slice(1).join(" "),
    };
  }
  return { code: "", name: trimmed };
}

/**
 * Parses a single RFC-4180 style CSV line into trimmed fields.
 */
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Parses a raw participant line into structured code, name, and department fields.
 */
export function parseParticipant(raw: string): Participant {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { raw: "", code: "", name: "", department: "" };
  }

  // 1. Pipe-delimited formats: "CODE | NAME | DEPT" or "CODE NAME | DEPT"
  if (trimmed.includes("|")) {
    const segments = trimmed
      .split("|")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (segments.length >= 3) {
      return {
        raw: trimmed,
        code: segments[0],
        name: collapseSpaces(segments[1]),
        department: collapseSpaces(segments.slice(2).join(" | ")),
      };
    }
    if (segments.length === 2) {
      const { code, name } = splitCodeAndName(segments[0]);
      return {
        raw: trimmed,
        code,
        name: name || collapseSpaces(segments[0]),
        department: collapseSpaces(segments[1]),
      };
    }
  }

  // 2. Tab-delimited formats
  if (trimmed.includes("\t")) {
    const rawCols = trimmed.split("\t").map((s) => s.trim());
    if (rawCols.length >= 3) {
      return {
        raw: trimmed,
        code: rawCols[0],
        name: collapseSpaces(rawCols[1]),
        department: collapseSpaces(rawCols.slice(2).filter(Boolean).join(" ")),
      };
    }
    const cols = rawCols.filter((s) => s.length > 0);
    if (cols.length === 2) {
      if (CODE_TOKEN_REGEX.test(cols[0])) {
        const parenMatch = cols[1].match(PAREN_DEPT_REGEX);
        if (parenMatch) {
          return {
            raw: trimmed,
            code: cols[0],
            name: collapseSpaces(parenMatch[1]),
            department: collapseSpaces(parenMatch[2]),
          };
        }
        return {
          raw: trimmed,
          code: cols[0],
          name: collapseSpaces(cols[1]),
          department: "",
        };
      }
      return {
        raw: trimmed,
        code: "",
        name: collapseSpaces(cols[0]),
        department: collapseSpaces(cols[1]),
      };
    }
  }

  // 3. Comma-delimited CSV formats (preserves empty trailing department column like "6730063,พิมพ์กมล จุลบาท,")
  if (trimmed.includes(",")) {
    const rawCols = parseCsvLine(trimmed);
    if (rawCols.length >= 3) {
      return {
        raw: trimmed,
        code: rawCols[0],
        name: collapseSpaces(rawCols[1]),
        department: collapseSpaces(rawCols.slice(2).filter(Boolean).join(", ")),
      };
    }
    const cols = rawCols.filter((s) => s.length > 0);
    if (cols.length === 2) {
      if (CODE_TOKEN_REGEX.test(cols[0])) {
        const parenMatch = cols[1].match(PAREN_DEPT_REGEX);
        if (parenMatch) {
          return {
            raw: trimmed,
            code: cols[0],
            name: collapseSpaces(parenMatch[1]),
            department: collapseSpaces(parenMatch[2]),
          };
        }
        return {
          raw: trimmed,
          code: cols[0],
          name: collapseSpaces(cols[1]),
          department: "",
        };
      }
      return {
        raw: trimmed,
        code: "",
        name: collapseSpaces(cols[0]),
        department: collapseSpaces(cols[1]),
      };
    }
  }

  // 4. Parenthetical department suffix: "TCM-001 สมชาย ใจดี (ฝ่ายผลิต)"
  const parenMatch = trimmed.match(PAREN_DEPT_REGEX);
  if (parenMatch && parenMatch[1].trim().length > 0) {
    const { code, name } = splitCodeAndName(parenMatch[1]);
    return {
      raw: trimmed,
      code,
      name: name || collapseSpaces(parenMatch[1]),
      department: collapseSpaces(parenMatch[2]),
    };
  }

  // 5. Plain space-separated "CODE NAME" or single "NAME"
  const { code, name } = splitCodeAndName(trimmed);
  return {
    raw: trimmed,
    code,
    name,
    department: "",
  };
}

function isHeaderRow(line: string): boolean {
  const delimiter = line.includes("\t")
    ? "\t"
    : line.includes("|")
      ? "|"
      : line.includes(",")
        ? ","
        : null;
  if (!delimiter) {
    return false;
  }
  const cols =
    delimiter === ","
      ? parseCsvLine(line)
      : line.split(delimiter).map((s) => s.trim());
  if (cols.length < 2) {
    return false;
  }
  const normalized = cols.map(normalizeHeaderToken);
  const headerMatches = normalized.filter((c) => HEADER_TOKENS.has(c)).length;
  return headerMatches >= 2;
}

/**
 * Formats parsed participant fields back into a clean canonical display string.
 */
export function formatParticipantRaw(participant: Participant): string {
  const identity = participant.code
    ? `${participant.code} ${participant.name}`.trim()
    : participant.name;
  return participant.department
    ? `${identity} | ${participant.department}`
    : identity;
}

/**
 * Parses imported TXT/CSV text (supporting UTF-8 BOM and CRLF/LF) into normalized lines.
 */
export function parseParticipantText(text: string): string[] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return [];
  }

  const startIndex = isHeaderRow(lines[0]) ? 1 : 0;
  const result: string[] = [];

  for (let i = startIndex; i < lines.length; i += 1) {
    const parsed = parseParticipant(lines[i]);
    const formatted = formatParticipantRaw(parsed);
    if (formatted) {
      result.push(formatted);
    }
  }

  return result;
}

export interface DepartmentStat {
  name: string;
  total: number;
  eligible: number;
}

/**
 * Returns a participant's normalized department label, falling back to "ไม่ระบุแผนก".
 */
export function getParticipantDepartmentLabel(participant: Participant): string {
  const dept = participant.department.trim();
  return dept.length > 0 ? dept : UNASSIGNED_DEPARTMENT_LABEL;
}

/**
 * Filters raw participant strings by selected departments (empty selection returns all).
 */
export function filterParticipantsByDepartments(
  participants: readonly string[],
  selectedDepartments: readonly string[],
): string[] {
  if (selectedDepartments.length === 0) {
    return [...participants];
  }
  const allowed = new Set(selectedDepartments);
  return participants.filter((raw) =>
    allowed.has(getParticipantDepartmentLabel(parseParticipant(raw))),
  );
}

/**
 * Aggregates total and eligible headcount per department in Thai alphabetical order.
 */
export function getDepartmentStats(
  participants: readonly string[],
  eligibleSet: ReadonlySet<string>,
): DepartmentStat[] {
  const map = new Map<string, DepartmentStat>();

  for (const raw of participants) {
    const label = getParticipantDepartmentLabel(parseParticipant(raw));
    let entry = map.get(label);
    if (!entry) {
      entry = { name: label, total: 0, eligible: 0 };
      map.set(label, entry);
    }
    entry.total += 1;
    if (eligibleSet.has(raw)) {
      entry.eligible += 1;
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.name === UNASSIGNED_DEPARTMENT_LABEL) return 1;
    if (b.name === UNASSIGNED_DEPARTMENT_LABEL) return -1;
    return a.name.localeCompare(b.name, "th");
  });
}
