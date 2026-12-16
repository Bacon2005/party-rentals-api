import type { ReactNode } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

type SummaryBoxProps = {
  title: string;
  featured?: boolean;
  stat: number | string;
  /** Fractional change from the previous month, or null for a zero baseline. */
  change: number | null;
  /** Tailwind classes for the icon tile background, e.g. "bg-[#FFEAF5]" */
  iconBg: string;
  /** Tailwind classes for the icon color, e.g. "text-[#FF4DA6]" */
  iconColor: string;
  children: ReactNode;
};

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 1,
});

export function SummaryBox({
  title,
  featured,
  stat,
  change,
  iconBg,
  iconColor,
  children,
}: SummaryBoxProps) {
  const direction = Math.sign(change ?? 0);
  const TrendIcon = direction > 0 ? ArrowUpRight : ArrowDownRight;
  const trendColor =
    direction > 0
      ? "bg-[#E3F8EC] dark:bg-green-950 text-[#16A34A] dark:text-green-300"
      : direction < 0
        ? "bg-[#FDE8E8] dark:bg-red-950 text-[#DC2626] dark:text-red-300"
        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

  return (
    <div data-featured={featured} className="report-stat flex min-w-0 flex-1 items-center gap-4 rounded-xl border border-border-color bg-cards p-4">
      <div
        className={`flex h-15 w-15 shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}
      >
        {children}
      </div>

      <div className="min-w-0 max-lg:contents">
        <h3 className="report-label text-sm text-[#6B7AA8] dark:text-dashboard-text">{title}</h3>
        <p className="report-value wrap-anywhere text-2xl font-bold leading-tight text-foreground sm:text-3xl">
          {stat}
        </p>
        <div className="report-change mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span
            className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ${trendColor}`}
          >
            {direction !== 0 && <TrendIcon size={12} aria-hidden="true" />}
            {change === null ? "New" : percent.format(change)}
          </span>
          <span className="text-[#6B7AA8] dark:text-dashboard-text max-lg:sr-only">
            {change === null ? "this month" : "vs. previous month"}
          </span>
        </div>
      </div>
    </div>
  );
}
