import { cardClass } from "@/app/(app)/settings/ui";

const PULSE = "motion-safe:animate-pulse bg-neutral-400 dark:bg-slate-600";
const BAR = `${PULSE} rounded`;
const array = [0, 1];

export function RecentEventSkeleton() {
  return (
    <div className="mt-8 space-y-4" aria-hidden="true">
      <div className="flex flex-row justify-between">
        <div className={`h-8 w-30 ${BAR}`} />
        <div className={`h-8 w-30 ${BAR}`} />
      </div>

      <div className="flex flex-row gap-5">
        {[0, 1, 2].map((col) => (
          <div key={col} className="flex-1 space-y-2">
            {array.map((i) => (
              <div key={i} className={`h-8 w-full ${BAR}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TopBarSkeleton() {
  return (
    <div className="flex justify-end w-full">
      <div className={`size-10 rounded-full sm:h-8 sm:w-50 sm:rounded ${BAR}`}></div>
    </div>
  );
}

function MobileTotalsSkeleton({ analytics = false }: { analytics?: boolean }) {
  return (
    <div aria-hidden="true" className="space-y-2 lg:hidden">
      {!analytics && <div className={`${BAR} h-5 w-40`} />}
      <div className="overflow-hidden rounded-2xl border border-border-color bg-cards">
        <div className={`${PULSE} h-24 w-full`} />
        <div className="flex justify-around py-4">
          {(analytics ? [1, 2] : [1, 2, 3]).map((key) => (
            <div key={key} className="grid justify-items-center gap-2">
              <div className={`${BAR} h-3 w-16`} />
              <div className={`${BAR} h-6 w-10`} />
              {!analytics && <div className={`${BAR} h-4 w-12`} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SummaryTotalSkeleton() {
  return (
    <>
      <MobileTotalsSkeleton />
      <div className="hidden grid-cols-2 gap-4 lg:grid xl:grid-cols-4">
        {[0, 1, 2, 3].map((col) => (
          <div key={col} className="flex min-w-0 gap-3">
            <div className={`size-16 shrink-0 ${BAR}`} />
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className={`h-5 w-20 ${BAR}`} />
              <div className={`h-5 w-10 ${BAR}`} />
              <div className={`h-5 w-full max-w-48 ${BAR}`} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// Settings Skeleton

function FieldSkeleton() {
  return (
    <div className="space-y-1">
      <div className={`h-3 w-24 ${BAR}`} />
      <div className={`h-10 w-full ${BAR}`} />
    </div>
  );
}

function CardHeaderSkeleton({ titleWidth }: { titleWidth: string }) {
  return (
    <div className="space-y-2">
      <div className={`h-5 ${titleWidth} ${BAR}`} />
      <div className={`h-4 w-64 max-w-full ${BAR}`} />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className={cardClass}>
      <CardHeaderSkeleton titleWidth="w-40" />
      <div className="mt-4 flex flex-col gap-5 sm:flex-row">
        <div
          className={`h-20 w-20 shrink-0 rounded-full sm:mt-5 sm:h-20.5 sm:w-20.5 ${PULSE}`}
        />
        <div className="flex-1 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <FieldSkeleton key={i} />
          ))}
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <div className={`h-10 w-32 ${BAR}`} />
      </div>
    </div>
  );
}

export function ChangePasswordSkeleton() {
  return (
    <div className={cardClass}>
      <CardHeaderSkeleton titleWidth="w-36" />
      <div className="mt-4 space-y-3">
        {[0, 1, 2].map((i) => (
          <FieldSkeleton key={i} />
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <div className={`h-10 w-36 ${BAR}`} />
      </div>
    </div>
  );
}

export function DangerZoneSkeleton() {
  return (
    <div className={cardClass}>
      <CardHeaderSkeleton titleWidth="w-28" />
      <div className={`mt-4 h-10 w-full ${BAR}`} />
    </div>
  );
}

export function SettingsContentSkeleton() {
  return (
    <div
      className="mt-6 grid items-start gap-6 lg:grid-cols-2"
      aria-hidden="true"
    >
      <ProfileSkeleton />
      <div className="space-y-6">
        <ChangePasswordSkeleton />
        <DangerZoneSkeleton />
      </div>
    </div>
  );
}

/* ----------------------------- Bookings page ----------------------------- */

const COLUMNS = [
  { key: "guest", label: "w-20", cell: "flex-[2.2]" },
  { key: "event", label: "w-12", cell: "flex-[2.2]" },
  { key: "type", label: "w-10", cell: "flex-[1.4]" },
  { key: "guests", label: "w-12", cell: "flex-[0.8]" },
  { key: "amount", label: "w-14", cell: "flex-[0.9]" },
  { key: "date", label: "w-20", cell: "flex-[1.4]" },
  { key: "status", label: "w-12", cell: "flex-[1.3]" },
  { key: "actions", label: "w-12", cell: "w-10 shrink-0" },
];

function FilterSkeleton({ width }: { width: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className={`${BAR} h-3 w-14`} />
      <div className={`${BAR} h-10 rounded-lg ${width}`} />
    </div>
  );
}

function BookingRowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-2 py-3">
      {/* Guest */}
      <div className={`${COLUMNS[0].cell} flex items-center gap-3`}>
        <div className={`${PULSE} h-6 w-6 shrink-0 rounded-full`} />
        <div className="flex flex-col gap-1.5">
          <div className={`${BAR} h-3.5 w-20`} />
          <div className={`${BAR} h-2.5 w-32`} />
        </div>
      </div>
      {/* Event */}
      <div className={COLUMNS[1].cell}>
        <div className={`${BAR} h-3.5 w-36`} />
      </div>
      {/* Type badge */}
      <div className={COLUMNS[2].cell}>
        <div className={`${BAR} h-6 w-16 rounded-md`} />
      </div>
      {/* Guests */}
      <div className={COLUMNS[3].cell}>
        <div className={`${BAR} h-3.5 w-3`} />
      </div>
      {/* Amount */}
      <div className={COLUMNS[4].cell}>
        <div className={`${BAR} h-3.5 w-10`} />
      </div>
      {/* Booking date */}
      <div className={`${COLUMNS[5].cell} flex flex-col gap-1.5`}>
        <div className={`${BAR} h-3.5 w-20`} />
        <div className={`${BAR} h-2.5 w-12`} />
      </div>
      {/* Status badge */}
      <div className={COLUMNS[6].cell}>
        <div className={`${BAR} h-6 w-20 rounded-md`} />
      </div>
      {/* Actions */}
      <div className={COLUMNS[7].cell}>
        <div className={`${BAR} h-7 w-7 rounded-md`} />
      </div>
    </div>
  );
}

function DetailRowSkeleton({ valueWidth }: { valueWidth: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={`${BAR} h-4 w-4`} />
        <div className={`${BAR} h-3 w-20`} />
      </div>
      <div className={`${BAR} h-3 ${valueWidth}`} />
    </div>
  );
}

function BookingDetailsSkeleton() {
  return (
    <aside className="w-full shrink-0 rounded-2xl bg-white p-5 lg:w-70">
      {/* Title + close */}
      <div className="flex items-center justify-between">
        <div className={`${BAR} h-5 w-32`} />
        <div className={`${BAR} h-4 w-4`} />
      </div>

      {/* Guest */}
      <div className="mt-5 flex items-center gap-3 border-b border-neutral-100 pb-5">
        <div className={`${PULSE} h-10 w-10 shrink-0 rounded-full`} />
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className={`${BAR} h-4 w-16`} />
            <div className={`${BAR} h-5 w-16 rounded-md`} />
          </div>
          <div className={`${BAR} h-3 w-36`} />
        </div>
      </div>

      {/* Booking information */}
      <div className="mt-5 flex flex-col gap-4">
        <div className={`${BAR} h-3.5 w-28`} />
        <DetailRowSkeleton valueWidth="w-24" />
        <DetailRowSkeleton valueWidth="w-20" />
        <DetailRowSkeleton valueWidth="w-4" />
        <DetailRowSkeleton valueWidth="w-8" />
        <DetailRowSkeleton valueWidth="w-28" />
        <DetailRowSkeleton valueWidth="w-4" />
        <div className={`${BAR} h-10 w-full rounded-lg`} />
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-col gap-3 border-t border-neutral-100 pt-5">
        <div className={`${BAR} h-3.5 w-14`} />
        <div className={`${BAR} h-9 w-full rounded-lg`} />
        <div className={`${BAR} h-9 w-full rounded-lg`} />
        <div className={`${BAR} h-9 w-full rounded-lg`} />
      </div>
    </aside>
  );
}

type BookingsSkeletonProps = {
  /** Number of placeholder table rows. */
  rows?: number;
  /** Show the right-hand "Booking Details" panel placeholder. */
  showDetails?: boolean;
};

export function BookingsSkeleton({
  rows = 3,
  showDetails = true,
}: BookingsSkeletonProps) {
  return (
    <div
      className="flex flex-col gap-5"
      role="status"
      aria-busy="true"
      aria-label="Loading bookings"
    >
      {/* Header + filters */}
      <div className={`${BAR} h-11 w-full lg:hidden`} />
      <section className="hidden rounded-2xl bg-white p-6 lg:block">
        <div className={`${BAR} h-8 w-40`} />
        <div className={`${BAR} mt-3 h-3.5 w-full max-w-72`} />

        <div className="mt-6 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[min(100%,15rem)]">
            <div className={`${BAR} h-10 w-full rounded-lg`} />
          </div>
          <FilterSkeleton width="w-44" />
          <FilterSkeleton width="w-36" />
          <FilterSkeleton width="w-52" />
        </div>
      </section>

      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Table */}
        <section className="min-w-0 flex-1 overflow-hidden rounded-2xl bg-white p-5">
          <div className="mb-4 flex flex-wrap gap-2">
            {["w-16", "w-20", "w-24", "w-18"].map((width) => (
              <div key={width} className={`${BAR} h-9 ${width} rounded-lg`} />
            ))}
          </div>
          {/* Table header */}
          <div className="hidden items-center gap-4 rounded-lg bg-neutral-100 px-2 py-3 2xl:flex">
            {COLUMNS.map((col) => (
              <div key={col.key} className={col.cell}>
                <div className={`${BAR} h-3 ${col.label}`} />
              </div>
            ))}
          </div>

          {/* Rows */}
          <div className="mt-1 hidden flex-col 2xl:flex">
            {Array.from({ length: rows }).map((_, i) => (
              <BookingRowSkeleton key={i} />
            ))}
          </div>

          <div className="space-y-4 2xl:hidden">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="space-y-3 border-t border-border-color pt-4">
                <div className={`${BAR} h-5 w-2/3`} />
                <div className={`${BAR} h-4 w-full`} />
                <div className={`${BAR} h-4 w-1/2`} />
              </div>
            ))}
          </div>
          {/* Footer: count + pagination */}
          <div className="mt-4 flex items-center justify-between">
            <div className={`${BAR} h-3 w-36`} />
            <div className="flex items-center gap-2">
              <div className={`${BAR} h-7 w-7 rounded-md`} />
              <div className={`${BAR} h-7 w-7 rounded-md`} />
              <div className={`${BAR} h-7 w-7 rounded-md`} />
            </div>
          </div>
        </section>

        {showDetails && <div className="hidden lg:block"><BookingDetailsSkeleton /></div>}
      </div>

      <span className="sr-only">Loading bookings…</span>
    </div>
  );
}

const loadingPanel = "min-w-0 rounded-xl border border-border-color bg-cards p-5";
const revenueBarHeights = ["h-1/3", "h-1/2", "h-2/5", "h-2/3", "h-3/5", "h-4/5"];

export function AnalyticsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading analytics</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="grid grid-cols-2 gap-2 lg:hidden">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <MobileTotalsSkeleton analytics />
        <div className={`${loadingPanel} hidden gap-4 lg:grid lg:grid-cols-2`}>
          <FieldSkeleton />
          <FieldSkeleton />
        </div>

        <div className="hidden gap-4 lg:grid lg:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((card) => (
            <div key={card} className={`${loadingPanel} flex items-center gap-4`}>
              <div className={`${PULSE} size-12 shrink-0 rounded-lg`} />
              <div className="min-w-0 space-y-2">
                <div className={`${BAR} h-6 w-16 max-w-full`} />
                <div className={`${BAR} h-3 w-24 max-w-full`} />
                <div className={`${BAR} h-2.5 w-14 max-w-full`} />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className={loadingPanel}>
            <div className={`${BAR} mb-4 h-4 w-36 max-w-full`} />
            <div className="flex h-48 items-end justify-around gap-2 border-b border-l border-border-color px-3 sm:h-72 sm:gap-4">
              {revenueBarHeights.map((height) => (
                <div key={height} className={`${PULSE} ${height} max-w-10 flex-1 rounded-t-sm`} />
              ))}
            </div>
          </div>

          <div className={loadingPanel}>
            <div className={`${BAR} mb-4 h-4 w-52 max-w-full`} />
            <div className="flex flex-wrap items-center gap-6">
              <div className={`${PULSE} relative aspect-square w-full max-w-52 rounded-full`}>
                <div className="absolute inset-[19%] rounded-full bg-cards" />
              </div>
              <div className="min-w-20 flex-1 space-y-3">
                <div className={`${BAR} h-3 w-full`} />
                <div className={`${BAR} h-3 w-4/5`} />
                <div className={`${BAR} h-3 w-3/4`} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const eventTableColumns = "grid grid-cols-[2fr_1.5fr_1.25fr_repeat(3,0.75fr)_1fr_1.25fr] items-center gap-4 px-2";

export function EventsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading events</span>
      <div aria-hidden="true" className="space-y-4">
        <div className="flex flex-wrap gap-3 rounded-xl border border-border-color bg-cards p-4">
          <div className={`${BAR} h-9 min-w-[min(100%,12rem)] flex-1`} />
          <div className={`${BAR} h-9 w-32 max-w-full`} />
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className={loadingPanel}>
            <div className="space-y-4 2xl:hidden">
              {[0, 1, 2].map((row) => (
                <div key={row} className="space-y-3 border-b border-border-color py-3">
                  <div className={`${BAR} h-6 w-2/3`} />
                  <div className={`${BAR} h-4 w-full`} />
                  <div className={`${BAR} h-4 w-1/2`} />
                </div>
              ))}
            </div>
            <div className="hidden overflow-hidden 2xl:block">
              <div className="min-w-0">
                <div className={`${eventTableColumns} rounded-lg bg-slate-100 py-3`}>
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((column) => (
                    <div key={column} className={`${BAR} h-3 w-3/4`} />
                  ))}
                </div>
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className={`${eventTableColumns} py-2.5`}>
                    <div className="flex items-center gap-2.5">
                      <div className={`${PULSE} size-12 shrink-0 rounded-lg`} />
                      <div className={`${BAR} h-4 w-24`} />
                    </div>
                    <div className="space-y-2">
                      <div className={`${BAR} h-3 w-full`} />
                      <div className={`${BAR} h-3 w-3/4`} />
                    </div>
                    <div className={`${BAR} h-3 w-full`} />
                    <div className={`${BAR} h-3 w-5`} />
                    <div className={`${BAR} h-3 w-5`} />
                    <div className={`${BAR} h-3 w-10`} />
                    <div className={`${BAR} h-6 w-16`} />
                    <div className={`${BAR} h-7 w-12`} />
                  </div>
                ))}
              </div>
            </div>
            <div className={`${BAR} mt-4 h-3 w-28 max-w-full`} />
          </div>

          <div className={loadingPanel + " hidden lg:block"}>
            <div className="flex items-center justify-between gap-3">
              <div className={`${BAR} h-5 w-32`} />
              <div className={`${BAR} size-4 shrink-0`} />
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className={`${PULSE} size-14 shrink-0 rounded-lg`} />
              <div className="min-w-0 flex-1 space-y-2">
                <div className={`${BAR} h-4 w-3/4`} />
                <div className={`${BAR} h-3 w-full`} />
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <div className={`${BAR} h-4 w-3/4`} />
              <div className={`${BAR} h-4 w-1/2`} />
              <div className={`${BAR} h-4 w-2/3`} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border-color pt-4">
              {[0, 1, 2].map((stat) => (
                <div key={stat} className={`${BAR} h-11`} />
              ))}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className={`${BAR} h-9`} />
              <div className={`${BAR} h-9`} />
              <div className={`${BAR} col-span-2 h-9`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------- Verification status -------------------------- */

export function VerificationStatusSkeleton() {
  return (
    <div
      className="@container rounded-xl border border-border-color bg-cards p-4 max-lg:h-[54px] lg:p-5"
      role="status"
      aria-busy="true"
      aria-label="Loading verification status"
    >
      <div className={`${BAR} h-5 w-32 lg:hidden`} />
      <div className="hidden flex-wrap items-center gap-4 lg:flex">
        <div className={`${PULSE} size-14 rounded-2xl`} />
        <div className="min-w-0 flex-1 space-y-3">
          <div className={`${BAR} h-4 w-full max-w-64`} />
          <div className={`${BAR} h-4 w-full max-w-lg`} />
        </div>
        <div className={`${PULSE} h-11 w-full rounded-full @[52rem]:w-48`} />
      </div>

      <span className="sr-only">Loading verification status…</span>
    </div>
  );
}
