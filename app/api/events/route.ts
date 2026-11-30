import { NextResponse } from "next/server";
import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { event } from "@/db/schema";
import { getProfile, requireApiTier } from "@/lib/auth";
import { createEventSchema, toEventDto } from "@/lib/event-dto";
import { reservedEventSeats } from "@/lib/event-capacity";

// GET /api/events lists upcoming published events. The mine scope includes all hosted events.
export async function GET(req: Request) {
  const user = await getProfile(req);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const scope = new URL(req.url).searchParams.get("scope");
  if (scope === "mine") {
    const rows = await db
      .select()
      .from(event)
      .where(eq(event.hostId, user.id))
      .orderBy(asc(event.startTime));
    return NextResponse.json(rows.map(toEventDto));
  }

  const rows = await db
    .select({
      event,
      reserved: reservedEventSeats(db, event.eventId),
    })
    .from(event)
    .where(and(eq(event.status, "published"), gt(event.startTime, new Date())))
    .orderBy(asc(event.startTime));

  return NextResponse.json(
    rows.map(({ event: row, reserved }) => ({
      ...toEventDto(row),
      // Keep the field used by existing mobile clients while counting all reserved seats.
      ticketAvailability:
        row.capacity === null || reserved === null
          ? null
          : { capacity: row.capacity, reserved },
    })),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

// POST /api/events  -> create an event hosted by the caller
export async function POST(req: Request) {
  const gate = await requireApiTier(req, "verified_host");
  if (gate.response) return gate.response;
  const user = gate.user;

  const parsed = createEventSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const [row] = await db
    .insert(event)
    .values({
      hostId: user.id, // always taken from the token, never from the body
      eventName: d.name,
      description: d.description,
      location: d.location,
      capacity: d.capacity,
      startTime: new Date(d.startTime),
      endTime: new Date(d.endTime),
      status: d.status,
      map: d.mapUrl ?? null,
      paymentQrUrl: d.paymentQrUrl ?? null,
      eventImage: d.eventImageUrl ?? null,
    })
    .returning();

  return NextResponse.json(toEventDto(row), { status: 201 });
}
