// app/(app)/bookings/page.tsx
import { getBookingEvent, getReservations } from "./data";
import { toBookings } from "./toBookings";
import BookingsPage from "./BookingsPage";
import { verifyUser } from "@/lib/auth";
import { idSchema } from "@/lib/event-dto";
import { Suspense } from "react";
import { BookingsSkeleton } from "@/components/Skeletons";
import { connection } from "next/server";

type Props = { searchParams: Promise<{ event?: string | string[] }> };

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<BookingsSkeleton />}>
      <BookingsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function BookingsContent({ searchParams }: Props) {
  await connection();
  // Gets the signed-in user's profile, redirects to /login if there isn't one
  const profile = await verifyUser();
  // Returns reservations for this host's events
  const { event } = await searchParams;
  const eventId = idSchema.safeParse(event).data;
  const [reservations, initialEvent] = await Promise.all([
    getReservations(profile.id),
    eventId ? getBookingEvent(profile.id, eventId) : undefined,
  ]);

  return (
    <BookingsPage
      key={initialEvent?.id}
      bookings={toBookings(reservations)}
      initialEvent={initialEvent}
    />
  );
}
