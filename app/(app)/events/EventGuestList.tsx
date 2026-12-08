"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  arrivalLabel,
  type EventGuest,
  tableArrivalLabels,
  tableArrivalStatuses,
  type TableArrivalStatus,
} from "@/lib/event-guests-dto";

function GuestArrival({ guest, url }: { guest: EventGuest; url: string }) {
  const isTicket = guest.ticketName !== null;
  const [arrival, setArrival] = useState(
    isTicket ? String(guest.arrived) : (guest.tableArrivalStatus ?? "not_arrived"),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function saveArrival(nextArrival: string) {
    setSaving(true);
    setError(false);
    try {
      const response = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isTicket
            ? { itemId: guest.id, arrived: nextArrival === "true" }
            : { itemId: guest.id, tableArrivalStatus: nextArrival },
        ),
      });
      if (!response.ok) throw new Error("Arrival update failed");
      const saved: { arrived: boolean } | { tableArrivalStatus: TableArrivalStatus } =
        await response.json();
      setArrival("arrived" in saved ? String(saved.arrived) : saved.tableArrivalStatus);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <select
        aria-label={`Arrival for ${guest.buyer}, ${guest.ticketName ?? guest.tableLabel}`}
        aria-busy={saving}
        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 disabled:opacity-60"
        value={arrival}
        disabled={saving}
        onChange={(e) => void saveArrival(e.currentTarget.value)}
      >
        {isTicket ? (
          <>
            <option value="false">{arrivalLabel(false)}</option>
            <option value="true">{arrivalLabel(true)}</option>
          </>
        ) : (
          tableArrivalStatuses.map((status) => (
            <option key={status} value={status}>{tableArrivalLabels[status]}</option>
          ))
        )}
      </select>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">
          Could not save arrival. Try again.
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

  useEffect(() => {
    function refreshWhileVisible() {
      if (document.visibilityState === "visible") router.refresh();
    }

    const interval = window.setInterval(refreshWhileVisible, 10_000);
    document.addEventListener("visibilitychange", refreshWhileVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhileVisible);
    };
  }, [router]);

  return (
    <section
      aria-labelledby="guest-list-heading"
      className="rounded-xl border border-border-color bg-cards p-5"
    >
      <h3 id="guest-list-heading" className="text-lg font-semibold text-slate-900">
        Guest list
      </h3>
      {guests.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">
          No confirmed bookings yet.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-900">
            <thead className="bg-slate-100 text-xs text-slate-600">
              <tr>
                <th scope="col" className="px-3 py-2.5">
                  Booked by
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Purchase
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Table guest names
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Arrival
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-border-color">
              {guests.map((guest) => (
                <tr key={guest.id} className="align-top">
                  <td className="px-3 py-3">
                    <div className="font-medium">{guest.buyer}</div>
                    <div className="break-all text-xs text-slate-600">
                      {guest.email}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="text-xs text-slate-600">
                      {guest.ticketName !== null ? "Ticket" : "Table"}
                    </div>
                    {guest.ticketName ?? guest.tableLabel}
                  </td>
                  <td className="px-3 py-3">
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
                    <GuestArrival
                      key={`${guest.arrived}:${guest.tableArrivalStatus}`}
                      guest={guest}
                      url={url}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
