// app/(app)/analytics/StatCard.tsx
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  label: string;
  value: string;
  featured?: boolean;
  change: number | null;
}

export default function StatCard({ icon, label, value, change, featured }: Props) {
  return (
    <div data-featured={featured} className="report-stat flex items-center gap-4 rounded-xl bg-cards border border-border-color p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-300">
        {icon}
      </div>
      <div className="max-lg:contents">
        <div className="report-value text-2xl font-bold text-slate-900">{value}</div>
        <div className="report-label text-sm text-slate-500">{label}</div>
        <div
          className={`report-change text-xs font-medium ${!featured && change === null ? "max-lg:hidden" : ""} ${
            change === null
              ? "text-slate-400"
              : change >= 0
                ? "text-green-600 dark:text-green-300"
                : "text-red-600 dark:text-red-300"
          }`}
        >
          {change === null
            ? "All time"
            : `${change >= 0 ? "↑" : "↓"} ${Math.abs(change)}%`}
          {change !== null && (
            <span className="font-normal text-slate-500"> vs. previous period</span>
          )}
        </div>
      </div>
    </div>
  );
}
