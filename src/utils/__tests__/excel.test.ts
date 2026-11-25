import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseExcelBuffer } from "@/utils/excel";

function buildXlsxBuffer(rows: unknown[][]): ArrayBuffer {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Employees");
  const out = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as
    | ArrayBuffer
    | Uint8Array;
  if (out instanceof ArrayBuffer) {
    return out;
  }
  const copy = new Uint8Array(out.byteLength);
  copy.set(out);
  return copy.buffer;
}

describe("excel utilities", () => {
  it("parses 3-column Thai header sheet and skips blank rows", () => {
    const buffer = buildXlsxBuffer([
      ["รหัสพนักงาน", "ชื่อ-นามสกุล", "แผนก"],
      ["TCM-001", "สมชาย ใจดี", "ฝ่ายผลิต"],
      ["", "", ""],
      ["TCM-002", "สมหญิง รักงาน", "ฝ่ายออกแบบ"],
    ]);

    expect(parseExcelBuffer(buffer)).toEqual([
      "TCM-001 สมชาย ใจดี | ฝ่ายผลิต",
      "TCM-002 สมหญิง รักงาน | ฝ่ายออกแบบ",
    ]);
  });

  it("parses 5-column HR sheet with row numbers and split first/last names", () => {
    const buffer = buildXlsxBuffer([
      ["ลำดับ", "รหัส", "ชื่อ", "นามสกุล", "แผนก"],
      [1, "TCM-010", "มานะ", "ขยันยิ่ง", "ฝ่ายวิศวกรรม"],
      [2, "TCM-011", "สุดา", "งามพร้อม", "ฝ่ายไอที"],
    ]);

    expect(parseExcelBuffer(buffer)).toEqual([
      "TCM-010 มานะ ขยันยิ่ง | ฝ่ายวิศวกรรม",
      "TCM-011 สุดา งามพร้อม | ฝ่ายไอที",
    ]);
  });

  it("parses headerless 3-column Excel sheet", () => {
    const buffer = buildXlsxBuffer([
      ["TCM-001", "สมชาย ใจดี", "ฝ่ายผลิต"],
      ["TCM-002", "สมหญิง รักงาน", "ฝ่ายออกแบบ"],
    ]);

    expect(parseExcelBuffer(buffer)).toEqual([
      "TCM-001 สมชาย ใจดี | ฝ่ายผลิต",
      "TCM-002 สมหญิง รักงาน | ฝ่ายออกแบบ",
    ]);
  });

  it("parses 'รหัสพนักงาน, ชื่อ - สกุล, แผนก' headers with empty department and parenthetical department", () => {
    const buffer = buildXlsxBuffer([
      ["รหัสพนักงาน", "ชื่อ - สกุล", "แผนก"],
      [6730063, "พิมพ์กมล จุลบาท", ""],
      ["6720025", "อภิเดช บัวสุข", "ประกันคุณภาพ QA (ต่างประเทศ)"],
      ["6666666", "วลัยลักษณ์  เดือนกอง", "ทอ"],
    ]);

    expect(parseExcelBuffer(buffer)).toEqual([
      "6730063 พิมพ์กมล จุลบาท",
      "6720025 อภิเดช บัวสุข | ประกันคุณภาพ QA (ต่างประเทศ)",
      "6666666 วลัยลักษณ์ เดือนกอง | ทอ",
    ]);
  });

  it("parses single-column Excel sheet with formatted strings", () => {
    const buffer = buildXlsxBuffer([
      ["TCM-009 มานี มีสุข | ฝ่ายไอที"],
      ["TCM-010 ปิติ ยินดี | ฝ่ายผลิต"],
    ]);

    expect(parseExcelBuffer(buffer)).toEqual([
      "TCM-009 มานี มีสุข | ฝ่ายไอที",
      "TCM-010 ปิติ ยินดี | ฝ่ายผลิต",
    ]);
  });
});
