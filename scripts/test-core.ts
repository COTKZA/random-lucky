import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildAuditLogsCsv,
  buildWinnersCsv,
  escapeCsvCell,
} from "../src/lib/exportCsv.ts";
import { normalizeParticipants } from "../src/lib/normalizeParticipants.ts";
import {
  assignGoldenBallIds,
  drawSecureWinners,
  secureRandomInt,
} from "../src/lib/random.ts";

test("secureRandomInt stays in bounds [0, max) and passes uniformity sanity check", () => {
  const buckets = new Array<number>(10).fill(0);
  const trials = 10_000;
  for (let i = 0; i < trials; i++) {
    const v = secureRandomInt(10);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 10);
    buckets[v] = (buckets[v] ?? 0) + 1;
  }
  // Expected 1000 per bucket; reject extreme bias
  for (const count of buckets) {
    assert.ok(count > 820 && count < 1180, `Bucket count out of expected range: ${count}`);
  }
  assert.equal(secureRandomInt(1), 0);
  assert.throws(() => secureRandomInt(0));
  assert.throws(() => secureRandomInt(-5));
});

test("drawSecureWinners returns distinct participants and never exceeds pool size", () => {
  const sample = Array.from({ length: 50 }, (_, i) => ({
    id: `E${String(i + 1).padStart(3, "0")}`,
    ballLabel: `E${String(i + 1).padStart(3, "0")}`,
    name: `พนักงาน ${i + 1}`,
    department: "ฝ่ายทอพรม",
    present: true,
  }));

  const winners = drawSecureWinners(sample, 10);
  assert.equal(winners.length, 10);
  const uniqueIds = new Set(winners.map((w) => w.id));
  assert.equal(uniqueIds.size, 10);

  const clamped = drawSecureWinners(sample.slice(0, 3), 10);
  assert.equal(clamped.length, 3);
});

test("assignGoldenBallIds selects exact unique count", () => {
  const ids = Array.from({ length: 500 }, (_, i) => `E${i + 1}`);
  const gold = assignGoldenBallIds(ids, 8);
  assert.equal(gold.length, 8);
  assert.equal(new Set(gold).size, 8);
});

test("normalizeParticipants handles non-array, duplicates, blank names, auto-IDs, and Thai UTF-8", () => {
  // Non-array check
  const nonArr = normalizeParticipants({ name: "not an array" }, "upload");
  assert.equal(nonArr.participants.length, 0);
  assert.ok(nonArr.report.structureError);

  // Mixed valid & invalid entries
  const raw = [
    { id: "E001", name: "สมชาย ใจดี", department: "ฝ่ายผลิต", present: true },
    { id: "E001", name: "สมชาย ซ้ำรหัส", department: "ฝ่ายผลิต" }, // duplicate ID
    { id: "E002", name: "   ", department: "ฝ่ายขาย" }, // blank name
    { name: "นภัสสร ทอฝัน" }, // missing id -> auto-number, missing present -> true
    { id: "E003", name: "กิตติศักดิ์ มั่งมี", present: false },
    "invalid-row",
  ];

  const res = normalizeParticipants(raw, "data.json");
  assert.equal(res.report.totalRaw, 6);
  assert.equal(res.report.loadedCount, 3);
  assert.equal(res.report.skippedCount, 3);
  assert.equal(res.participants[0]?.id, "E001");
  assert.equal(res.participants[1]?.id, "1");
  assert.equal(res.participants[1]?.present, true);
  assert.equal(res.participants[1]?.department, "");
  assert.equal(res.participants[2]?.id, "E003");
  assert.equal(res.participants[2]?.present, false);
});

test("data.sample.json loads cleanly with 500 Thai participants and 0 skipped", () => {
  const samplePath = path.join(process.cwd(), "src", "data", "data.sample.json");
  const raw = JSON.parse(fs.readFileSync(samplePath, "utf8"));
  const res = normalizeParticipants(raw, "sample", { usingSampleFallback: true });
  assert.equal(res.report.loadedCount, 500);
  assert.equal(res.report.skippedCount, 0);
  assert.equal(res.report.usingSampleFallback, true);
});

test("CSV export includes UTF-8 BOM and properly escapes commas/quotes", () => {
  assert.equal(escapeCsvCell('สวัสดี, "2027"'), '"สวัสดี, ""2027"""');

  const csv = buildWinnersCsv([
    {
      recordId: "w1",
      prizeId: "p1",
      prizeName: "รางวัลใหญ่, ทองคำ",
      prizeTier: "grand",
      participantId: "E001",
      ballLabel: "E001",
      participantName: "สมชาย ใจดี",
      department: "ฝ่ายทอพรม",
      isGoldBall: true,
      drawnAt: "2026-12-31T12:00:00.000Z",
    },
  ]);

  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"รางวัลใหญ่, ทองคำ"'));
  assert.ok(csv.includes("สมชาย ใจดี"));

  const logCsv = buildAuditLogsCsv([
    {
      logId: "l1",
      timestamp: "2026-12-31T12:00:00.000Z",
      prizeId: "p1",
      prizeName: "รางวัลปลอบใจ",
      prizeTier: "small",
      participantId: "E009",
      ballLabel: "E009",
      participantName: "นภัสสร ศรีสุวรรณ",
      department: "ฝ่ายออกแบบ",
      isGoldBall: false,
      status: "redrawn",
    },
  ]);
  assert.ok(logCsv.startsWith("\uFEFF"));
  assert.ok(logCsv.includes("สุ่มใหม่ (ไม่อยู่ในงาน)"));
});
