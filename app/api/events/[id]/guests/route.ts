import { z } from "zod";
import { getProfile } from "@/lib/auth";
import { idSchema } from "@/lib/event-dto";
import { getEventGuests, setTicketArrival } from "@/lib/event-guests";
import { eventGuestsCsv } from "@/lib/event-guests-csv";
import { eventGuestsXlsx } from "@/lib/event-guests-xlsx";

type Context = { params: Promise<{ id: string }> };

const privateHeaders = { "Cache-Control": "private, no-store" };
const arrivalUpdate = z.object({ itemId: idSchema, arrived: z.boolean() });

export async function GET(request: Request, { params }: Context) {
  const profile = await getProfile(request);
  if (!profile)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const eventId = idSchema.safeParse((await params).id);
  if (!eventId.success)
    return Response.json({ error: "Event not found" }, { status: 404 });

  const roster = await getEventGuests(profile.id, eventId.data);
  if (!roster)
    return Response.json({ error: "Event not found" }, { status: 404 });

  const format = new URL(request.url).searchParams.get("format");
  if (format === "csv" || format === "xlsx") {
    const slug = roster.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 80)
      .replace(/^-|-$/g, "");
    const filename = `${slug || "event"}-guests.${format}`;
    const content =
      format === "xlsx"
        ? await eventGuestsXlsx(roster.name, roster.guests)
        : eventGuestsCsv(roster.name, roster.guests);
    return new Response(content, {
      headers: {
        ...privateHeaders,
        "Content-Type":
          format === "xlsx"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return Response.json({ guests: roster.guests }, { headers: privateHeaders });
}

export async function PATCH(request: Request, { params }: Context) {
  const profile = await getProfile(request);
  if (!profile)
    return Response.json({ error: "Unauthorized" }, { status: 401 });

  const eventId = idSchema.safeParse((await params).id);
  const update = arrivalUpdate.safeParse(
    await request.json().catch(() => null),
  );
  if (!eventId.success || !update.success) {
    return Response.json({ error: "Invalid arrival update" }, { status: 400 });
  }

  const { itemId, arrived } = update.data;
  const saved = await setTicketArrival(
    profile.id,
    eventId.data,
    itemId,
    arrived,
  );
  if (!saved)
    return Response.json(
      { error: "Confirmed ticket not found" },
      { status: 404 },
    );

  return Response.json(saved, { headers: privateHeaders });
}
