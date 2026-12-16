"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import { getBookingsGuestsTrend } from "@/app/api/analytics";
import type {
  AnalyticsRange,
  BookingsGuestsDataPoint,
} from "@/types/analytics";

export default function BookingsGuestsChart() {
  const [range, setRange] = useState<AnalyticsRange>(12);
  const [data, setData] = useState<BookingsGuestsDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getBookingsGuestsTrend(range);

        if (!cancelled) {
          setData(response.data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load bookings and guests data.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [range, retryCount]);

  return (
    <section className="w-full min-w-0 rounded-xl border border-border-color bg-cards p-3 sm:p-5">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 bg-cards lg:mb-5 lg:gap-4">
        <h2 className="text-lg font-bold text-foreground max-[375px]:text-base lg:text-xl">
          Bookings &amp; Guests<span className="hidden lg:inline"> Trend</span>
        </h2>

        <select
          value={range}
          onChange={(event) =>
            setRange(Number(event.target.value) as AnalyticsRange)
          }
          className="hidden rounded-lg border border-border-color bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary lg:block"
          aria-label="Select chart date range"
        >
          <option value={12}>Last 12 Months</option>
          <option value={6}>Last 6 Months</option>
          <option value={3}>Last 3 Months</option>
        </select>
        <div role="group" aria-label="Select chart date range" className="ml-auto flex gap-1 lg:hidden">
          {([3, 6, 12] as const).map((months) => (
            <button key={months} type="button" aria-pressed={range === months}
              aria-label={`Last ${months} months`}
              className="group min-w-11 text-sm font-semibold text-dashboard-text"
              onClick={() => setRange(months)}>
              <span className="block rounded-lg py-1.5 group-aria-pressed:bg-active group-aria-pressed:text-white">
                {months}M
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Loading, error, empty, or chart */}
      <div className="h-52 w-full sm:h-70">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-foreground/60">Loading analytics...</p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex h-full flex-col items-center justify-center gap-3"
          >
            <p className="text-sm text-red-500 dark:text-red-300">{error}</p>
            <button
              onClick={() => setRetryCount((count) => count + 1)}
              className="text-sm font-medium text-primary underline"
            >
              Retry
            </button>
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-foreground/60">
              No analytics data available for this period.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
              barGap="8%"
            >
              <CartesianGrid stroke="var(--border-color)" vertical horizontal />

              <XAxis
                dataKey="month"
                interval="equidistantPreserveStart"
                tick={{ fill: "var(--dashboard-text)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickMargin={12}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fill: "var(--dashboard-text)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                cursor={{ fill: "rgba(108, 44, 245, 0.05)" }}
                contentStyle={{
                  backgroundColor: "var(--cards)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
                itemStyle={{ color: "var(--dashboard)" }}
                labelStyle={{
                  color: "var(--dashboard)",
                  fontWeight: 600,
                }}
              />

              <Legend
                verticalAlign="top"
                align="right"
                height={30}
                iconType="circle"
                iconSize={9}
                wrapperStyle={{ fontSize: "12px" }}
              />

              <Bar
                dataKey="bookings"
                name="Bookings"
                fill="var(--link)"
                radius={[12, 12, 0, 0]}
                maxBarSize={26}
              />

              <Bar
                dataKey="guests"
                name="Guests"
                fill="#FF9ADD"
                radius={[12, 12, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
