import { SummaryTotal } from "./summary-total";
import BookingsGuestsChart from "./guest-booking-chart";
import { RecentEvents } from "./recent-events";
import { Suspense } from "react";
import { VerificationStatus } from "./verification-status";
import {
  RecentEventSkeleton,
  SummaryTotalSkeleton,
  VerificationStatusSkeleton,
} from "@/components/Skeletons";

export default async function Dashboard() {
  return (
    <div className="w-full min-w-0 pb-8 lg:pr-6">
      <div className="hidden flex-col gap-1 lg:mt-4 lg:flex">
        {/* <h1 className="text-4xl font-bold text-foreground">Dashboard</h1> */}
        <p className="text-sm text-[#6B7AA8] dark:text-dashboard-text">
          Overview of your events, bookings, and performance.
        </p>
      </div>

      <div className="flex flex-col gap-4 lg:mt-6 lg:gap-2">
        <Suspense fallback={<VerificationStatusSkeleton />}>
          <VerificationStatus />
        </Suspense>
        <Suspense fallback={<SummaryTotalSkeleton />}>
          <SummaryTotal />
        </Suspense>
        <BookingsGuestsChart />
        <Suspense fallback={<RecentEventSkeleton />}>
          <RecentEvents />
        </Suspense>
      </div>
    </div>
  );
}
