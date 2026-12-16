import { useState } from "react";
import { Calendar, Search, SlidersHorizontal } from "lucide-react";
import type { BookingEvent, BookingFilterState } from "./types";

interface Props {
  filters: BookingFilterState;
  onChange: (next: BookingFilterState) => void;
  events: BookingEvent[];
  types: string[];
  onAdd?: () => void;
}

const field =
  "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-violet-500";

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${field} min-w-0 w-full`}
      >
        {children}
      </select>
    </label>
  );
}

export default function BookingFilters({
  filters,
  onChange,
  events,
  types,
  onAdd,
}: Props) {
  const set = (patch: Partial<BookingFilterState>) =>
    onChange({ ...filters, ...patch });
  const [expanded, setExpanded] = useState(!!filters.event);
  const applied = Number(!!filters.event) + Number(!!filters.type);

  return (
    <section className="lg:rounded-xl lg:p-5 lg:bg-cards lg:border lg:border-border-color">
      <div className="hidden flex-wrap items-start justify-between gap-3 lg:flex">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Search Bookings</h1>
        </div>
        {/* <button
          onClick={onAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
        >
          <Plus size={16} /> Add Booking
        </button> */}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 lg:mt-4 lg:grid-cols-2 lg:gap-3 xl:grid-cols-[1.5fr_1fr_1fr_auto]">
        <div className="relative min-w-0 lg:col-span-2 xl:col-span-1">
          <Search
            size={18}
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            aria-label="Search bookings"
            type="search"
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder="Search guests or events"
            className={`${field} host-search w-full pl-9`}
          />
        </div>
        <button type="button" aria-label={`Booking filters, ${applied} applied`} aria-expanded={expanded}
          aria-controls="booking-selects" onClick={() => setExpanded(!expanded)}
          className="flex min-w-11 items-center justify-center gap-1.5 rounded-xl border border-border-color bg-cards px-3 text-dashboard aria-expanded:border-primary aria-expanded:text-primary lg:hidden">
          <SlidersHorizontal size={18} aria-hidden="true" />
          {applied > 0 && <span className="text-sm font-bold text-primary">{applied}</span>}
        </button>
        <div id="booking-selects" className={`col-span-2 grid-cols-2 gap-2 lg:contents ${expanded ? "grid" : "hidden"}`}>
          <Select
            label="Event"
            value={filters.event}
            onChange={(event) => set({ event })}
          >
            <option value="">All Events</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </Select>
          <Select
            label="Booking Type"
            value={filters.type}
            onChange={(type) => set({ type })}
          >
            <option value="">All Types</option>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </div>
        <label className="col-span-2 hidden flex-col gap-1 text-xs text-slate-500 dark:text-slate-400 lg:flex xl:col-span-1">
          Date Range
          <button
            type="button"
            className={`${field} flex min-w-52.5 items-center gap-2 text-left`}
          >
            <Calendar size={16} /> Oct 1, 2025 - Oct 31, 2025
          </button>
        </label>
      </div>
    </section>
  );
}
