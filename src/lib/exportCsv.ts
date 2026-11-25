import type { DrawLogEntry, WinnerRecord } from "@/types/lottery";

const UTF8_BOM = "\uFEFF";

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatThaiDateTime(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat("th-TH", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return iso;
  }
}

export function buildWinnersCsv(winners: readonly WinnerRecord[]): string {
  const headers = [
    "ลำดับ",
    "รางวัล",
    "ระดับรางวัล",
    "รหัสพนักงาน/เลขลูกบอล",
    "ชื่อผู้โชคดี",
    "แผนก",
    "ลูกบอลสีทอง",
    "เวลาที่สุ่ม",
  ];

  const rows = winners.map((w, idx) => [
    idx + 1,
    w.prizeName,
    w.prizeTier,
    w.participantId,
    w.participantName,
    w.department || "-",
    w.isGoldBall ? "ใช่" : "ไม่ใช่",
    formatThaiDateTime(w.drawnAt),
  ]);

  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
  return UTF8_BOM + lines.join("\r\n");
}

export function buildAuditLogsCsv(logs: readonly DrawLogEntry[]): string {
  const headers = [
    "ลำดับ",
    "เวลา",
    "รางวัล",
    "ระดับรางวัล",
    "รหัสพนักงาน",
    "ชื่อ-นามสกุล",
    "แผนก",
    "สถานะ",
    "ลูกบอลสีทอง",
  ];

  const rows = logs.map((entry, idx) => [
    idx + 1,
    formatThaiDateTime(entry.timestamp),
    entry.prizeName,
    entry.prizeTier,
    entry.participantId,
    entry.participantName,
    entry.department || "-",
    entry.status === "confirmed" ? "ยืนยัน" : "สุ่มใหม่ (ไม่อยู่ในงาน)",
    entry.isGoldBall ? "ใช่" : "ไม่ใช่",
  ]);

  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
  return UTF8_BOM + lines.join("\r\n");
}

export function downloadCsvFile(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
