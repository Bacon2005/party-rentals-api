import { z } from "zod";

import { getProfile } from "@/lib/auth";
import { idSchema } from "@/lib/event-dto";
import { checkInTicket } from "@/lib/event-guests";

const privateHeaders = { "Cache-Control": "private, no-store" };
const ticketScan = z.strictObject({ itemId: idSchema });

export async function handleTicketScan(request: Request, eventId?: string) {
  const profile = await getProfile(request);
  if (!profile) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: privateHeaders });
  }

  const scan = ticketScan.safeParse(await request.json().catch(() => null));
  const target = idSchema.optional().safeParse(eventId);
  const invalidTicket = (status: number) =>
    Response.json({ status: "invalid_ticket" }, { status, headers: privateHeaders });

  if (!target.success || !scan.success) return invalidTicket(400);

  const result = await checkInTicket(profile.id, target.data, scan.data.itemId);
  if (!result) return invalidTicket(404);

  return Response.json(result, {
    status: result.status === "already_used" ? 409 : 200,
    headers: privateHeaders,
  });
}
