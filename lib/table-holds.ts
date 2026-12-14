import { sql } from "drizzle-orm";
import { paymentProof, reservation, reservationItem } from "@/db/schema";

export const reservationPaymentSubmitted = sql<boolean>`exists (
  select 1 from ${paymentProof} as submitted
  where submitted.reservation_item_id = ${reservationItem}.reservation_item_id
    and submitted.status in ('pending', 'succeeded')
)`;

export const paymentHoldDeadline = sql<Date>`(
  ${reservation}.reserved_at + interval '15 minutes'
)`.mapWith(reservation.reservedAt);

export const tableHoldExpired = sql<boolean>`(
  ${reservation}.status = 'Pending'
  and ${reservationItem}.item_type = 'table'
  and ${reservationItem}.unit_price > 0
  and ${paymentHoldDeadline} <= statement_timestamp()
  and not ${reservationPaymentSubmitted}
)`;

export const unpaidTicketHold = sql<boolean>`(
  ${reservation}.status = 'Pending'
  and ${reservationItem}.item_type = 'ticket'
  and ${reservationItem}.unit_price > 0
  and not ${reservationPaymentSubmitted}
)`;

export const ticketHoldExpired = sql<boolean>`(
  ${unpaidTicketHold} and ${paymentHoldDeadline} <= statement_timestamp()
)`;

export const effectiveReservationStatus = sql<string>`case
  when ${tableHoldExpired} or ${ticketHoldExpired} then 'Expired'
  else ${reservation}.status
end`;
