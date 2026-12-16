export type BookingStatus = "Confirmed" | "Pending" | "Denied";
export type BookingStatusFilter = "Active" | BookingStatus;
export type BookingKind = "vip" | "table" | "general";
export type BookingEvent = { id: string; name: string };

export interface Booking {
  id: string;
  reservationId: string;
  name: string;
  email: string;
  phone: string;
  eventId: string;
  event: string;
  eventDate: string;
  eventTime: string;
  type: string;
  kind: BookingKind;
  guests: number;
  tableCapacity: number | null;
  amount: number;
  screenshotUrl: string | null;
  profileUrl: string | null;
  bookingDate: string;
  bookingTime: string;
  status: BookingStatus;
  paymentReference: string | null;
}

export interface BookingFilterState {
  search: string;
  event: string;
  type: string;
  status: BookingStatusFilter;
}
