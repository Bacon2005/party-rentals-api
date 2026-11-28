// app/(app)/analytics/data.ts
import { db } from "@/db";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  event,
  eventTable,
  eventTicket,
  reservation,
  reservationItem,
} from "@/db/schema";

// Must match the literal inside itemsSubquery below.
export const TABLE_LABEL = "Table Reservations";

export type AnalyticsFilters = {
  eventIds: string[];
  type?: string;
};

// ---------- URL params -> validated filters ----------
type Raw = Record<string, string | string[] | undefined>;
const all = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);

export function parseFilters(raw: Raw): AnalyticsFilters {
  return {
    eventIds: [...new Set(all(raw.event))],
    type: all(raw.type)[0] || undefined,
  };
}

// ---------- shared piece: one row per confirmed reservation item ----------
function itemsSubquery(
  hostId: string,
  f: AnalyticsFilters,
) {
  const eventIdOfItem = sql`COALESCE(${eventTicket.eventId}, ${eventTable.eventId})`;

  return db
    .select({
      reservationId: reservation.reservationId,
      itemId: reservationItem.reservationItemId,
      type: reservationItem.itemType,
      reservedAt: reservation.reservedAt,
      // Use the price saved on the reservation item, not a current catalog price.
      unitPrice: reservationItem.unitPrice,
    })
    .from(reservationItem)
    .innerJoin(
      reservation,
      eq(reservation.reservationId, reservationItem.reservationId),
    )
    .leftJoin(eventTicket, eq(eventTicket.ticketId, reservationItem.ticketId))
    .leftJoin(eventTable, eq(eventTable.tableId, reservationItem.tableId))
    .innerJoin(event, eq(event.eventId, eventIdOfItem))
    .where(
      and(
        eq(event.hostId, hostId), // only this host's events
        f.eventIds.length ? inArray(event.eventId, f.eventIds) : undefined,
        eq(reservation.status, "Confirmed"), // only confirmed reservations
      ),
    )
    .as("items");
}

// ---------- the three queries ----------
async function totals(
  hostId: string,
  f: AnalyticsFilters,
) {
  const items = itemsSubquery(hostId, f);
  const [row] = await db
    .select({
      bookings: sql<number>`COUNT(DISTINCT ${items.reservationId})`.mapWith(
        Number,
      ),
      guests: sql<number>`COUNT(${items.itemId})`.mapWith(Number),
      revenue: sql<number>`COALESCE(SUM(${items.unitPrice}), 0)`.mapWith(
        Number,
      ),
    })
    .from(items)
    .where(f.type ? eq(items.type, f.type) : undefined);
  return row;
}

async function revenueSeries(
  hostId: string,
  f: AnalyticsFilters,
) {
  const items = itemsSubquery(hostId, f);
  const bucket = sql<string>`to_char(date_trunc('day', ${items.reservedAt} AT TIME ZONE 'Asia/Manila'), 'YYYY-MM-DD')`;

  const rows = await db
    .select({
      bucket,
      revenue: sql<number>`COALESCE(SUM(${items.unitPrice}), 0)`.mapWith(
        Number,
      ),
    })
    .from(items)
    .where(f.type ? eq(items.type, f.type) : undefined)
    .groupBy(bucket)
    .orderBy(bucket);

  return rows.map((row) => ({
    label: new Date(`${row.bucket}T00:00:00+08:00`).toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    revenue: row.revenue,
  }));
}

async function bookingsByType(
  hostId: string,
  f: AnalyticsFilters,
) {
  const items = itemsSubquery(hostId, f);
  const count = sql<number>`COUNT(${items.itemId})`.mapWith(Number);
  // The type filter is skipped here so the donut still shows the full
  // breakdown. Add .where(f.type ? eq(items.type, f.type) : undefined)
  // if you want it to follow the type filter.
  return db
    .select({ type: items.type, count })
    .from(items)
    .groupBy(items.type)
    .orderBy(desc(count));
}

export async function getAnalytics(hostId: string, f: AnalyticsFilters) {
  const [current, series, byType] = await Promise.all([
    totals(hostId, f),
    revenueSeries(hostId, f),
    bookingsByType(hostId, f),
  ]);

  return {
    stats: {
      ...current,
      change: {
        bookings: null,
        guests: null,
        revenue: null,
      },
    },
    series,
    byType,
  };
}

// ---------- options for the dropdowns ----------
export async function getFilterOptions(hostId: string) {
  const [events, tickets] = await Promise.all([
    db
      .select({ id: event.eventId, name: event.eventName })
      .from(event)
      .where(eq(event.hostId, hostId))
      .orderBy(event.eventName),
    db
      .selectDistinct({ name: eventTicket.name })
      .from(eventTicket)
      .innerJoin(event, eq(eventTicket.eventId, event.eventId))
      .where(eq(event.hostId, hostId)),
  ]);
  return { events, types: [...tickets.map((t) => t.name), TABLE_LABEL] };
}
