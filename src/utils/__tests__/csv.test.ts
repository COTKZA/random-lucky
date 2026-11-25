import { describe, expect, it } from "vitest";
import type { DrawRecord } from "@/types/luckyDraw";
import { buildHistoryCsv, escapeCsvCell } from "@/utils/csv";

describe("csv utilities", () => {
  it("escapes commas, quotes, and newlines per RFC 4180", () => {
    expect(escapeCsvCell("ธรรมดา")).toBe("ธรรมดา");
    expect(escapeCsvCell("a, b")).toBe('"a, b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
  });

  it("prepends UTF-8 BOM and includes department column in Thai CSV output", () => {
    const history: DrawRecord[] = [
      {
        id: "rec-1",
        round: 1,
        timestamp: "2027-01-01T19:00:00.000Z",
        prizeName: "รางวัลใหญ่, ทองคำ",
        winners: [
          {
            raw: "TCM-001 สมชาย ใจดี | ฝ่ายผลิต",
            code: "TCM-001",
            name: "สมชาย ใจดี",
            department: "ฝ่ายผลิต",
          },
        ],
      },
    ];

    const csv = buildHistoryCsv(history);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[0]).toBe(
      "รอบที่,วันเวลา,ชื่อรางวัล,รหัสพนักงาน,ชื่อผู้โชคดี,แผนก,ข้อมูลเต็ม",
    );
    expect(lines[1]).toContain('"รางวัลใหญ่, ทองคำ"');
    expect(lines[1]).toContain("TCM-001,สมชาย ใจดี,ฝ่ายผลิต");
  });
});
