"use client";

import { Check, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  type EventGuest,
  type GuestArrivalUpdate,
  tableArrivalLabels,
} from "@/lib/event-guests-dto";

const arrivalFilters = ["All", "Not Arrived", "Arrived"] as const;
const scanTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "Asia/Manila",
});

function hasArrived(guest: EventGuest) {
  return guest.ticketName !== null
    ? guest.arrived
    : guest.tableArrivalStatus === "complete";
}

function arrivalUpdate(guest: EventGuest, checkInVersion?: string): GuestArrivalUpdate {
  const undo = checkInVersion !== undefined;
  const previousStatus = guest.tableArrivalStatus ?? "not_arrived";
  return {
    itemId: guest.id,
    checkInVersion,
    ...(guest.ticketName !== null
      ? { arrived: !undo, expectedArrived: undo }
      : {
          tableArrivalStatus: undo ? previousStatus : "complete",
          expectedTableArrivalStatus: undo ? "complete" : previousStatus,
        }),
  };
}

function GuestArrivalButton({
  guest,
  url,
  checkInVersion,
  onSaved,
  onConflict,
}: {
  guest: EventGuest;
  url: string;
  checkInVersion?: string;
  onSaved: (version: string) => void;
  onConflict: () => void;
}) {
  const undo = checkInVersion !== undefined;
  const label = undo ? "Undo check-in" : "Check in";
  const [saving, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function saveArrival() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch(url, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(arrivalUpdate(guest, checkInVersion)),
        });
        if (response.status === 409) {
          setError("Arrival has changed. Check the latest status.");
          startTransition(onConflict);
          return;
        }
        if (!response.ok) throw new Error("Arrival update failed");
        const saved: { checkInVersion: string } = await response.json();
        startTransition(() => onSaved(saved.checkInVersion));
      } catch {
        setError(undo ? "Could not undo check-in. Try again." : "Could not save check-in. Try again.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        aria-label={`${label} for ${guest.buyer}, ${guest.ticketName ?? guest.tableLabel}`}
        aria-busy={saving}
        disabled={saving}
        onClick={saveArrival}
        className="cursor-pointer whitespace-nowrap rounded-lg border border-violet-200 bg-cards px-3 py-1.5 text-sm font-medium text-primary hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-active disabled:cursor-wait disabled:opacity-60 dark:border-violet-800 dark:hover:bg-violet-950"
      >
        {saving ? (undo ? "Undoing…" : "Checking in…") : label}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export default function EventGuestList({
  guests,
  url,
}: {
  guests: EventGuest[];
  url: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [arrivalFilter, setArrivalFilter] =
    useState<(typeof arrivalFilters)[number]>("All");
  const [recentCheckIn, setRecentCheckIn] = useState<{ guest: EventGuest; version: string } | null>(null);

  useEffect(() => {
    function refreshWhileVisible() {
      if (document.visibilityState === "visible") router.refresh();
    }

    const interval = window.setInterval(refreshWhileVisible, 5_000);
    document.addEventListener("visibilitychange", refreshWhileVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhileVisible);
    };
  }, [router]);

  const query = search.trim().toLowerCase();
  const visibleGuests = guests.filter((guest) => {
    if (arrivalFilter !== "All" && hasArrived(guest) !== (arrivalFilter === "Arrived")) {
      return false;
    }

    if (!query) return true;
    const searchable = [
      guest.buyer,
      guest.email,
      guest.ticketName,
      guest.tableLabel,
      ...(guest.tableGuests ?? []),
    ];
    return searchable.some((value) => value?.toLowerCase().includes(query));
  });

  return (
    <section
      aria-labelledby="guest-list-heading"
      className="min-w-0 rounded-xl border border-border-color bg-cards p-3 sm:p-5"
    >
      <h3 id="guest-list-heading" className="text-lg font-semibold text-slate-900">
        Guest list
      </h3>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search guests"
            placeholder="Search guests…"
            className="h-10 w-full rounded-lg border border-border-color bg-white py-2 pr-3 pl-9 text-sm text-dashboard focus:border-active focus:outline-none"
          />
        </div>
        <div role="group" aria-label="Filter by arrival" className="flex flex-wrap gap-2">
          {arrivalFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={arrivalFilter === filter}
              onClick={() => setArrivalFilter(filter)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-active ${
                arrivalFilter === filter
                  ? "bg-active text-white"
                  : "text-dashboard-text hover:bg-slate-100 hover:text-dashboard"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      {recentCheckIn && (
        <div className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 shadow-sm dark:border-emerald-800 dark:bg-emerald-950">
          <p role="status" className="flex-1 text-sm text-emerald-800 dark:text-emerald-300">
            Checked in {recentCheckIn.guest.buyer} · {recentCheckIn.guest.ticketName ?? recentCheckIn.guest.tableLabel}
          </p>
          <GuestArrivalButton
            key={`${recentCheckIn.guest.id}:${recentCheckIn.version}`}
            guest={recentCheckIn.guest}
            url={url}
            checkInVersion={recentCheckIn.version}
            onSaved={() => {
              setRecentCheckIn((current) => current === recentCheckIn ? null : current);
              router.refresh();
            }}
            onConflict={() => router.refresh()}
          />
        </div>
      )}
      {visibleGuests.length === 0 ? (
        <p role="status" className="mt-4 text-sm text-slate-600">
          {guests.length ? "No guests match your filters." : "No confirmed bookings yet."}
        </p>
      ) : (
        <div className="records mt-4">
          <table className="w-full border-collapse text-left text-sm text-slate-900">
            <thead className="bg-slate-100 text-xs text-slate-600">
              <tr>
                <th scope="col" className="rounded-l-lg px-3 py-2.5">
                  Booked by
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Purchase
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Table guest names
                </th>
                <th scope="col" className="rounded-r-lg px-3 py-2.5">
                  Arrival
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-color">
              {visibleGuests.map((guest) => {
                const isTicket = guest.ticketName !== null;
                const arrived = hasArrived(guest);
                return (
                  <tr
                    key={guest.id}
                    className={`guest-row align-top ${arrived ? "bg-emerald-50 dark:bg-emerald-950/40" : ""}`}
                  >
                    <td className={`px-3 py-3 ${arrived ? "shadow-[inset_4px_0_0_var(--color-emerald-500)]" : ""}`}>
                      <div className="font-medium">{guest.buyer}</div>
                      <div className="break-all text-xs text-slate-600">
                        {guest.email}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-xs text-slate-600">
                        {isTicket ? "Ticket" : "Table"}
                      </div>
                      {guest.ticketName ?? guest.tableLabel}
                    </td>
                    <td data-label={isTicket ? undefined : "Table guests"} className="px-3 py-3">
                      {guest.tableGuests?.length ? (
                        <div className="whitespace-pre-wrap">
                          {guest.tableGuests.join("\n")}
                        </div>
                      ) : guest.tableLabel !== null ? (
                        "No names added"
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {arrived ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-300">
                            <Check className="size-4 shrink-0" aria-hidden="true" />
                            {isTicket ? "Arrived" : tableArrivalLabels.complete}
                          </span>
                          {guest.scannedAt && (
                            <time dateTime={guest.scannedAt} className="mt-0.5 block text-xs text-slate-600">
                              {scanTime.format(new Date(guest.scannedAt))}
                            </time>
                          )}
                        </div>
                      ) : (
                        <>
                          {guest.tableArrivalStatus === "partial" && (
                            <p className="mb-1 text-xs text-amber-700 dark:text-amber-300">
                              {tableArrivalLabels.partial}
                            </p>
                          )}
                          <GuestArrivalButton
                            guest={guest}
                            url={url}
                            onSaved={(version) => {
                              setRecentCheckIn({ guest, version });
                              router.refresh();
                            }}
                            onConflict={() => router.refresh()}
                          />
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
