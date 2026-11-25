import { describe, expect, it } from "vitest";
import {
  generateSampleParticipants,
  parseParticipant,
  parseParticipantText,
} from "@/utils/participants";

describe("participants utilities", () => {
  it("generates 600 sample employees with codes, Thai names, and departments", () => {
    const samples = generateSampleParticipants(600);
    expect(samples).toHaveLength(600);
    expect(samples[0]).toBe("TCM-001 พนักงานคนที่ 1 | ฝ่ายผลิต");
    expect(samples[599]).toBe("TCM-600 พนักงานคนที่ 600 | ฝ่ายไอที");

    for (const raw of samples) {
      const parsed = parseParticipant(raw);
      expect(parsed.code).toMatch(/^TCM-\d{3}$/);
      expect(parsed.name).toBeTruthy();
      expect(parsed.department).toBeTruthy();
    }
  });

  it("parses pipe, CSV, tab, parenthetical, and plain formats accurately", () => {
    expect(parseParticipant("TCM-042 | สมชาย ใจดี | ฝ่ายออกแบบ")).toEqual({
      raw: "TCM-042 | สมชาย ใจดี | ฝ่ายออกแบบ",
      code: "TCM-042",
      name: "สมชาย ใจดี",
      department: "ฝ่ายออกแบบ",
    });

    expect(parseParticipant("TCM-099 สมหญิง รักงาน | ฝ่ายบัญชีและการเงิน")).toEqual({
      raw: "TCM-099 สมหญิง รักงาน | ฝ่ายบัญชีและการเงิน",
      code: "TCM-099",
      name: "สมหญิง รักงาน",
      department: "ฝ่ายบัญชีและการเงิน",
    });

    expect(parseParticipant("TCM-105,อนันต์ เก่งมาก,ฝ่ายวิศวกรรม")).toEqual({
      raw: "TCM-105,อนันต์ เก่งมาก,ฝ่ายวิศวกรรม",
      code: "TCM-105",
      name: "อนันต์ เก่งมาก",
      department: "ฝ่ายวิศวกรรม",
    });

    expect(parseParticipant("TCM-200\tมานะ ขยัน\tฝ่ายคลังสินค้า")).toEqual({
      raw: "TCM-200\tมานะ ขยัน\tฝ่ายคลังสินค้า",
      code: "TCM-200",
      name: "มานะ ขยัน",
      department: "ฝ่ายคลังสินค้า",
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

  it("parses UTF-8 BOM CSV/TXT text, skips headers, and removes empty lines", () => {
    const csvWithBom =
      "\uFEFFรหัส,ชื่อ,แผนก\r\n" +
      "TCM-001,สมชาย ใจดี,ฝ่ายผลิต\r\n" +
      "\r\n" +
      '"TCM-002","สมหญิง, รักงาน","ฝ่ายขายและการตลาด"\n' +
      "TCM-003 มานี มีสุข | ฝ่ายบุคคล\n";

    const list = parseParticipantText(csvWithBom);
    expect(list).toEqual([
      "TCM-001 สมชาย ใจดี | ฝ่ายผลิต",
      "TCM-002 สมหญิง, รักงาน | ฝ่ายขายและการตลาด",
      "TCM-003 มานี มีสุข | ฝ่ายบุคคล",
    ]);
  });
});
