import { Calendar, Ticket, Users, PhilippinePeso } from "lucide-react";
import { SummaryBox } from "./summary-box";
import { connection } from "next/server";

import { verifyUser } from "@/lib/auth";
import { getMonthlySummary } from "@/lib/dashboard";

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});
const summaryMonth = new Intl.DateTimeFormat("en-PH", {
  timeZone: "Asia/Manila",
  month: "long",
  year: "numeric",
});

export async function SummaryTotal() {
  await connection();
  const profile = await verifyUser();

  const now = new Date();
  const { totals, changes } = await getMonthlySummary(profile.id, now);
  return (
    <section aria-labelledby="dashboard-monthly-totals" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h2 id="dashboard-monthly-totals" className="text-sm font-medium text-[#6B7AA8] dark:text-dashboard-text max-lg:font-semibold max-lg:text-foreground">
          {summaryMonth.format(now)} totals
        </h2>
        <span className="text-xs text-dashboard-text lg:hidden">vs. previous month</span>
      </div>
      <div className="report-totals grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryBox
          title="Total Events"
          stat={totals.events}
          change={changes.events}
          iconBg="bg-[#FFEAF5] dark:bg-pink-950"
          iconColor="text-[#FF4DA6] dark:text-pink-300"
        >
          <Calendar size={26} />
        </SummaryBox>

        <SummaryBox
          title="Total Bookings"
          stat={totals.bookings}
          change={changes.bookings}
          iconBg="bg-[#EDE3FF] dark:bg-violet-950"
          iconColor="text-[#6C2CF5] dark:text-violet-300"
        >
          <Ticket size={26} />
        </SummaryBox>

        <SummaryBox
          title="Total Guests"
          stat={totals.guests}
          change={changes.guests}
          iconBg="bg-[#E3F2FF] dark:bg-sky-950"
          iconColor="text-[#2F95F5] dark:text-sky-300"
        >
          <Users size={26} />
        </SummaryBox>

        <SummaryBox
          title="Total Revenue"
          featured
          stat={peso.format(totals.revenue)}
          change={changes.revenue}
          iconBg="bg-[#FFF0E0] dark:bg-amber-950"
          iconColor="text-[#F59E0B] dark:text-amber-300"
        >
          <PhilippinePeso size={26} />
        </SummaryBox>
      </div>
    </section>
  );
}
