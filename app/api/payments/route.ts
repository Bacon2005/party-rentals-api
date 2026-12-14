import { NextResponse } from "next/server";
import { and, eq, not, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getProfile } from "@/lib/auth";
import { db } from "@/db";
import {
  event,
  eventTable,
  eventTicket,
  paymentProof,
  reservation,
  reservationItem,
  profiles,
} from "@/db/schema";
import { createPaymentSchema } from "@/lib/payment-dto";
import {
  effectiveReservationStatus,
  tableHoldExpired,
  ticketHoldExpired,
  reservationPaymentSubmitted,
  unpaidTicketHold,
} from "@/lib/table-holds";

// GET /api/payments?eventId=<uuid>&reservationId=<uuid>  (both optional)
export async function GET(req: Request) {
  const user = await getProfile(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const filters = z
    .object({
      eventId: z.string().uuid().optional(),
      reservationId: z.string().uuid().optional(),
    })
    .safeParse({
      eventId: searchParams.get("eventId") ?? undefined,
      reservationId: searchParams.get("reservationId") ?? undefined,
    });
  if (!filters.success) {
    return NextResponse.json(
      { error: "Invalid query", details: filters.error.flatten() },
      { status: 400 },
    );
  }

  // An item belongs to either a ticket or a table, so the event comes from whichever is set.
  const itemEventId = sql`coalesce(${eventTicket.eventId}, ${eventTable.eventId})`;

  const rows = await db
    .select({
      reservationId: reservation.reservationId,
      reservationStatus: effectiveReservationStatus,
      reservedAt: reservation.reservedAt,

      reservationItemId: reservationItem.reservationItemId,
      itemType: reservationItem.itemType, // "ticket" | "table"
      itemName: sql<
        string | null
      >`coalesce(${eventTicket.name}, ${eventTable.label})`,
      unitPrice: reservationItem.unitPrice,

      eventId: event.eventId,
      eventName: event.eventName,

      attendeeName: profiles.name,
      attendeeEmail: profiles.email,

      paymentStatus: paymentProof.status,
      referenceNum: paymentProof.referenceNum,
      screenshotUrl: paymentProof.screenshotUrl,
      paidAt: paymentProof.paidAt,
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
    .leftJoin(
      paymentProof,
      eq(paymentProof.reservationItemId, reservationItem.reservationItemId),
    )
    .where(
      and(
        // Attendees see their own reservations; hosts see reservations for their events.
        or(eq(reservation.attendeeId, user.id), eq(event.hostId, user.id)),
        filters.data.eventId
          ? eq(event.eventId, filters.data.eventId)
          : undefined,
        filters.data.reservationId
          ? eq(reservation.reservationId, filters.data.reservationId)
          : undefined,
        not(unpaidTicketHold),
      ),
    );

  return NextResponse.json({
    data: rows.map((r) => ({
      ...r,
      unitPrice: Number(r.unitPrice), // numeric comes back as a string
    })),
  });
}

// POST /api/payments  -> attendee submits payment proof for one reservation item
export async function POST(req: Request) {
  const user = await getProfile(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = createPaymentSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const d = parsed.data;

  // Make sure the item belongs to the caller's own reservation.
  const [owned] = await db
    .select({
      reservationId: reservation.reservationId,
      itemType: reservationItem.itemType,
      unitPrice: reservationItem.unitPrice,
      tableId: reservationItem.tableId,
      ticketId: reservationItem.ticketId,
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservation.reservationId, reservationItem.reservationId),
    )
    .where(
      and(
        eq(reservationItem.reservationItemId, d.reservationItemId),
        eq(reservation.attendeeId, user.id),
      ),
    )
    .limit(1);

  if (!owned) {
    return NextResponse.json(
      { error: "Reservation item not found" },
      { status: 404 },
    );
  }

  async function insertProof(writer: Pick<typeof db, "insert">) {
    const [created] = await writer
      .insert(paymentProof)
      .values({
        reservationItemId: d.reservationItemId,
        referenceNum: d.referenceNum,
        screenshotUrl: d.screenshotUrl,
        status: "pending",
      })
      .returning();

    return NextResponse.json({ data: created }, { status: 201 });
  }

  try {
    return await db.transaction(async (tx) => {
      // A proof extends the hold, so serialize it with bookings for the event.
      if (owned.tableId) {
        await tx
          .select({ id: eventTable.tableId })
          .from(eventTable)
          .innerJoin(event, eq(event.eventId, eventTable.eventId))
          .where(eq(eventTable.tableId, owned.tableId))
          .for("update", { of: [eventTable, event] });
      } else if (owned.ticketId) {
        await tx
          .select({ id: event.eventId })
          .from(eventTicket)
          .innerJoin(event, eq(event.eventId, eventTicket.eventId))
          .where(eq(eventTicket.ticketId, owned.ticketId))
          .for("update", { of: event });
      }

      const [booking] = await tx
        .select({ status: reservation.status })
        .from(reservation)
        .where(and(
          eq(reservation.reservationId, owned.reservationId),
          eq(reservation.attendeeId, user.id),
        ))
        .for("update");

      if (booking?.status === "Cancelled") {
        return NextResponse.json(
          { error: "This reservation was cancelled." },
          { status: 409 },
        );
      }
      if (booking?.status !== "Pending" || Number(owned.unitPrice) <= 0) {
        return NextResponse.json(
          { error: "This reservation does not need a payment submission." },
          { status: 409 },
        );
      }

      const [hold] = await tx
        .select({
          paymentSubmitted: reservationPaymentSubmitted,
          expired: owned.itemType === "table" ? tableHoldExpired : ticketHoldExpired,
        })
        .from(reservationItem)
        .innerJoin(reservation, eq(reservation.reservationId, reservationItem.reservationId))
        .where(eq(reservationItem.reservationItemId, d.reservationItemId));

      if (!hold) return NextResponse.json({ error: "Reservation item not found." }, { status: 404 });

      if (hold.paymentSubmitted) {
        return NextResponse.json(
          { error: "Payment proof was already submitted for this reservation." },
          { status: 409 },
        );
      }
      if (hold.expired) {
        return NextResponse.json({ error: "This reservation hold has expired." }, { status: 409 });
      }

      return insertProof(tx);
    });
  } catch (err) {
    const cause = err instanceof Error ? err.cause ?? err : err;
    if (typeof cause === "object" && cause !== null && "code" in cause && cause.code === "23505") {
      return NextResponse.json(
        { error: "This reference number was already submitted" },
        { status: 409 },
      );
    }
    throw err;
  }
}
