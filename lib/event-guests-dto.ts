export type EventGuest = {
  id: string;
  buyer: string;
  email: string;
  ticketName: string | null;
  tableLabel: string | null;
  tableGuests: string[] | null;
  arrived: boolean;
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
    isTicket ? arrivalLabel(guest.arrived) : "",
  ];
}
