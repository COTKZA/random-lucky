import { describe, expect, it } from "vitest";
import defaultEmployees from "@/data/employees.json";
import {
  filterParticipantsByDepartments,
  generateSampleParticipants,
  getDefaultParticipants,
  getDepartmentStats,
  getParticipantDepartmentLabel,
  parseParticipant,
  parseParticipantText,
} from "@/utils/participants";

describe("participants utilities", () => {
  it("loads the complete official TCM employee list from src/data/employees.json without dropping rows", () => {
    const defaults = getDefaultParticipants();

    expect(defaultEmployees).toHaveLength(534);
    expect(defaults).toHaveLength(defaultEmployees.length);
    expect(defaults[0]).toBe("6730063 พิมพ์กมล จุลบาท");
    expect(defaults[3]).toBe("6910002 ฉายกริช หุ่นจำลอง | Carpet Studio");
    expect(defaults[defaults.length - 1]).toBe(
      "6920026 รัญชิดา เขตบำรุง | วิจัยและพัฒนาผลิตภัณฑ์",
    );

    const first = parseParticipant(defaults[0]);
    expect(first).toEqual({
      raw: "6730063 พิมพ์กมล จุลบาท",
      code: "6730063",
      name: "พิมพ์กมล จุลบาท",
      department: "",
    });

    for (const raw of defaults) {
      const parsed = parseParticipant(raw);
      expect(parsed.code).toMatch(/^\d+$/);
      expect(parsed.name).toBeTruthy();
    }

    expect(generateSampleParticipants(10)).toHaveLength(10);
  });

  it("parses pipe, CSV (including blank trailing dept & QA parens), tab, and plain formats accurately", () => {
    expect(parseParticipant("6730063,พิมพ์กมล จุลบาท,")).toEqual({
      raw: "6730063,พิมพ์กมล จุลบาท,",
      code: "6730063",
      name: "พิมพ์กมล จุลบาท",
      department: "",
    });

    expect(
      parseParticipant("6720025,อภิเดช บัวสุข,ประกันคุณภาพ QA (ต่างประเทศ)"),
    ).toEqual({
      raw: "6720025,อภิเดช บัวสุข,ประกันคุณภาพ QA (ต่างประเทศ)",
      code: "6720025",
      name: "อภิเดช บัวสุข",
      department: "ประกันคุณภาพ QA (ต่างประเทศ)",
    });

    expect(parseParticipant("6666666,วลัยลักษณ์  เดือนกอง,ทอ")).toEqual({
      raw: "6666666,วลัยลักษณ์  เดือนกอง,ทอ",
      code: "6666666",
      name: "วลัยลักษณ์ เดือนกอง",
      department: "ทอ",
    });

    expect(parseParticipant("TCM-042 | สมชาย ใจดี | ฝ่ายออกแบบ")).toEqual({
      raw: "TCM-042 | สมชาย ใจดี | ฝ่ายออกแบบ",
      code: "TCM-042",
      name: "สมชาย ใจดี",
      department: "ฝ่ายออกแบบ",
    });

    expect(parseParticipant("TCM-310 สุดา งามพร้อม (ฝ่ายไอที)")).toEqual({
      raw: "TCM-310 สุดา งามพร้อม (ฝ่ายไอที)",
      code: "TCM-310",
      name: "สุดา งามพร้อม",
      department: "ฝ่ายไอที",
    });

    expect(parseParticipant("กิตติพงษ์ แซ่ตั้ง")).toEqual({
      raw: "กิตติพงษ์ แซ่ตั้ง",
      code: "",
      name: "กิตติพงษ์ แซ่ตั้ง",
      department: "",
    });
  });

  it("parses UTF-8 BOM CSV/TXT with 'รหัสพนักงาน,ชื่อ - สกุล,แผนก' header", () => {
    const csvWithBom =
      "\uFEFFรหัสพนักงาน,ชื่อ - สกุล,แผนก\r\n" +
      "6730063,พิมพ์กมล จุลบาท,\r\n" +
      "\r\n" +
      "6720025,อภิเดช บัวสุข,ประกันคุณภาพ QA (ต่างประเทศ)\r\n" +
      "6666666,วลัยลักษณ์  เดือนกอง,ทอ\n";

    const list = parseParticipantText(csvWithBom);
    expect(list).toEqual([
      "6730063 พิมพ์กมล จุลบาท",
      "6720025 อภิเดช บัวสุข | ประกันคุณภาพ QA (ต่างประเทศ)",
      "6666666 วลัยลักษณ์ เดือนกอง | ทอ",
    ]);
  });

  it("filters by department and computes department headcount statistics", () => {
    const pool = [
      "6730063 พิมพ์กมล จุลบาท",
      "6910002 ฉายกริช หุ่นจำลอง | Carpet Studio",
      "6850001 สักกฉัฐ ศิวะบวร | CEO Office",
      "3420025 ประยูร แก้วน้อย | ทอ",
    ];

    expect(
      getParticipantDepartmentLabel(parseParticipant(pool[0])),
    ).toBe("ไม่ระบุแผนก");

    expect(filterParticipantsByDepartments(pool, [])).toEqual(pool);
    expect(filterParticipantsByDepartments(pool, ["ทอ", "ไม่ระบุแผนก"])).toEqual([
      "6730063 พิมพ์กมล จุลบาท",
      "3420025 ประยูร แก้วน้อย | ทอ",
    ]);

    const eligibleSet = new Set([pool[0], pool[1], pool[3]]);
    const stats = getDepartmentStats(pool, eligibleSet);
    expect(stats[stats.length - 1]).toEqual({
      name: "ไม่ระบุแผนก",
      total: 1,
      eligible: 1,
    });
    expect(stats.find((d) => d.name === "CEO Office")).toEqual({
      name: "CEO Office",
      total: 1,
      eligible: 0,
    });
  });
});
