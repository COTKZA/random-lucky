import { DEFAULT_SAMPLE_COUNT, SAMPLE_DEPARTMENTS } from "@/constants/brand";
import type { Participant } from "@/types/luckyDraw";

const CODE_TOKEN_REGEX = /^[A-Za-z0-9_-]*\d[A-Za-z0-9_-]*$/;
const PAREN_DEPT_REGEX = /^(.*?)\s*\(([^()]+)\)\s*$/;
const HEADER_TOKENS = new Set([
  "code",
  "emp_id",
  "empid",
  "employee_id",
  "id",
  "รหัส",
  "รหัสพนักงาน",
  "name",
  "fullname",
  "ชื่อ",
  "ชื่อพนักงาน",
  "ชื่อ-นามสกุล",
  "department",
  "dept",
  "แผนก",
  "ฝ่าย",
]);

/**
 * Generates sample employee entries formatted with code, Thai name, and department.
 */
export function generateSampleParticipants(
  count: number = DEFAULT_SAMPLE_COUNT,
): string[] {
  const safeCount = Math.max(0, Math.floor(count));
  const result: string[] = [];
  for (let i = 1; i <= safeCount; i += 1) {
    const padded = String(i).padStart(3, "0");
    const dept = SAMPLE_DEPARTMENTS[(i - 1) % SAMPLE_DEPARTMENTS.length];
    result.push(`TCM-${padded} พนักงานคนที่ ${i} | ${dept}`);
  }
  return result;
}

function splitCodeAndName(text: string): { code: string; name: string } {
  const trimmed = text.trim();
  if (!trimmed) {
    return { code: "", name: "" };
  }
  const parts = trimmed.split(/\s+/);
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
        name: segments[1],
        department: segments.slice(2).join(" | "),
      };
    }
    if (segments.length === 2) {
      const { code, name } = splitCodeAndName(segments[0]);
      return {
        raw: trimmed,
        code,
        name: name || segments[0],
        department: segments[1],
      };
    }
  }

  // 2. Tab-delimited formats
  if (trimmed.includes("\t")) {
    const cols = trimmed
      .split("\t")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (cols.length >= 3) {
      return {
        raw: trimmed,
        code: cols[0],
        name: cols[1],
        department: cols.slice(2).join(" "),
      };
    }
    if (cols.length === 2) {
      if (CODE_TOKEN_REGEX.test(cols[0])) {
        const parenMatch = cols[1].match(PAREN_DEPT_REGEX);
        if (parenMatch) {
          return {
            raw: trimmed,
            code: cols[0],
            name: parenMatch[1].trim(),
            department: parenMatch[2].trim(),
          };
        }
        return { raw: trimmed, code: cols[0], name: cols[1], department: "" };
      }
      return { raw: trimmed, code: "", name: cols[0], department: cols[1] };
    }
  }

  // 3. Comma-delimited CSV formats
  if (trimmed.includes(",")) {
    const cols = parseCsvLine(trimmed).filter((s) => s.length > 0);
    if (cols.length >= 3) {
      return {
        raw: trimmed,
        code: cols[0],
        name: cols[1],
        department: cols.slice(2).join(", "),
      };
    }
    if (cols.length === 2) {
      if (CODE_TOKEN_REGEX.test(cols[0])) {
        const parenMatch = cols[1].match(PAREN_DEPT_REGEX);
        if (parenMatch) {
          return {
            raw: trimmed,
            code: cols[0],
            name: parenMatch[1].trim(),
            department: parenMatch[2].trim(),
          };
        }
        return { raw: trimmed, code: cols[0], name: cols[1], department: "" };
      }
      return { raw: trimmed, code: "", name: cols[0], department: cols[1] };
    }
  }

  // 4. Parenthetical department suffix: "TCM-001 สมชาย ใจดี (ฝ่ายผลิต)"
  const parenMatch = trimmed.match(PAREN_DEPT_REGEX);
  if (parenMatch && parenMatch[1].trim().length > 0) {
    const { code, name } = splitCodeAndName(parenMatch[1]);
    return {
      raw: trimmed,
      code,
      name: name || parenMatch[1].trim(),
      department: parenMatch[2].trim(),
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
  const normalized = cols.map((c) => c.toLowerCase());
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
