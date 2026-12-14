import { and, eq, gt, inArray, ne, not, or, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  event,
  eventTable,
  eventTicket,
  profiles,
  reservation,
  reservationItem,
} from "@/db/schema";
import { getProfile, requireApiTier } from "@/lib/auth";
import { canReserveSeats, tableSeatCount } from "@/lib/event-capacity";
import {
  effectiveReservationStatus,
  paymentHoldDeadline,
  tableHoldExpired,
  ticketHoldExpired,
  reservationPaymentSubmitted,
  unpaidTicketHold,
} from "@/lib/table-holds";

const reservationFiltersSchema = z.object({
  eventId: z.string().uuid().optional(),
  reservationId: z.string().uuid().optional(),
  scope: z.literal("mine").optional(),
});

const createReservationSchema = z.union([
  z.object({ ticketId: z.string().uuid(), tableId: z.never().optional() }),
  z.object({ tableId: z.string().uuid(), ticketId: z.never().optional() }),
]);

const eventEnded = {
  status: 409,
  body: { code: "EVENT_ENDED", error: "This event has ended. Ticket sales are closed." },
};

// GET /api/reservations?eventId=<uuid>&reservationId=<uuid> (both optional)
export async function GET(req: Request) {
  const user = await getProfile(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const filters = reservationFiltersSchema.safeParse({
    eventId: searchParams.get("eventId") ?? undefined,
    reservationId: searchParams.get("reservationId") ?? undefined,
    scope: searchParams.get("scope") ?? undefined,
  });
  if (!filters.success) {
    return NextResponse.json(
      { error: "Invalid query", details: filters.error.flatten() },
      { status: 400 },
    );
  }

  const itemEventId = sql`coalesce(${eventTicket.eventId}, ${eventTable.eventId})`;
  const rows = await db
    .select({
      reservationId: reservation.reservationId,
      reservationStatus: effectiveReservationStatus,
      reservedAt: reservation.reservedAt,
      expiresAt: sql<Date | null>`case when ${unpaidTicketHold} then ${paymentHoldDeadline} end`.mapWith(reservation.reservedAt),
      reservationItemId: reservationItem.reservationItemId,
      itemType: reservationItem.itemType,
      itemName: sql<
        string | null
      >`coalesce(${eventTicket.name}, ${eventTable.label})`,
      ticketId: reservationItem.ticketId,
      tableId: reservationItem.tableId,
      unitPrice: reservationItem.unitPrice,
      eventId: event.eventId,
      eventName: event.eventName,
      eventImageUrl: event.eventImage,
      eventLocation: event.location,
      eventStartTime: event.startTime,
      eventEndTime: event.endTime,
      attendeeName: profiles.name,
      attendeeEmail: profiles.email,
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservation.reservationId, reservationItem.reservationId),
    )
    .innerJoin(profiles, eq(profiles.id, reservation.attendeeId))
    .leftJoin(eventTicket, eq(eventTicket.ticketId, reservationItem.ticketId))
    .leftJoin(eventTable, eq(eventTable.tableId, reservationItem.tableId))
    .innerJoin(event, eq(event.eventId, itemEventId))
    .where(
      and(
        or(eq(reservation.attendeeId, user.id), eq(event.hostId, user.id)),
        filters.data.eventId
          ? eq(event.eventId, filters.data.eventId)
          : undefined,
        filters.data.reservationId
          ? eq(reservation.reservationId, filters.data.reservationId)
          : undefined,
        filters.data.scope === "mine"
          ? eq(reservation.attendeeId, user.id)
          : or(eq(reservation.attendeeId, user.id), eq(event.hostId, user.id)),
        filters.data.scope === "mine" && filters.data.reservationId
          ? undefined
          : not(unpaidTicketHold),
        filters.data.reservationId ? undefined : or(
          ne(reservationItem.itemType, "ticket"),
          ne(reservation.status, "Cancelled"),
        ),
      ),
    );

  return NextResponse.json({
    data: rows.map((row) => ({
      ...row,
      unitPrice: Number(row.unitPrice),
    })),
  });
}

async function reserveTable(tableId: string, attendeeId: string) {
  return db.transaction(async (tx) => {
    const [table] = await tx
      .select({
        price: eventTable.tablePrice,
        status: eventTable.status,
        seats: tableSeatCount,
        eventId: event.eventId,
        eventCapacity: event.capacity,
      })
      .from(eventTable)
      .innerJoin(event, eq(event.eventId, eventTable.eventId))
      .where(and(eq(eventTable.tableId, tableId), eq(event.status, "published")))
      .for("update", { of: [eventTable, event] });

    if (!table) {
      return { status: 404, body: { error: "Published table not found" } };
    }

    const [active] = await tx
      .select({
        reservationId: reservation.reservationId,
        reservationItemId: reservationItem.reservationItemId,
        attendeeId: reservation.attendeeId,
        reservationStatus: reservation.status,
        unitPrice: reservationItem.unitPrice,
        paymentSubmitted: reservationPaymentSubmitted,
      })
      .from(reservationItem)
      .innerJoin(
        reservation,
        eq(reservation.reservationId, reservationItem.reservationId),
      )
      .where(
        and(
          eq(reservationItem.tableId, tableId),
          inArray(reservation.status, ["Pending", "Confirmed"]),
          not(tableHoldExpired),
        ),
      )
      .limit(1);

    if (active?.attendeeId === attendeeId) {
      return {
        status: 200,
        body: {
          data: {
            reservationId: active.reservationId,
            reservationItemId: active.reservationItemId,
            reservationStatus: active.reservationStatus,
            tableId,
            paymentRequired: Number(active.unitPrice) > 0,
            paymentSubmitted: active.paymentSubmitted,
          },
        },
      };
    }

    if (active || table.status !== "Available") {
      return { status: 409, body: { error: "This table is already reserved" } };
    }

    if (!(await canReserveSeats(tx, table.eventId, table.eventCapacity, table.seats))) {
      return { status: 409, body: { error: "There aren't enough spots left for this table." } };
    }

    const [created] = await tx
      .insert(reservation)
      .values({ attendeeId, status: "Pending", reservedAt: sql`statement_timestamp()` })
      .returning({ reservationId: reservation.reservationId });
    const [item] = await tx
      .insert(reservationItem)
      .values({
        reservationId: created.reservationId,
        tableId,
        itemType: "table",
        unitPrice: table.price,
      })
      .returning({ reservationItemId: reservationItem.reservationItemId });

    return {
      status: 201,
      body: {
        data: {
          reservationId: created.reservationId,
          reservationItemId: item.reservationItemId,
          reservationStatus: "Pending",
          tableId,
          paymentRequired: Number(table.price) > 0,
          paymentSubmitted: false,
        },
      },
    };
  });
}

// DELETE /api/reservations?reservationItemId=... -> release the attendee's unpaid ticket hold
export async function DELETE(req: Request) {
  const user = await getProfile(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = z.string().uuid().safeParse(new URL(req.url).searchParams.get("reservationItemId"));
  if (!id.success) return NextResponse.json({ error: "Invalid reservation item." }, { status: 400 });

  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select({ id: reservation.reservationId, status: reservation.status })
      .from(reservationItem)
      .innerJoin(reservation, eq(reservation.reservationId, reservationItem.reservationId))
      .where(and(
        eq(reservationItem.reservationItemId, id.data),
        eq(reservationItem.itemType, "ticket"),
        eq(reservation.attendeeId, user.id),
      ))
      .for("update", { of: reservation });

    if (!booking) return NextResponse.json({ error: "Ticket reservation not found." }, { status: 404 });
    if (booking.status === "Cancelled") return new Response(null, { status: 204 });

    const [hold] = await tx
      .select({ unpaid: unpaidTicketHold })
      .from(reservationItem)
      .innerJoin(reservation, eq(reservationItem.reservationId, reservation.reservationId))
      .where(eq(reservationItem.reservationItemId, id.data));

    if (!hold?.unpaid) {
      return NextResponse.json({ error: "Only unpaid ticket holds can be cancelled." }, { status: 409 });
    }

    await tx.update(reservation).set({ status: "Cancelled" }).where(eq(reservation.reservationId, booking.id));
    return new Response(null, { status: 204 });
  });
}

// POST /api/reservations -> create one reservation item for a ticket or table
export async function POST(req: Request) {
  const gate = await requireApiTier(req, "verified_guest");
  if (gate.response) return gate.response;
  const user = gate.user;

  const parsed = createReservationSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (parsed.data.tableId !== undefined) {
    const result = await reserveTable(parsed.data.tableId, user.id);
    return NextResponse.json(result.body, { status: result.status });
  }

  const { ticketId } = parsed.data;
  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ ticket: eventTicket, parentEvent: event })
      .from(eventTicket)
      .innerJoin(event, eq(eventTicket.eventId, event.eventId))
      .where(eq(eventTicket.ticketId, ticketId))
      .limit(1);

    if (row?.parentEvent.status !== "published") {
      return {
        status: 404,
        body: { error: "Published ticket not found" },
      };
    }

    const [lockedEvent] = await tx
      .select({
        capacity: event.capacity,
        status: event.status,
        ended: sql<boolean>`${event.endTime} <= statement_timestamp()`,
      })
      .from(event)
      .where(eq(event.eventId, row.parentEvent.eventId))
      .for("update");

    if (lockedEvent?.status !== "published") {
      return {
        status: 404,
        body: { error: "Published ticket not found" },
      };
    }
    if (lockedEvent.ended) return eventEnded;

    const today = new Date().toISOString().slice(0, 10);
    if (row.ticket.salesStart && today < row.ticket.salesStart) {
      return { status: 409, body: { error: "Ticket sales have not started" } };
    }
    if (row.ticket.salesEnd && today > row.ticket.salesEnd) {
      return { status: 409, body: { error: "Ticket sales have ended" } };
    }

    const paymentRequired = Number(row.ticket.ticketPrice) > 0;
    if (paymentRequired) {
      const [existing] = await tx
        .select({
          reservationId: reservation.reservationId,
          reservationItemId: reservationItem.reservationItemId,
        })
        .from(reservationItem)
        .innerJoin(reservation, eq(reservation.reservationId, reservationItem.reservationId))
        .where(and(
          eq(reservation.attendeeId, user.id),
          eq(reservationItem.ticketId, ticketId),
          unpaidTicketHold,
          not(ticketHoldExpired),
        ))
        .limit(1)
        .for("update", { of: reservation });

      if (existing) return { status: 200, body: { data: { ...existing, ticketId, paymentRequired } } };
    }

    if (!(await canReserveSeats(tx, row.parentEvent.eventId, lockedEvent.capacity, 1))) {
      return { status: 409, body: { error: "This event is at capacity" } };
    }
    const reservedAt = sql<Date>`statement_timestamp()`;
    // Check the end time in the write itself in case the event ended during the transaction.
    const [createdReservation] = await tx
      .insert(reservation)
      .select(
        tx
          .select({
            reservationId: sql<string>`gen_random_uuid()`.as("reservation_id"),
            attendeeId: sql<string>`${user.id}::uuid`.as("attendee_id"),
            status: sql<string>`${paymentRequired ? "Pending" : "Confirmed"}::text`.as("status"),
            reservedAt: reservedAt.as("reserved_at"),
          })
          .from(event)
          .where(and(eq(event.eventId, row.parentEvent.eventId), gt(event.endTime, reservedAt))),
      )
      .returning({ reservationId: reservation.reservationId });
    if (!createdReservation) return eventEnded;

    const [createdItem] = await tx
      .insert(reservationItem)
      .values({
        reservationId: createdReservation.reservationId,
        ticketId: row.ticket.ticketId,
        itemType: "ticket",
        unitPrice: row.ticket.ticketPrice,
      })
      .returning({ reservationItemId: reservationItem.reservationItemId });

    return {
      status: 201,
      body: {
        data: {
          reservationId: createdReservation.reservationId,
          reservationItemId: createdItem.reservationItemId,
          ticketId: row.ticket.ticketId,
          paymentRequired,
        },
      },
    };
  });

  return NextResponse.json(result.body, { status: result.status });
}
