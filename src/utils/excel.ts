import * as XLSX from "xlsx";
import {
  formatParticipantRaw,
  normalizeHeaderToken,
  parseParticipant,
} from "@/utils/participants";

const CODE_HEADERS = new Set([
  "รหัส",
  "รหัสพนักงาน",
  "รหัสประจำตัว",
  "code",
  "emp_id",
  "empid",
  "employee_id",
  "employee id",
  "id",
]);

const FIRST_NAME_HEADERS = new Set([
  "ชื่อ",
  "ชื่อจริง",
  "first name",
  "firstname",
  "first_name",
]);

const LAST_NAME_HEADERS = new Set([
  "นามสกุล",
  "last name",
  "lastname",
  "last_name",
]);

const FULL_NAME_HEADERS = new Set([
  "ชื่อ-นามสกุล",
  "ชื่อ นามสกุล",
  "ชื่อ-สกุล",
  "ชื่อ สกุล",
  "ชื่อสกุล",
  "ชื่อพนักงาน",
  "fullname",
  "full name",
  "full_name",
  "name",
  "employee name",
]);

const DEPT_HEADERS = new Set([
  "แผนก",
  "ฝ่าย",
  "สังกัด",
  "หน่วยงาน",
  "department",
  "dept",
  "division",
  "section",
]);

const INDEX_HEADERS = new Set(["ลำดับ", "ลำดับที่", "no", "no.", "#"]);

function normalizeCell(cell: unknown): string {
  if (cell === null || cell === undefined) {
    return "";
  }
  return String(cell).trim();
}

interface ColumnMapping {
  codeIdx: number;
  firstNameIdx: number;
  lastNameIdx: number;
  fullNameIdx: number;
  deptIdx: number;
}

function detectHeaderMapping(row: readonly string[]): ColumnMapping | null {
  let codeIdx = -1;
  let firstNameIdx = -1;
  let lastNameIdx = -1;
  let fullNameIdx = -1;
  let deptIdx = -1;
  let recognizedCount = 0;

  for (let i = 0; i < row.length; i += 1) {
    const token = normalizeHeaderToken(row[i]);
    if (!token) continue;

    if (INDEX_HEADERS.has(token)) {
      recognizedCount += 1;
    } else if (codeIdx === -1 && CODE_HEADERS.has(token)) {
      codeIdx = i;
      recognizedCount += 1;
    } else if (fullNameIdx === -1 && FULL_NAME_HEADERS.has(token)) {
      fullNameIdx = i;
      recognizedCount += 1;
    } else if (firstNameIdx === -1 && FIRST_NAME_HEADERS.has(token)) {
      firstNameIdx = i;
      recognizedCount += 1;
    } else if (lastNameIdx === -1 && LAST_NAME_HEADERS.has(token)) {
      lastNameIdx = i;
      recognizedCount += 1;
    } else if (deptIdx === -1 && DEPT_HEADERS.has(token)) {
      deptIdx = i;
      recognizedCount += 1;
    }
  }

  const hasNameCol = fullNameIdx !== -1 || firstNameIdx !== -1;
  if (recognizedCount >= 1 && (hasNameCol || (codeIdx !== -1 && deptIdx !== -1))) {
    return {
      codeIdx,
      firstNameIdx,
      lastNameIdx,
      fullNameIdx,
      deptIdx,
    };
  }
  return null;
}

/**
 * Parses a 2D array of Excel cells into normalized participant strings ("CODE NAME | DEPARTMENT").
 */
export function parseExcelRows(rows: readonly unknown[][]): string[] {
  const stringRows = rows
    .map((row) => (Array.isArray(row) ? row.map(normalizeCell) : []))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (stringRows.length === 0) {
    return [];
  }

  const mapping = detectHeaderMapping(stringRows[0]);
  const startIndex = mapping ? 1 : 0;
  const result: string[] = [];

  for (let i = startIndex; i < stringRows.length; i += 1) {
    const row = stringRows[i];

    if (mapping) {
      const code = mapping.codeIdx >= 0 ? (row[mapping.codeIdx] ?? "") : "";
      const fullName =
        mapping.fullNameIdx >= 0 ? (row[mapping.fullNameIdx] ?? "") : "";
      const firstName =
        mapping.firstNameIdx >= 0 ? (row[mapping.firstNameIdx] ?? "") : "";
      const lastName =
        mapping.lastNameIdx >= 0 ? (row[mapping.lastNameIdx] ?? "") : "";
      const department =
        mapping.deptIdx >= 0 ? (row[mapping.deptIdx] ?? "") : "";

      const combinedName = (fullName || `${firstName} ${lastName}`)
        .replace(/\s+/g, " ")
        .trim();

      if (!combinedName && code) {
        const parsed = parseParticipant(code);
        const formatted = formatParticipantRaw({
          ...parsed,
          department: parsed.department || department,
        });
        if (formatted) result.push(formatted);
        continue;
      }

      if (!combinedName && !code) {
        continue;
      }

      const formatted = formatParticipantRaw({
        raw: "",
        code,
        name: combinedName,
        department,
      });
      if (formatted) {
        result.push(formatted);
      }
      continue;
    }

    // Headerless row fallback
    const nonEmpty = row.filter((c) => c.length > 0);
    if (nonEmpty.length === 0) {
      continue;
    }
    if (nonEmpty.length === 1) {
      const formatted = formatParticipantRaw(parseParticipant(nonEmpty[0]));
      if (formatted) result.push(formatted);
    } else if (nonEmpty.length === 2) {
      const formatted = formatParticipantRaw(
        parseParticipant(`${nonEmpty[0]}\t${nonEmpty[1]}`),
      );
      if (formatted) result.push(formatted);
    } else if (nonEmpty.length === 3) {
      const formatted = formatParticipantRaw({
        raw: "",
        code: nonEmpty[0],
        name: nonEmpty[1],
        department: nonEmpty[2],
      });
      if (formatted) result.push(formatted);
    } else {
      const firstIsIndex = /^\d+$/.test(nonEmpty[0]);
      const cols = firstIsIndex ? nonEmpty.slice(1) : nonEmpty;
      if (cols.length >= 4) {
        const formatted = formatParticipantRaw({
          raw: "",
          code: cols[0],
          name: `${cols[1]} ${cols[2]}`.trim(),
          department: cols[3],
        });
        if (formatted) result.push(formatted);
      } else {
        const formatted = formatParticipantRaw({
          raw: "",
          code: cols[0] ?? "",
          name: cols[1] ?? "",
          department: cols[2] ?? "",
        });
        if (formatted) result.push(formatted);
      }
    }
  }

  return result;
}

/**
 * Parses an Excel (.xlsx / .xls) ArrayBuffer from its first worksheet.
 */
export function parseExcelBuffer(buffer: ArrayBuffer): string[] {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return [];
  }
  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) {
    return [];
  }
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
  });
  return parseExcelRows(rows);
}

/**
 * Downloads a sample Excel (.xlsx) template file for easy HR data preparation.
 */
export function downloadSampleExcelTemplate(
  filename = "tcm-lucky-draw-template.xlsx",
): void {
  const rows = [
    ["รหัสพนักงาน", "ชื่อ - สกุล", "แผนก"],
    ["6730063", "พิมพ์กมล จุลบาท", ""],
    ["6910002", "ฉายกริช หุ่นจำลอง", "Carpet Studio"],
    ["6850001", "สักกฉัฐ ศิวะบวร", "CEO Office"],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!cols"] = [{ wch: 16 }, { wch: 26 }, { wch: 24 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "รายชื่อพนักงาน");
  XLSX.writeFile(workbook, filename);
}
