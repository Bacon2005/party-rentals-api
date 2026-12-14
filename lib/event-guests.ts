import { and, eq, isNull, ne, sql } from "drizzle-orm";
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

// PostgreSQL changes xmin on each write, so undo can target the exact row version.
const ticketCheckInVersion = sql<string>`${ticketAttendance}.xmin::text`;
const tableCheckInVersion = sql<string>`${tableAttendance}.xmin::text`;

export async function getEventGuests(
  hostId: string,
  eventId: string,
): Promise<{ name: string; guests: EventGuest[] } | null> {
  const ownedEvent = and(eq(event.eventId, eventId), eq(event.hostId, hostId));
  const [hostEvent] = await db
    .select({ name: event.eventName })
    .from(event)
    .where(ownedEvent);
  if (!hostEvent) return null;

  const rows = await db
    .select({
      id: reservationItem.reservationItemId,
      buyer: profiles.name,
      email: profiles.email,
      ticketName: eventTicket.name,
      tableLabel: eventTable.label,
      tableGuests: tableReservationGuests.names,
      arrived: sql<boolean>`coalesce(${ticketAttendance.arrived}, false)`,
      scannedAt: ticketAttendance.scannedAt,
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

  return {
    name: hostEvent.name,
    guests: rows.map((row) => ({
      ...row,
      scannedAt: row.scannedAt?.toISOString() ?? null,
    })),
  };
}

function confirmedEventTicket(hostId: string, eventId: string | undefined, itemId: string) {
  return and(
    eq(reservationItem.reservationItemId, itemId),
    eq(reservationItem.itemType, "ticket"),
    eq(reservation.status, "Confirmed"),
    eventId === undefined ? undefined : eq(event.eventId, eventId),
    eq(event.hostId, hostId),
  );
}

export async function setTicketArrival(
  hostId: string,
  eventId: string,
  itemId: string,
  arrived: boolean,
  expectedArrived?: boolean,
  checkInVersion?: string,
) {
  const expectedArrival = expectedArrived === undefined
    ? undefined
    : eq(sql`coalesce(${ticketAttendance.arrived}, false)`, expectedArrived);
  const expectedVersion = checkInVersion === undefined
    ? undefined
    : eq(ticketCheckInVersion, checkInVersion);
  const confirmedTicket = db
    .select({
      reservationItemId: reservationItem.reservationItemId,
      arrived: sql<boolean>`${arrived}::boolean`.as("arrived"),
      scannedAt: sql`null::timestamptz`.as("scanned_at"),
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservationItem.reservationId, reservation.reservationId),
    )
    .innerJoin(eventTicket, eq(reservationItem.ticketId, eventTicket.ticketId))
    .innerJoin(event, eq(eventTicket.eventId, event.eventId))
    .leftJoin(ticketAttendance, eq(ticketAttendance.reservationItemId, reservationItem.reservationItemId))
    .where(and(confirmedEventTicket(hostId, eventId, itemId), expectedArrival, expectedVersion));

  const [updated] = await db
    .insert(ticketAttendance)
    .select(confirmedTicket)
    .onConflictDoUpdate({
      target: ticketAttendance.reservationItemId,
      set: { arrived },
      setWhere: and(expectedArrival, expectedVersion, arrived ? undefined : isNull(ticketAttendance.scannedAt)),
    })
    .returning({ arrived: ticketAttendance.arrived, checkInVersion: ticketCheckInVersion });

  return updated;
}

export async function checkInTicket(hostId: string, eventId: string | undefined, itemId: string) {
  return db.transaction(async (tx) => {
    const [ticket] = await tx
      .select({
        attendeeName: profiles.name,
        ticketName: eventTicket.name,
        eventName: event.eventName,
      })
      .from(reservationItem)
      .innerJoin(reservation, eq(reservationItem.reservationId, reservation.reservationId))
      .innerJoin(profiles, eq(reservation.attendeeId, profiles.id))
      .innerJoin(eventTicket, eq(reservationItem.ticketId, eventTicket.ticketId))
      .innerJoin(event, eq(eventTicket.eventId, event.eventId))
      .where(and(confirmedEventTicket(hostId, eventId, itemId), ne(event.status, "cancelled")))
      .for("share", { of: [reservationItem, reservation, eventTicket, event] });
    if (!ticket) return null;

    const scannedAt = sql`statement_timestamp()`;
    const [updated] = await tx
      .insert(ticketAttendance)
      .values({ reservationItemId: itemId, arrived: true, scannedAt })
      .onConflictDoUpdate({
        target: ticketAttendance.reservationItemId,
        set: { arrived: true, scannedAt },
        setWhere: and(eq(ticketAttendance.arrived, false), isNull(ticketAttendance.scannedAt)),
      })
      .returning({ scannedAt: ticketAttendance.scannedAt });

    if (updated) return { ...ticket, status: "checked_in" as const, ...updated };

    // A conflicting scan or manual check-in already claimed this attendance row.
    const [previous] = await tx
      .select({ scannedAt: ticketAttendance.scannedAt })
      .from(ticketAttendance)
      .where(eq(ticketAttendance.reservationItemId, itemId));
    return { ...ticket, status: "already_used" as const, scannedAt: previous.scannedAt };
  });
}

export async function setTableArrival(
  hostId: string,
  eventId: string,
  itemId: string,
  status: TableArrivalStatus,
  expectedStatus?: TableArrivalStatus,
  checkInVersion?: string,
) {
  const expectedArrival = expectedStatus === undefined
    ? undefined
    : eq(sql`coalesce(${tableAttendance.status}, 'not_arrived')`, expectedStatus);
  const expectedVersion = checkInVersion === undefined
    ? undefined
    : eq(tableCheckInVersion, checkInVersion);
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
    .leftJoin(tableAttendance, eq(tableAttendance.reservationItemId, reservationItem.reservationItemId))
    .where(
      and(
        eq(reservationItem.reservationItemId, itemId),
        eq(reservationItem.itemType, "table"),
        eq(reservation.status, "Confirmed"),
        eq(event.eventId, eventId),
        eq(event.hostId, hostId),
        expectedArrival,
        expectedVersion,
      ),
    );

  const [updated] = await db
    .insert(tableAttendance)
    .select(confirmedTable)
    .onConflictDoUpdate({
      target: tableAttendance.reservationItemId,
      set: { status },
      setWhere: and(expectedArrival, expectedVersion),
    })
    .returning({ tableArrivalStatus: tableAttendance.status, checkInVersion: tableCheckInVersion });

  return updated;
}
