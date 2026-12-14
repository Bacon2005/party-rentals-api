import { handleTicketScan } from "@/lib/ticket-check-in-route";

export function POST(request: Request) {
  return handleTicketScan(request);
}
