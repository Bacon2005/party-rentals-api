import { type NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db"; // adjust to your drizzle client path
import { event, eventTicket } from "@/db/schema"; // adjust path
import { requireApiTier } from "@/lib/auth";
import {
  createEventTicketSchema,
  extendTicketDeadlineSchema,
  toEventTicketDto,
} from "@/lib/eventTicket-dto"; // adjust path

const uuidSchema = z.string().uuid();
const closedEvent = () =>
  NextResponse.json(
    { error: "Tickets can only be changed for upcoming events." },
    { status: 409 },
  );

function isUpcoming(parentEvent: { startTime: Date; status: string }) {
  return parentEvent.status !== "cancelled" && parentEvent.startTime.getTime() > Date.now();
}

// GET /api/ticket               -> all tickets
// GET /api/ticket?id=<uuid>     -> one ticket
// GET /api/ticket?eventId=<uuid> -> all tickets for an event
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const eventId = searchParams.get("eventId");

    if (id) {
      if (!uuidSchema.safeParse(id).success) {
        return NextResponse.json(
          { error: "id must be a valid UUID" },
          { status: 400 },
        );
      }
      const [ticket] = await db
        .select()
        .from(eventTicket)
        .where(eq(eventTicket.ticketId, id));

      if (!ticket) {
        return NextResponse.json(
          { error: "Ticket not found" },
          { status: 404 },
        );
      }
      return NextResponse.json(toEventTicketDto(ticket));
    }

    if (eventId && !uuidSchema.safeParse(eventId).success) {
      return NextResponse.json(
        { error: "eventId must be a valid UUID" },
        { status: 400 },
      );
    }

    const query = db.select().from(eventTicket);
    const rows = eventId
      ? await query.where(eq(eventTicket.eventId, eventId))
      : await query;

    return NextResponse.json(rows.map(toEventTicketDto));
  } catch (error) {
    console.error("GET /api/ticket failed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// POST /api/ticket
// body: { eventId, name, ticketPrice, salesStart?, salesEnd? }
export async function POST(req: NextRequest) {
  try {
    const gate = await requireApiTier(req, "verified_host");
    if (gate.response) return gate.response;
    const body = await req.json().catch(() => null);
    const parsed = createEventTicketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { eventId, name, ticketPrice, salesStart, salesEnd } = parsed.data;

    return await db.transaction(async (tx) => {
      const [parentEvent] = await tx
        .select({ startTime: event.startTime, status: event.status })
        .from(event)
        .where(and(eq(event.eventId, eventId), eq(event.hostId, gate.user.id)))
        .for("update");
      if (!parentEvent) {
        return NextResponse.json({ error: "Event not found" }, { status: 404 });
      }
      if (!isUpcoming(parentEvent)) return closedEvent();

      const [created] = await tx
        .insert(eventTicket)
        .values({
          eventId,
          name,
          ticketPrice: ticketPrice.toFixed(2),
          salesStart: salesStart ?? null,
          salesEnd: salesEnd ?? null,
        })
        .returning();

      return NextResponse.json(toEventTicketDto(created), { status: 201 });
    });
  } catch (error) {
    console.error("POST /api/ticket failed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// PATCH /api/ticket?id=<uuid> -> extend an existing deadline
export async function PATCH(req: NextRequest) {
  try {
    const gate = await requireApiTier(req, "verified_host");
    if (gate.response) return gate.response;

    const id = uuidSchema.safeParse(new URL(req.url).searchParams.get("id"));
    const update = extendTicketDeadlineSchema.safeParse(
      await req.json().catch(() => null),
    );
    if (!id.success || !update.success) {
      return NextResponse.json(
        { error: "Choose a valid ticket and sales deadline." },
        { status: 400 },
      );
    }
    const { salesEnd } = update.data;

    return await db.transaction(async (tx) => {
      const [row] = await tx
        .select({
          startTime: event.startTime,
          status: event.status,
          salesEnd: eventTicket.salesEnd,
        })
        .from(eventTicket)
        .innerJoin(event, eq(eventTicket.eventId, event.eventId))
        .where(
          and(eq(eventTicket.ticketId, id.data), eq(event.hostId, gate.user.id)),
        )
        .for("update");
      if (!row) {
        return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
      }
      if (!isUpcoming(row)) return closedEvent();

      const today = new Date().toISOString().slice(0, 10);
      if (!row.salesEnd || salesEnd <= row.salesEnd || salesEnd < today) {
        return NextResponse.json(
          { error: "Choose a date on or after today and after the current sales deadline." },
          { status: 400 },
        );
      }

      const [updated] = await tx
        .update(eventTicket)
        .set({ salesEnd })
        .where(eq(eventTicket.ticketId, id.data))
        .returning();
      return NextResponse.json(toEventTicketDto(updated));
    });
  } catch (error) {
    console.error("PATCH /api/ticket failed:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE /api/ticket?id=<uuid>
export async function DELETE(req: NextRequest) {
  try {
    const id = new URL(req.url).searchParams.get("id");

    if (!id || !uuidSchema.safeParse(id).success) {
      return NextResponse.json(
        { error: "A valid id is required" },
        { status: 400 },
      );
    }

    const deleted = await db
      .delete(eventTicket)
      .where(eq(eventTicket.ticketId, id))
      .returning({ ticketId: eventTicket.ticketId });

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Ticket deleted" });
  } catch (error) {
    console.error("DELETE /api/ticket failed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
