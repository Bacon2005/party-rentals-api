import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  event,
  eventTable,
  eventTicket,
  profiles,
  reservation,
  reservationItem,
  tableAttendance,
  tableReservationGuests,
  ticketAttendance,
} from "@/db/schema";
import type { EventGuest, TableArrivalStatus } from "./event-guests-dto";

export async function getEventGuests(hostId: string, eventId: string) {
  const ownedEvent = and(eq(event.eventId, eventId), eq(event.hostId, hostId));
  const [hostEvent] = await db
    .select({ name: event.eventName })
    .from(event)
    .where(ownedEvent);
  if (!hostEvent) return null;

  const guests: EventGuest[] = await db
    .select({
      id: reservationItem.reservationItemId,
      buyer: profiles.name,
      email: profiles.email,
      ticketName: eventTicket.name,
      tableLabel: eventTable.label,
      tableGuests: tableReservationGuests.names,
      arrived: sql<boolean>`coalesce(${ticketAttendance.arrived}, false)`,
      tableArrivalStatus: tableAttendance.status,
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservationItem.reservationId, reservation.reservationId),
    )
    .innerJoin(profiles, eq(reservation.attendeeId, profiles.id))
    .leftJoin(eventTicket, eq(reservationItem.ticketId, eventTicket.ticketId))
    .leftJoin(eventTable, eq(reservationItem.tableId, eventTable.tableId))
    .leftJoin(
      tableReservationGuests,
      eq(
        reservationItem.reservationItemId,
        tableReservationGuests.reservationItemId,
      ),
    )
    .leftJoin(
      ticketAttendance,
      eq(reservationItem.reservationItemId, ticketAttendance.reservationItemId),
    )
    .leftJoin(
      tableAttendance,
      eq(reservationItem.reservationItemId, tableAttendance.reservationItemId),
    )
    .innerJoin(
      event,
      eq(
        event.eventId,
        sql`coalesce(${eventTicket.eventId}, ${eventTable.eventId})`,
      ),
    )
    .where(and(ownedEvent, eq(reservation.status, "Confirmed")))
    .orderBy(profiles.name, profiles.email, reservationItem.reservationItemId);

  return { name: hostEvent.name, guests };
}

export async function setTicketArrival(
  hostId: string,
  eventId: string,
  itemId: string,
  arrived: boolean,
) {
  const confirmedTicket = db
    .select({
      reservationItemId: reservationItem.reservationItemId,
      arrived: sql<boolean>`${arrived}::boolean`.as("arrived"),
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservationItem.reservationId, reservation.reservationId),
    )
    .innerJoin(eventTicket, eq(reservationItem.ticketId, eventTicket.ticketId))
    .innerJoin(event, eq(eventTicket.eventId, event.eventId))
    .where(
      and(
        eq(reservationItem.reservationItemId, itemId),
        eq(reservationItem.itemType, "ticket"),
        eq(reservation.status, "Confirmed"),
        eq(event.eventId, eventId),
        eq(event.hostId, hostId),
      ),
    );

  const [updated] = await db
    .insert(ticketAttendance)
    .select(confirmedTicket)
    .onConflictDoUpdate({
      target: ticketAttendance.reservationItemId,
      set: { arrived },
    })
    .returning({ arrived: ticketAttendance.arrived });

  return updated;
}

export async function setTableArrival(
  hostId: string,
  eventId: string,
  itemId: string,
  status: TableArrivalStatus,
) {
  const confirmedTable = db
    .select({
      reservationItemId: reservationItem.reservationItemId,
      status: sql<TableArrivalStatus>`${status}::text`.as("status"),
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservationItem.reservationId, reservation.reservationId),
    )
    .innerJoin(eventTable, eq(reservationItem.tableId, eventTable.tableId))
    .innerJoin(event, eq(eventTable.eventId, event.eventId))
    .where(
      and(
        eq(reservationItem.reservationItemId, itemId),
        eq(reservationItem.itemType, "table"),
        eq(reservation.status, "Confirmed"),
        eq(event.eventId, eventId),
        eq(event.hostId, hostId),
      ),
    );

  const [updated] = await db
    .insert(tableAttendance)
    .select(confirmedTable)
    .onConflictDoUpdate({
      target: tableAttendance.reservationItemId,
      set: { status },
    })
    .returning({ tableArrivalStatus: tableAttendance.status });

  return updated;
}
