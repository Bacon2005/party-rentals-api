import { type DataValidation, Workbook } from "exceljs";
import {
  arrivalLabel,
  type EventGuest,
  guestExportHeaders,
  guestExportValues,
  tableArrivalLabels,
  tableArrivalStatuses,
} from "./event-guests-dto";

const columnWidths = [28, 36, 12, 28, 48, 23];
const bodyFont = { name: "Arial", size: 11, color: { argb: "FF1E293B" } };

const arrivalValidation: DataValidation = {
  type: "list",
  formulae: [`"${arrivalLabel(true)},${arrivalLabel(false)}"`],
  showErrorMessage: true,
  errorStyle: "stop",
  error: "Choose Arrived or Not arrived.",
};

const tableArrivalValidation: DataValidation = {
  ...arrivalValidation,
  formulae: [`"${tableArrivalStatuses.map((status) => tableArrivalLabels[status]).join(",")}"`],
  error: "Choose a table arrival status from the list.",
};

function wrappedLines(value: string, width: number) {
  return value.split("\n").reduce((lines, line) => {
    return lines + Math.max(1, Math.ceil(line.length / width));
  }, 0);
}

export async function eventGuestsXlsx(eventName: string, guests: EventGuest[]) {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet("Guest list", {
    views: [{ state: "frozen", ySplit: 2, showGridLines: false }],
    properties: { defaultRowHeight: 21 },
  });
  sheet.columns = columnWidths.map((width) => ({ width }));

  const lastColumn = guestExportHeaders.length;
  sheet.mergeCells(1, 1, 1, lastColumn);
  const title = sheet.getCell("A1");
  title.value = eventName;
  title.font = { ...bodyFont, size: 22, bold: true };
  title.alignment = { vertical: "middle", wrapText: true };
  sheet.getRow(1).height = Math.min(409, wrappedLines(eventName, 80) * 28 + 12);

  const header = sheet.addRow(guestExportHeaders);
  header.height = 24;
  header.eachCell((cell) => {
    cell.font = { ...bodyFont, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF5B21B6" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  });

  for (const guest of guests) {
    const values = guestExportValues(guest);
    const row = sheet.addRow(values.map((value) => value || null));
    const lines = Math.max(
      ...values.map((value, i) => wrappedLines(value, columnWidths[i] * 0.82)),
    );
    row.height = Math.min(409, lines * 15 + 6);
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = bodyFont;
      cell.alignment = { vertical: "middle", wrapText: true };
      cell.border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
    });

    const arrival = row.getCell(lastColumn);
    arrival.dataValidation =
      guest.ticketName !== null ? arrivalValidation : tableArrivalValidation;
    arrival.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF3E8FF" },
    };
  }

  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
