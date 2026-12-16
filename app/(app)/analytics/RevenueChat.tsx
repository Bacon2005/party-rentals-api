// app/(app)/analytics/RevenueChart.tsx
"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function RevenueChart({
  data,
}: {
  data: { label: string; revenue: number }[];
}) {
  return (
    <div className="h-48 sm:h-72">
      {data.length === 0 ? (
        <p className="grid h-full place-items-center text-center text-sm text-dashboard-text">
          No revenue for these filters.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid stroke="var(--border-color)" vertical={false} strokeDasharray="3 3" />
            <XAxis tick={{ fill: "var(--dashboard-text)" }} dataKey="label" tickLine={false} axisLine={false} fontSize={11} minTickGap={24} />
            <YAxis
              tick={{ fill: "var(--dashboard-text)" }}
              tickLine={false}
              axisLine={false}
              fontSize={11}
              width={64}
              tickFormatter={(v) => `₱${Number(v).toLocaleString("en-PH", { notation: "compact", maximumFractionDigits: 1 })}`}
            />
            <Tooltip
              contentStyle={{ backgroundColor: "var(--cards)", borderColor: "var(--border-color)", color: "var(--dashboard)" }}
              itemStyle={{ color: "var(--dashboard)" }}
              cursor={{ fill: "var(--link)", opacity: 0.1 }}
              formatter={(v) => `₱${Number(v).toLocaleString()}`}
            />
            <Bar
              dataKey="revenue"
              name="Revenue"
              fill="var(--revenue-bar, #c4a5fa)"
              maxBarSize={40}
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
