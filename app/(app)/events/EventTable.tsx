// EventsTable.tsx
import { ChevronRight, MapPin } from "lucide-react";
import type { Event } from "./types";
import { EventStatusBadge } from "./Badges";
import EventThumb from "./EventThumb";
import { EventSchedule } from "./EventSchedule";

interface Props {
  events: Event[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

const th =
  "bg-slate-100 px-2 py-2.5 text-left text-[11px] font-medium text-slate-500 first:rounded-l-lg last:rounded-r-lg";
const td = "border-border-color px-2 py-2.5 text-xs text-slate-900";

const HEADERS = [
  "Event",
  "Date & Time",
  "Location",
  "Bookings",
  "Guests",
  "Revenue",
  "Status",
];

export default function EventsTable({ events, selectedId, onSelect }: Props) {
  return (
    <div className="records">
      <table className="bg-white w-full min-w-200 border-collapse">
        <thead>
          <tr>
            {HEADERS.map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.length === 0 ? (
            <tr>
              <td
                colSpan={HEADERS.length}
                className="px-4 py-10 text-center text-sm text-slate-500"
              >
                No events found.
              </td>
            </tr>
          ) : (
            events.map((e) => (
              <tr
                key={e.id}
                onClick={() => onSelect(e.id)}
                className={`event-row cursor-pointer hover:bg-slate-100 ${
                  e.id === selectedId ? "lg:bg-background" : ""
                }`}
              >
                <td className={td}>
                  <div className="flex items-center gap-2.5">
                    <EventThumb
                      src={e.imageUrl}
                      alt={e.name}
                      className="event-poster h-12 w-12 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <button type="button" className="event-name cursor-pointer text-left text-sm font-semibold text-dashboard hover:text-primary"
                        onClick={(ev) => { ev.stopPropagation(); onSelect(e.id); }}>
                        {e.name}
                      </button>
                      <div className="max-w-40 text-[11px] text-slate-500 max-lg:hidden lg:line-clamp-2">
                        {e.description}
                      </div>
                    </div>
                  </div>
                </td>
                <td className={`${td} record-wide`}>
                  <EventSchedule start={e.startTime} end={e.endTime} />
                </td>
                <td className={`${td} record-wide`}>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    {e.location || "TBA"}
                  </div>
                </td>
                <td data-label="Bookings" className={td}>{e.bookings}</td>
                <td data-label="Guests" className={td}>{e.guests}</td>
                <td data-label="Revenue" className={td}>₱{e.revenue.toLocaleString()}</td>
                <td className={`${td} record-status`}>
                  <EventStatusBadge status={e.status} />
                  <ChevronRight className="ml-auto size-4 text-dashboard-text lg:hidden" aria-hidden="true" />
                </td>
                {/* <td className={td}>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onSelect(e.id)}
                      className="rounded-md bg-violet-100 dark:bg-violet-950 px-3 py-1.5 text-xs font-medium text-violet-600 dark:text-violet-300 hover:bg-violet-200 dark:hover:bg-violet-900"
                    >
                      View
                    </button>
                    <button
                      onClick={(ev) => ev.stopPropagation()}
                      aria-label="More actions"
                      className="rounded-md border border-slate-200 p-1.5 dark:border-slate-700"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </td> */}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
