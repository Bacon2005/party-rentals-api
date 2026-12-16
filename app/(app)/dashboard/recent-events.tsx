import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { connection } from "next/server";
import { verifyUser } from "@/lib/auth";
import { getEventBookingTotals, getRecentActiveEvents } from "@/lib/dashboard";
import { EventSchedule } from "../events/EventSchedule";

type EventStatus = "Upcoming" | "Ongoing";

type RecentEvent = {
  id: string;
  name: string;
  start: string;
  end: string;
  location: string;
  bookings: number;
  guests: number;
  revenue: number;
  status: EventStatus;
  imageUrl?: string;
};

async function getRecentEvents(): Promise<RecentEvent[]> {
  const profile = await verifyUser();
  const now = new Date();
  const rows = await getRecentActiveEvents(profile.id, now);
  const eventTotals = await getEventBookingTotals(
    profile.id,
    rows.map((row) => row.id),
  );
  const totalsByEvent = new Map(eventTotals.map((row) => [row.eventId, row]));

  return rows.map((row) => {
    const totals = totalsByEvent.get(row.id);
    return {
      id: row.id,
      name: row.name,
      start: row.start.toISOString(),
      end: row.end.toISOString(),
      location: row.location ?? "TBA",
      bookings: totals?.bookings ?? 0,
      guests: totals?.guests ?? 0,
      revenue: totals?.revenue ?? 0,
      status: row.start > now ? "Upcoming" : "Ongoing",
      imageUrl: row.imageUrl ?? undefined,
    };
  });
}

const statusStyles: Record<EventStatus, string> = {
  Upcoming:
    "bg-[#EFE7FF] dark:bg-violet-950 text-[#5821c0] dark:text-violet-300",
  Ongoing: "bg-[#E3F8EC] dark:bg-green-950 text-[#16A34A] dark:text-green-300",
};

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

const th =
  "px-3 py-3 text-left text-xs font-medium text-[#6B7AA8] dark:text-dashboard-text";
const td = "px-3 py-3 text-sm text-foreground";

export async function RecentEvents() {
  await connection();
  const events = await getRecentEvents();
  return (
    <section className="record-list w-full min-w-0 rounded-xl border border-border-color bg-cards p-3 sm:p-5">
      <div className="mb-1 flex items-center justify-between lg:mb-4">
        <h2 className="text-xl font-bold text-foreground">Recent Events</h2>
        <Link
          href="/events"
          className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          View All <ArrowRight size={14} />
        </Link>
      </div>

      <div className="records">
        <table className="w-full min-w-205 border-collapse">
          <thead>
            <tr className="bg-[#F6F7FB] dark:bg-slate-800">
              <th className={`${th} rounded-l-lg`}>Event</th>
              <th className={th}>Date &amp; Time</th>
              <th className={th}>Location</th>
              <th className={`${th} text-center`}>Bookings</th>
              <th className={`${th} text-center`}>Guests</th>
              <th className={th}>Revenue</th>
              <th className={`${th} text-center`}>Status</th>
              <th className={`${th} rounded-r-lg text-center`}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {events.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className={`${td} py-8 text-center text-[#6B7AA8] dark:text-dashboard-text`}
                >
                  No upcoming or ongoing events.
                </td>
              </tr>
            )}
            {events.map((event) => (
              <tr
                key={event.id}
                className="event-row border-b border-border-color last:border-0"
              >
                <td className={td}>
                  <div className="flex items-center gap-3">
                    {event.imageUrl ? (
                      // biome-ignore lint/performance/noImgElement: Keep support for event image URLs outside configured Next Image paths.
                      <img
                        src={event.imageUrl}
                        alt=""
                        className="event-poster h-10 w-10 rounded-md object-cover"
                      />
                    ) : (
                      <div className="event-poster grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#C4C4C4] dark:bg-slate-700">
                        <CalendarDays className="lg:hidden" aria-hidden="true" />
                      </div>
                    )}
                    <span className="event-name font-semibold">{event.name}</span>
                  </div>
                </td>
                <td className={`${td} record-wide text-dashboard-text`}>
                  <EventSchedule start={event.start} end={event.end} />
                </td>
                <td className={`${td} record-wide text-dashboard-text`}>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0 lg:hidden" aria-hidden="true" />
                    {event.location}
                  </span>
                </td>
                <td data-label="Bookings" className={`${td} text-center`}>{event.bookings}</td>
                <td data-label="Guests" className={`${td} text-center`}>{event.guests}</td>
                <td data-label="Revenue" className={td}>{peso.format(event.revenue)}</td>
                <td className={`${td} text-center record-status`}>
                  <span
                    className={`inline-block min-w-21 rounded-md px-3 py-2 text-xs font-medium ${statusStyles[event.status]}`}
                  >
                    {event.status}
                  </span>
                </td>
                <td className={`${td} record-actions`}>
                  <div className="flex items-center justify-center gap-3">
                    <Link
                      href={`/events?event=${encodeURIComponent(event.id)}`}
                      className="min-w-15 rounded-lg bg-[#F1EAFE] dark:bg-violet-950 px-5 py-2 text-center text-xs font-medium text-primary hover:bg-[#E6DAFD] dark:hover:bg-violet-900"
                    >
                      View Event
                    </Link>
                    <Link
                      href={`/bookings?event=${encodeURIComponent(event.id)}`}
                      className="min-w-15 rounded-lg bg-[#F1EAFE] dark:bg-violet-950 px-5 py-2 text-center text-xs font-medium text-primary hover:bg-[#E6DAFD] dark:hover:bg-violet-900"
                    >
                      View Bookings
                    </Link>
                    {/* <button
                      type="button"
                      aria-label={`More actions for ${event.name}`}
                      className="rounded-md border border-border p-1 text-foreground hover:bg-[#F6F7FB] dark:hover:bg-slate-800"
                    >
                      <MoreHorizontal size={16} />
                    </button> */}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
