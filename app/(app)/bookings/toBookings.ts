import type { getReservations } from "./data";
import type { Booking, BookingKind, BookingStatus } from "./types";

// toBookings.ts formats dates for Manila time, converts status and booking type into UI values,
// and fills in defaults for data it doesn’t have.
type Row = Awaited<ReturnType<typeof getReservations>>[number];

const TZ = "Asia/Manila";

const fmtDate = (d: Date | string | null) =>
  d
    ? new Date(d).toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: TZ,
      })
    : "—";

const fmtTime = (d: Date | string | null) =>
  d
    ? new Date(d).toLocaleTimeString("en-PH", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: TZ,
      })
    : "—";

function toStatus(s: string | null): BookingStatus {
  const v = (s ?? "").toLowerCase();
  if (v === "confirmed") return "Confirmed";
  if (v === "denied") return "Denied";
  return "Pending";
}

function toKind(type: string): BookingKind {
  const t = type.toLowerCase();
  if (t.includes("table")) return "table";
  if (t.includes("vip")) return "vip";
  return "general";
}

export function toBookings(rows: Row[]): Booking[] {
  return rows.map((r, i) => {
    const type = r.bookingType ?? "—";
    return {
      // reservationId can repeat if a reservation has several items
      id: `${r.reservationId}-${i}`,
      reservationId: r.reservationId,
      name: r.guestName ?? "Unknown",
      email: r.email ?? "",
      phone: "—",
      eventId: r.eventId,
      event: r.eventName,
      eventDate: "—",
      eventTime: "—",
      type,
      kind: toKind(type),
      guests: Math.max(1, r.tableGuestCount),
      tableCapacity: r.tableCapacity,
      amount: Number(r.amount ?? 0),
      screenshotUrl: r.screenshotUrl,
      profileUrl: r.profileUrl ?? null,
      bookingDate: fmtDate(r.bookingDate),
      bookingTime: fmtTime(r.bookingDate),
      status: toStatus(r.status),
      paymentReference: r.paymentReference ?? null,
    };
  });
}

export function formatBookingGuests({ guests, tableCapacity }: Booking) {
  return tableCapacity === null ? guests : `${guests} of ${tableCapacity}`;
}
