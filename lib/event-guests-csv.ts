import {
  type EventGuest,
  guestExportHeaders,
  guestExportValues,
} from "./event-guests-dto";

function csvCell(value: string) {
  // Keep spreadsheet apps from treating user-supplied names as formulas.
  const safeValue = /^[\t\r\n]|^\s*[=+@＝＋＠－-]/u.test(value)
    ? `'${value}`
    : value;
  return `"${safeValue.replaceAll('"', '""')}"`;
}

export function eventGuestsCsv(eventName: string, guests: EventGuest[]) {
  const rows = [
    ["Event", ...guestExportHeaders],
    ...guests.map((guest) => [eventName, ...guestExportValues(guest)]),
  ];

  // The UTF-8 BOM preserves accented and non-Latin names in Excel.
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
