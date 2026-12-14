export const tableArrivalStatuses = ["not_arrived", "partial", "complete"] as const;
export type TableArrivalStatus = (typeof tableArrivalStatuses)[number];

export type GuestArrivalUpdate = { itemId: string; checkInVersion?: string } & (
  | { arrived: boolean; expectedArrived?: boolean }
  | { tableArrivalStatus: TableArrivalStatus; expectedTableArrivalStatus?: TableArrivalStatus }
);

export const tableArrivalLabels: Record<TableArrivalStatus, string> = {
  not_arrived: "Not arrived",
  partial: "Partially arrived",
  complete: "All guests arrived",
};

export type EventGuest = {
  id: string;
  buyer: string;
  email: string;
  ticketName: string | null;
  tableLabel: string | null;
  tableGuests: string[] | null;
  arrived: boolean;
  scannedAt: string | null;
  tableArrivalStatus: TableArrivalStatus | null;
};

export function arrivalLabel(arrived: boolean) {
  return arrived ? "Arrived" : "Not arrived";
}

export const guestExportHeaders = [
  "Booked by",
  "Email",
  "Type",
  "Ticket or table",
  "Table guest names",
  "Arrival",
];

export function guestExportValues(guest: EventGuest) {
  const isTicket = guest.ticketName !== null;
  return [
    guest.buyer,
    guest.email,
    isTicket ? "Ticket" : "Table",
    guest.ticketName ?? guest.tableLabel ?? "",
    guest.tableGuests?.join("\n") ?? "",
    isTicket
      ? arrivalLabel(guest.arrived)
      : tableArrivalLabels[guest.tableArrivalStatus ?? "not_arrived"],
  ];
}
