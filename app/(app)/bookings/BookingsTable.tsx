import type { Booking } from "./types";
import { formatBookingGuests } from "./toBookings";
import { StatusBadge, TypeBadge } from "./Badges";
import Image from "next/image";
import noProfile from "@/components/assets/images/no-profile.jpg";
import { ChevronRight, Users } from "lucide-react";

interface Props {
  bookings: Booking[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

const th =
  "bg-slate-100 px-2 py-2.5 text-left text-[11px] font-medium text-slate-500 first:rounded-l-lg last:rounded-r-lg";
const td = "border-border-color px-2 py-2.5 text-xs text-slate-900";

const HEADERS = [
  "Guest Name",
  "Event",
  "Type",
  "Guests",
  "Amount",
  "Booking Date",
  "Status",
];

export default function BookingsTable({
  bookings,
  selectedId,
  onSelect,
}: Props) {
  return (
    <div className="records">
      <table className="bg-white w-full min-w-160 border-collapse">
        <thead>
          <tr>
            {HEADERS.map((h) => (
              <th
                key={h}
                className={th}
                aria-sort={h === "Booking Date" ? "descending" : undefined}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bookings.length === 0 ? (
            <tr>
              <td
                colSpan={HEADERS.length}
                className="px-4 py-10 text-center text-sm text-slate-500"
              >
                No reservations found.
              </td>
            </tr>
          ) : (
            bookings.map((b) => (
              <tr
                key={b.id}
                onClick={() => onSelect(b.id)}
                className={`booking-row cursor-pointer ${
                  b.id === selectedId
                    ? "lg:bg-violet-50 hover:bg-violet-100 lg:dark:bg-violet-950/40 dark:hover:bg-violet-950/55"
                    : "hover:bg-slate-200"
                }`}
              >
                <td
                  className={`${td} ${b.id === selectedId ? "shadow-[inset_4px_0_0_var(--color-active)]" : ""}`}
                >
                  <button
                    type="button"
                    aria-pressed={b.id === selectedId}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(b.id);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-active"
                  >
                    <span className="h-10 w-10 shrink-0 rounded-full lg:bg-slate-300">
                      {b.profileUrl ? (
                        <Image
                          src={b.profileUrl}
                          width={96}
                          height={96}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <Image
                          src={noProfile}
                          width={96}
                          height={96}
                          alt=""
                          className="hidden h-10 w-10 rounded-full object-cover lg:block"
                        />
                      )}
                      {!b.profileUrl && (
                        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary lg:hidden">
                          {b.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "?"}
                        </span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium">{b.name}</span>
                      <span className="block text-[10px] text-slate-500 max-lg:truncate">
                        {b.email}
                      </span>
                    </span>
                  </button>
                </td>
                <td className={`${td} record-wide`}>
                  <div className="font-medium">{b.event}</div>
                </td>
                <td className={`${td} booking-type`}>
                  <TypeBadge kind={b.kind} label={b.type} />
                </td>
                <td data-label="Guests" className={`${td} booking-guests`}>
                  <Users aria-hidden="true" className="size-3.5 shrink-0 lg:hidden" />
                  <span className="sr-only">Guests </span>{formatBookingGuests(b)}
                </td>
                <td className={`${td} booking-amount`}>₱{b.amount.toLocaleString()}</td>
                <td className={`${td} booking-date`}>
                  <div>{b.bookingDate}</div>
                  <div className="text-[10px] text-slate-500">
                    {b.bookingTime}
                  </div>
                </td>
                <td className={`${td} record-status`}>
                  <StatusBadge status={b.status} />
                  <ChevronRight aria-hidden="true" className="size-4 text-dashboard-text lg:hidden" />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
