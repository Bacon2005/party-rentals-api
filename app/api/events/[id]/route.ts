import { NextResponse } from "next/server";
import { and, eq, gt, ne, or, sql } from "drizzle-orm";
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
import { reservedEventSeats } from "@/lib/event-capacity";
import { idSchema, toEventDto, updateEventSchema } from "@/lib/event-dto";
import { toEventTicketDto } from "@/lib/eventTicket-dto";
import { toEventTableDto } from "@/lib/eventTable-dto";
import { tableHoldExpired } from "@/lib/table-holds";

// Next.js 15: params is a Promise. (On Next 14, use { params }: { params: { id: string } } and drop the await.)
type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 });
const notFound = () =>
  NextResponse.json({ error: "Event not found" }, { status: 404 });

async function parseId(ctx: Ctx) {
  const { id } = await ctx.params;
  const parsed = idSchema.safeParse(id);
  return parsed.success ? parsed.data : null;
}

// GET /api/events/:id -> published event, or one the caller hosts
export async function GET(req: Request, ctx: Ctx) {
  const user = await getProfile(req);
  if (!user) return unauthorized();

  const id = await parseId(ctx);
  if (!id) return notFound();

  const [row] = await db
    .select({
      event,
      hostName: profiles.hostName,
      avatarUrl: profiles.avatarUrl,
      reserved: reservedEventSeats(db, event.eventId),
    })
    .from(event)
    .innerJoin(profiles, eq(profiles.id, event.hostId))
    .where(
      and(
        eq(event.eventId, id),
        or(eq(event.status, "published"), eq(event.hostId, user.id)),
      ),
    );

  if (!row) return notFound();

  const [tickets, tables] = await Promise.all([
    db
      .select()
      .from(eventTicket)
      .where(eq(eventTicket.eventId, id))
      .orderBy(eventTicket.ticketPrice),
    db
      .select({
        table: eventTable,
        held: sql<boolean>`exists (
          select 1 from ${reservationItem}
          join ${reservation} on ${reservation}.reservation_id = ${reservationItem}.reservation_id
          where ${reservationItem}.table_id = ${eventTable}.table_id
            and ${reservation}.status in ('Pending', 'Confirmed')
            and not ${tableHoldExpired}
        )`,
      })
      .from(eventTable)
      .where(eq(eventTable.eventId, id))
      .orderBy(eventTable.label),
  ]);

  return NextResponse.json({
    ...toEventDto(row.event),
    ticketAvailability:
      row.event.capacity === null || row.reserved === null
        ? null
        : { capacity: row.event.capacity, reserved: row.reserved },
    hostProfile: {
      id: row.event.hostId,
      name: row.hostName?.trim() ?? "",
      avatarUrl: row.avatarUrl,
    },
    tickets: tickets.map(toEventTicketDto),
    tables: tables.map(({ table, held }) =>
      toEventTableDto({ ...table, status: held ? "Reserved" : table.status }),
    ),
  });
}

// PATCH /api/events/:id -> host only, while the event is upcoming
export async function PATCH(req: Request, ctx: Ctx) {
  const gate = await requireApiTier(req, "verified_host");
  if (gate.response) return gate.response;
  const user = gate.user;

  const id = await parseId(ctx);
  if (!id) return notFound();

  const parsed = updateEventSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const d = parsed.data;
  if (Object.values(d).every((v) => v === undefined)) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }
  const location = d.location?.trim();
  if (location === "") {
    return NextResponse.json({ error: "Enter the event location." }, { status: 400 });
  }
  // Drizzle skips keys that are undefined, so only sent fields are updated.
  const [row] = await db
    .update(event)
    .set({
      eventName: d.name,
      description: d.description,
      location,
      venueLatitude: d.venuePin === null ? null : d.venuePin?.latitude,
      venueLongitude: d.venuePin === null ? null : d.venuePin?.longitude,
      capacity: d.capacity,
      startTime: d.startTime ? new Date(d.startTime) : undefined,
      endTime: d.endTime ? new Date(d.endTime) : undefined,
      status: d.status,
      map: d.mapUrl,
      paymentQrUrl: d.paymentQrUrl,
      eventImage: d.eventImageUrl,
    })
    .where(
      and(
        eq(event.eventId, id),
        eq(event.hostId, user.id),
        ne(event.status, "cancelled"),
        gt(event.startTime, sql<Date>`clock_timestamp()`),
      ),
    )
    .returning();

  if (row) return NextResponse.json(toEventDto(row));

  const [ownedEvent] = await db
    .select({ id: event.eventId })
    .from(event)
    .where(and(eq(event.eventId, id), eq(event.hostId, user.id)));
  if (!ownedEvent) return notFound();
  return NextResponse.json(
    { error: "Only upcoming events can be edited." },
    { status: 409 },
  );
}

// DELETE /api/events/:id -> host only
export async function DELETE(req: Request, ctx: Ctx) {
  const user = await getProfile(req);
  if (!user) return unauthorized();

  const id = await parseId(ctx);
  if (!id) return notFound();

  const deleted = await db
    .delete(event)
    .where(and(eq(event.eventId, id), eq(event.hostId, user.id)))
    .returning({ id: event.eventId });

  return deleted.length ? new NextResponse(null, { status: 204 }) : notFound();
}
