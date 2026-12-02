import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { verifyUser } from "@/lib/auth";
import { idSchema } from "@/lib/event-dto";
import { getEventGuests } from "@/lib/event-guests";
import EventGuestList from "../../EventGuestList";
import { connection } from "next/server";

type Props = { params: Promise<{ id: string }> };

async function GuestListContent({ params }: Props) {
  await connection();
  const host = await verifyUser();
  const eventId = idSchema.safeParse((await params).id);
  if (!eventId.success) notFound();

  const roster = await getEventGuests(host.id, eventId.data);
  if (!roster) notFound();

  const guestListUrl = `/api/events/${eventId.data}/guests`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 wrap-break-word text-2xl font-bold text-foreground">
          {roster.name}
        </h2>
        <a
          href={`${guestListUrl}?format=xlsx`}
          download
          className="inline-flex items-center gap-2 rounded-lg border border-violet-200 dark:border-violet-800 bg-cards px-4 py-2 text-sm font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950"
        >
          <Download className="size-4" aria-hidden="true" />
          Download Excel
        </a>
      </div>
      <EventGuestList guests={roster.guests} url={guestListUrl} />
    </>
  );
}

export default function Page({ params }: Props) {
  return (
    <div className="space-y-4">
      <Link
        href="/events"
        className="inline-flex items-center gap-2 text-sm font-medium text-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Events
      </Link>
      <Suspense fallback={<p role="status">Loading guest list…</p>}>
        <GuestListContent params={params} />
      </Suspense>
    </div>
  );
}
