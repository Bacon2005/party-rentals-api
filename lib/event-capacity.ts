import { and, count, eq, exists, inArray, not, or, sql } from "drizzle-orm";
import type { db } from "@/db";
import {
  event,
  eventTable,
  eventTicket,
  reservation,
  reservationItem,
} from "@/db/schema";
import { tableHoldExpired, ticketHoldExpired } from "@/lib/table-holds";

const activeReservation = inArray(reservation.status, ["Pending", "Confirmed"]);

// A legacy table without a seat count still holds a spot for its booker.
export const tableSeatCount = sql<number>`coalesce(${eventTable.capacity}, 1)`;

export function reservedEventSeats(
  database: Pick<typeof db, "select">,
  eventId: typeof event.eventId,
) {
  const tickets = database
    .select({ seats: count(reservation.reservationId).as("seats") })
    .from(eventTicket)
    .leftJoin(
      reservationItem,
      eq(reservationItem.ticketId, eventTicket.ticketId),
    )
    .leftJoin(
      reservation,
      and(
        eq(reservation.reservationId, reservationItem.reservationId),
        activeReservation,
        not(ticketHoldExpired),
      ),
    )
    .where(eq(eventTicket.eventId, eventId))
    .groupBy(eventTicket.eventId);

  const activeTableBooking = database
    .select({ id: reservationItem.reservationItemId })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservation.reservationId, reservationItem.reservationId),
    )
    .where(
      and(
        eq(reservationItem.tableId, eventTable.tableId),
        activeReservation,
        not(tableHoldExpired),
      ),
    );

  const tableReserved = or(
    eq(eventTable.status, "Reserved"),
    exists(activeTableBooking),
  );
  const tables = database
    .select({
      seats:
        sql<number>`sum(case when ${tableReserved} then ${tableSeatCount} else 0 end)`.as(
          "seats",
        ),
    })
    .from(eventTable)
    .where(eq(eventTable.eventId, eventId))
    .groupBy(eventTable.eventId);

  // The sum is null for events with no ticket or table inventory.
  return sql<
    number | null
  >`(select sum(seats) from (${tickets.unionAll(tables)}) as capacity_totals)`.mapWith(
    Number,
  );
}

export async function canReserveSeats(
  database: Pick<typeof db, "select">,
  eventId: string,
  capacity: number | null,
  requestedSeats: number,
) {
  if (capacity === null) return true;

  const [row] = await database
    .select({ reserved: reservedEventSeats(database, event.eventId) })
    .from(event)
    .where(eq(event.eventId, eventId));

  return (row.reserved ?? 0) + requestedSeats <= capacity;
}
