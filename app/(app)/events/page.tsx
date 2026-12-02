// app/(app)/events/page.tsx
import { Suspense } from "react";
import { connection } from "next/server";
import { EventsSkeleton } from "@/components/Skeletons";
import { verifyUser } from "@/lib/auth";
import { getHostEvents } from "./data";
import EventsPage from "./EventsPage";

type Props = { searchParams: Promise<{ event?: string | string[] }> };

async function EventsContent({ searchParams }: Props) {
  await connection();
  // Gets the signed-in user's profile, redirects to /login if there isn't one
  const profile = await verifyUser();
  // Returns the events hosted by this user
  const events = await getHostEvents(profile.id);
  const { event } = await searchParams;
  const selectedId = events.find((candidate) => candidate.id === event)?.id;

  return <EventsPage key={selectedId} events={events} initialSelectedId={selectedId} />;
}

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<EventsSkeleton />}>
      <EventsContent searchParams={searchParams} />
    </Suspense>
  );
}
