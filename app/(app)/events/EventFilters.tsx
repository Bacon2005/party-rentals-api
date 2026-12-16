// EventFilters.tsx
"use client";
import { Search } from "lucide-react";
import type { Event, EventFilterState, EventStatus } from "./types";

const STATUSES: EventStatus[] = ["Upcoming", "Ongoing", "Completed"];

interface Props {
  filters: EventFilterState;
  matching: Event[];
  onChange: (filters: EventFilterState) => void;
}

export default function EventFilters({ filters, onChange, matching }: Props) {
  return (
    <div className="flex flex-col gap-3 lg:rounded-xl lg:bg-cards lg:border lg:border-border-color lg:flex-row lg:p-4">
      <div className="relative min-w-0 flex-1">
        <Search size={18} aria-hidden="true" className="absolute top-1/2 left-3.5 -translate-y-1/2 text-dashboard-text lg:hidden" />
        <input
          type="search"
          aria-label="Search events"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Search events or venues"
          className="host-search h-9 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700"
        />
      </div>
      <div role="group" aria-label="Event status" className="status-options lg:hidden">
        {(["", ...STATUSES] as const).map((status) => (
          <button type="button" key={status} aria-pressed={filters.status === status}
            onClick={() => onChange({ ...filters, status })}>
            {status || "All"}
            <span>{status ? matching.filter((e) => e.status === status).length : matching.length}</span>
          </button>
        ))}
      </div>
      <select
        aria-label="Event status"
        value={filters.status}
        onChange={(e) =>
          onChange({ ...filters, status: e.target.value as EventStatus | "" })
        }
        className="hidden h-9 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 lg:block"
      >
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
