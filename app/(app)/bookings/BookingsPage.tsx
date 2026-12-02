"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { decideReservation } from "./actions";
import type { Booking, BookingEvent, BookingFilterState } from "./types";
import BookingFilters from "./BookingsFilters";
import BookingsTable from "./BookingsTable";
import BookingDetails from "./BookingDetails";

const PAGE_SIZE = 10;
const pageButton =
  "rounded-md border border-slate-200 px-2 py-1.5 disabled:opacity-50 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800";

type BookingDecision = {
  booking: Booking;
  status: "Confirmed" | "Denied";
};

export default function BookingsPage({
  bookings,
  initialEvent,
}: {
  bookings: Booking[];
  initialEvent?: BookingEvent;
}) {
  const [filters, setFilters] = useState<BookingFilterState>({
    search: "",
    event: initialEvent?.id ?? "",
    type: "",
    status: "",
  });
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    bookings.find((booking) => !initialEvent || booking.eventId === initialEvent.id)?.id,
  );

  const events = useMemo(() => {
    const byId = new Map<string, BookingEvent>();
    for (const booking of bookings) {
      byId.set(booking.eventId, { id: booking.eventId, name: booking.event });
    }
    if (initialEvent) byId.set(initialEvent.id, initialEvent);
    return [...byId.values()];
  }, [bookings, initialEvent]);
  const types = useMemo(
    // Build a list of unique booking types. React reuses this list
    // until the bookings array changes.
    () => [...new Set(bookings.map((b) => b.type))],
    [bookings],
  );

  const filtered = useMemo(() => {
    // Filter bookings using the current search text and selected filters.
    // React recalculates this list when bookings or filters change.
    const q = filters.search.toLowerCase();
    return bookings.filter(
      (b) =>
        (!q ||
          `${b.name} ${b.email} ${b.event} ${b.id}`
            .toLowerCase()
            .includes(q)) &&
        (!filters.event || b.eventId === filters.event) &&
        (!filters.type || b.type === filters.type) &&
        (!filters.status || b.status === filters.status),
    );
  }, [bookings, filters]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageBookings = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const selected = pageBookings.find((b) => b.id === selectedId);

  const [isPending, startTransition] = useTransition();
  const [decision, setDecision] = useState<BookingDecision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const denying = decision?.status === "Denied";
  const actionLabel = denying ? "Deny booking" : "Send confirmation";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (decision && dialog && !dialog.open) dialog.showModal();
  }, [decision]);

  function requestDecision(booking: Booking, status: BookingDecision["status"]) {
    setError(null);
    setDecision({ booking, status });
  }

  function submitDecision() {
    if (!decision || isPending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await decideReservation(
          decision.booking.reservationId,
          decision.status,
        );
        if (result.ok) dialogRef.current?.close();
        else setError(result.error ?? "Something went wrong.");
      } catch {
        setError("Could not finish the request. Refresh to check the booking status.");
      }
    });
  }

  return (
    <div className="space-y-4">
      <BookingFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        events={events}
        types={types}
      />

      <div
        className={`grid items-start gap-4 ${selected ? "lg:grid-cols-[minmax(0,1fr)_300px]" : ""}`}
      >
        <section className="rounded-xl bg-cards border border-border-color p-5">
          <BookingsTable
            bookings={pageBookings}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span aria-live="polite">
              {filtered.length > 0
                ? `Showing ${pageStart + 1}–${pageStart + pageBookings.length} of ${filtered.length} bookings`
                : "Showing 0 bookings"}
            </span>
            {pageCount > 1 && (
              <nav
                aria-label="Bookings pagination"
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  className={pageButton}
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {currentPage} of {pageCount}
                </span>
                <button
                  type="button"
                  className={pageButton}
                  disabled={currentPage === pageCount}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </section>

        {selected && (
          <BookingDetails
            booking={selected}
            busy={isPending}
            onClose={() => setSelectedId(undefined)}
            onSendConfirmation={(b) => requestDecision(b, "Confirmed")}
            onCancel={(b) => requestDecision(b, "Denied")}
          />
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="booking-decision-title"
        aria-describedby="booking-decision-description"
        onClose={() => setDecision(null)}
        onCancel={(event) => {
          if (isPending) event.preventDefault();
        }}
        onClick={(event) => {
          if (!isPending && event.target === event.currentTarget) {
            event.currentTarget.close();
          }
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border-color bg-cards p-0 shadow-xl backdrop:bg-black/50"
      >
        <div className="p-5 sm:p-6">
          <h2 id="booking-decision-title" className="text-lg font-semibold text-dashboard">
            {actionLabel}?
          </h2>
          <p id="booking-decision-description" className="mt-2 text-sm text-dashboard-text">
            {denying ? "Deny" : "Confirm"} the booking for{" "}
            <strong className="text-dashboard">{decision?.booking.name}</strong> at{" "}
            <strong className="text-dashboard">{decision?.booking.event}</strong>.
            This can&apos;t be undone.
          </p>

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              disabled={isPending}
              onClick={() => dialogRef.current?.close()}
              className="rounded-md border border-border-color px-4 py-2 text-sm font-medium text-dashboard hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={submitDecision}
              className={`rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${
                denying ? "bg-red-600 hover:bg-red-700" : "bg-violet-600 hover:bg-violet-700"
              }`}
            >
              {isPending ? (denying ? "Denying…" : "Sending…") : actionLabel}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
