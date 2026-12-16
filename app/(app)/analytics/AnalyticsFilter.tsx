// app/(app)/analytics/AnalyticsFilters.tsx
"use client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AnalyticsFilters as Filters } from "./data";

interface Props {
  filters: Filters;
  options: { events: { id: string; name: string }[]; types: string[] };
}

const control =
  "mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700";
const label = "block text-xs text-slate-500";

export default function AnalyticsFilters({ filters, options }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function set(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("group");
    params.delete("from");
    params.delete("to");
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function setEvent(eventId: string, checked: boolean) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("event");
    params.delete("from");
    params.delete("to");
    params.delete("group");

    const selected = new Set(filters.eventIds);
    if (checked) selected.add(eventId);
    else selected.delete(eventId);
    selected.forEach((id) => params.append("event", id));
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function selectAllEvents() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("event");
    params.delete("from");
    params.delete("to");
    params.delete("group");
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  return (
    <div
      className={`grid grid-cols-1 gap-4 rounded-xl bg-cards border border-border-color p-4 sm:p-5 sm:grid-cols-2 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div>
        <span className={label}>Events</span>
        <details className="relative mt-1">
          <summary className={`${control} flex cursor-pointer list-none items-center justify-between`}>
            <span className="truncate">
              {filters.eventIds.length === 0
                ? "All events"
                : `${filters.eventIds.length} event${filters.eventIds.length === 1 ? "" : "s"} selected`}
            </span>
            <span aria-hidden="true">▾</span>
          </summary>
          <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700">
            <button
              type="button"
              className={`w-full rounded px-2 py-2 text-left text-sm hover:bg-slate-100 ${filters.eventIds.length === 0 ? "font-semibold" : ""}`}
              onClick={selectAllEvents}
            >
              All events
            </button>
            <div className="my-1 border-t border-slate-200" />
            {options.events.map((event) => (
              <label key={event.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-sm hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={filters.eventIds.includes(event.id)}
                  onChange={(e) => setEvent(event.id, e.target.checked)}
                />
                <span className="truncate">{event.name}</span>
              </label>
            ))}
          </div>
        </details>
      </div>

      <div>
        <label className={label} htmlFor="f-type">Reservation Type</label>
        <select
          id="f-type"
          className={control}
          value={filters.type ?? ""}
          onChange={(e) => set("type", e.target.value)}
        >
          <option value="">All Types</option>
          {options.types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

    </div>
  );
}
