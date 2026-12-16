// app/(app)/analytics/AnalyticsFilters.tsx
"use client";
import { useEffect, useRef, useTransition } from "react";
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
  const eventMenu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      const menu = eventMenu.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, []);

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
      className={`analytics-controls grid grid-cols-2 gap-2 lg:gap-4 lg:rounded-xl lg:bg-cards lg:border lg:border-border-color lg:p-5 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="min-w-0">
        <span className={label}>Events</span>
        <details ref={eventMenu} className="relative mt-1" onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.currentTarget.open = false;
            e.currentTarget.querySelector("summary")?.focus();
          }
        }} onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
        }}>
          <summary className={`${control} flex cursor-pointer list-none items-center justify-between`}>
            <span className="truncate">
              {filters.eventIds.length === 0
                ? "All events"
                : `${filters.eventIds.length} selected`}
            </span>
            <span aria-hidden="true">▾</span>
          </summary>
          <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 max-lg:w-[calc(200%+0.5rem)]">
            <button
              type="button"
              className={`w-full rounded px-2 py-2 text-left text-sm hover:bg-slate-100 ${filters.eventIds.length === 0 ? "font-semibold" : ""}`}
              onClick={selectAllEvents}
            >
              All events
            </button>
            <div className="my-1 border-t border-slate-200" />
            {options.events.map((event) => (
              <label key={event.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-sm hover:bg-slate-100 max-lg:min-h-11">
                <input
                  type="checkbox"
                  className="shrink-0 accent-form-button max-lg:size-5"
                  checked={filters.eventIds.includes(event.id)}
                  onChange={(e) => setEvent(event.id, e.target.checked)}
                />
                <span className="lg:truncate">{event.name}</span>
              </label>
            ))}
          </div>
        </details>
      </div>

      <div className="min-w-0">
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
