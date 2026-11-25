import type { DrawRecord } from "@/types/luckyDraw";

/**
 * Escapes a single CSV cell following RFC 4180 quoting rules.
 */
export function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Formats ISO timestamp for Thai Excel readability.
 */
function formatTimestampForCsv(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString("th-TH", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/**
 * Builds UTF-8 BOM CSV string containing round, timestamp, prize, code, name, and department.
 */
export function buildHistoryCsv(history: readonly DrawRecord[]): string {
  const headers = [
    "รอบที่",
    "วันเวลา",
    "ชื่อรางวัล",
    "รหัสพนักงาน",
    "ชื่อผู้โชคดี",
    "แผนก",
    "ข้อมูลเต็ม",
  ];
  const rows: string[] = [headers.map(escapeCsvCell).join(",")];

  for (const record of history) {
    const formattedTime = formatTimestampForCsv(record.timestamp);
    for (const winner of record.winners) {
      const cells = [
        String(record.round),
        formattedTime,
        record.prizeName,
        winner.code,
        winner.name,
        winner.department,
        winner.raw,
      ];
      rows.push(cells.map(escapeCsvCell).join(","));
    }
  }

  return `\uFEFF${rows.join("\r\n")}`;
}

/**
 * Triggers a browser file download of draw history as UTF-8 BOM CSV.
 */
export function downloadHistoryCsv(
  history: readonly DrawRecord[],
  filename = "tcm-lucky-draw-2027-history.csv",
): void {
  const csvContent = buildHistoryCsv(history);
  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
