const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { DatabaseSync } = require("node:sqlite");
const { test } = require("node:test");
const { drizzle } = require("drizzle-orm/pg-proxy");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function loadTs(relative, mocks = {}) {
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    const module = { exports: {} };
    cache.set(filename, module);
    const localRequire = createRequire(filename);
    function resolve(name) {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      if (name === "server-only") return {};
      if (name.startsWith("@/") || name.startsWith("./") || name.startsWith("../")) {
        const base = name.startsWith("@/")
          ? path.join(root, name.slice(2))
          : path.resolve(path.dirname(filename), name);
        return load(fs.existsSync(`${base}.ts`) ? `${base}.ts` : `${base}.tsx`);
      }
      return localRequire(name);
    }
    const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText;
    new Function("exports", "require", "module", output)(
      module.exports,
      resolve,
      module,
    );
    return module.exports;
  }
  return load(path.join(root, relative));
}

function fixture(t) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.function("cardinality", (value) => value === null ? null : JSON.parse(value).length);
  sqlite.function("timezone", (zone, timestamp) => {
    assert.equal(zone, "Asia/Manila");
    return new Date(Date.parse(timestamp) + 8 * 60 * 60 * 1000).toISOString();
  });
  sqlite.function("to_char", (timestamp, format) => {
    assert.equal(format, "YYYY-MM");
    return timestamp.slice(0, 7);
  });
  sqlite.exec(`
    create table event (
      event_id text primary key, host_id text, total_earned numeric, created_at text,
      event_name text, location text, "eventImage" text, map text, status text,
      start_time text, end_time text
    );
    create table event_ticket (ticket_id text primary key, event_id text, ticket_price numeric);
    create table event_table (table_id text primary key, event_id text, table_price numeric, capacity integer);
    create table reservation (reservation_id text primary key, attendee_id text, status text, reserved_at text);
    create table reservation_item (reservation_item_id text primary key, reservation_id text, ticket_id text, table_id text, item_type text, unit_price numeric);
    create table table_reservation_guests (reservation_item_id text primary key, names text);
    create table payment_proof (proof_id text primary key, reservation_item_id text, status text);
    insert into event (event_id, host_id, total_earned) values ('event-a','host-a',999999), ('event-b','host-a',888888), ('event-other','host-b',777777), ('event-empty','host-a',555555);
    insert into event_ticket values ('ticket-a','event-a',999), ('ticket-b','event-b',999), ('ticket-other','event-other',999), ('ticket-free','event-a',0);
    insert into event_table values ('table-a','event-a',9000,20);
    insert into reservation (reservation_id, attendee_id, status) values ('confirmed','guest-a','Confirmed'), ('multiple','guest-a','Confirmed'), ('pending','guest-b','Pending'), ('denied','guest-c','Denied'), ('free','guest-d','Confirmed'), ('other','guest-e','Confirmed'), ('shared','guest-f','Confirmed');
    insert into reservation_item values
      ('item-1','confirmed','ticket-a',null,'ticket',200.25),
      ('item-2','confirmed',null,'table-a','table',1200.50),
      ('item-3','multiple','ticket-a',null,'ticket',200.25),
      ('item-4','multiple','ticket-b',null,'ticket',99.50),
      ('item-5','pending','ticket-a',null,'ticket',6000),
      ('item-6','denied',null,'table-a','table',8000),
      ('item-7','free','ticket-free',null,'ticket',0),
      ('item-8','other','ticket-other',null,'ticket',1000),
      ('item-9','shared','ticket-b',null,'ticket',10),
      ('item-10','shared','ticket-other',null,'ticket',500);
    insert into table_reservation_guests values
      ('item-2','["Guest 1","Guest 2","Guest 3"]'),
      ('item-6','["Declined guest"]');
    insert into payment_proof values ('proof-1','item-1','succeeded'), ('proof-2','item-1','pending'), ('proof-3','item-5','succeeded');
  `);
  // Execute Drizzle's actual generated SELECT/UPDATE SQL against isolated rows.
  // Register PostgreSQL-specific functions above for this SQLite fixture.
  const db = drizzle(async (query, params) => {
    const bindings = Object.fromEntries(
      params.map((value, index) => [`$${index + 1}`, value]),
    );
    const rows = sqlite.prepare(query).all(bindings);
    return { rows: rows.map((row) => Object.values(row)) };
  });
  const mocks = { "@/db": { db } };
  return { sqlite, mocks, dashboard: loadTs("lib/dashboard.ts", mocks) };
}

test("revenue sums confirmed booked ticket and table prices once for the current host", async (t) => {
  const { dashboard } = fixture(t);
  // Pending/denied bookings, another host, duplicate proofs, edited catalog
  // prices, table capacity and stale event.total_earned must not inflate this.
  assert.equal(await dashboard.getTotalRevenue("host-a"), 1710.5);
  assert.equal(await dashboard.getTotalRevenue("host-b"), 1500);
});

test("empty hosts and events with no confirmed bookings return no event totals", async (t) => {
  const { dashboard } = fixture(t);
  assert.equal(await dashboard.getTotalRevenue("no-events"), 0);
  assert.deepEqual(await dashboard.getEventBookingTotals("host-a", []), []);
  assert.deepEqual(
    await dashboard.getEventBookingTotals("host-a", ["event-empty"]),
    [],
  );
});

test("the guest total adds each confirmed table's saved guests to distinct buyers for the host", async (t) => {
  const { sqlite, mocks } = fixture(t);
  sqlite.exec(`
    insert into event_table values ('table-b','event-b',0,3), ('table-other','event-other',0,8);
    insert into reservation_item values
      ('item-11','multiple',null,'table-b','table',0),
      ('item-12','other',null,'table-other','table',0);
    insert into table_reservation_guests values
      ('item-11','["Guest 4","Guest 5","Guest 6"]'),
      ('item-12','["Other guest"]');
  `);
  const { getBookingStats } = loadTs("lib/events.ts", mocks);
  assert.deepEqual(await getBookingStats("host-a"), { bookings: 4, guests: 9 });
  assert.deepEqual(await getBookingStats("host-b"), { bookings: 2, guests: 3 });
  assert.deepEqual(await getBookingStats("no-events"), { bookings: 0, guests: 0 });
});

test("per-event totals count confirmed tickets and table buyers plus saved guests for the host", async (t) => {
  const { sqlite, dashboard } = fixture(t);
  sqlite.exec(`
    insert into event_table values ('table-b','event-b',0,20);
    insert into reservation_item values ('item-11','multiple',null,'table-b','table',0);
  `);
  const rows = await dashboard.getEventBookingTotals("host-a", [
    "event-a",
    "event-b",
    "event-other",
  ]);
  assert.deepEqual(
    new Map(rows.map((row) => [row.eventId, row])),
    new Map([
      ["event-a", { eventId: "event-a", bookings: 3, revenue: 1601, guests: 7 }],
      ["event-b", { eventId: "event-b", bookings: 2, revenue: 109.5, guests: 3 }],
    ]),
  );
});

test("the trend route returns the signed-in host's booking and guest totals by Manila month", async (t) => {
  const { sqlite, mocks, dashboard } = fixture(t);
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-31T16:01:00.000Z") });
  sqlite.exec(`
    update reservation set reserved_at = '2026-12-31T16:00:00.000Z';
    update reservation set reserved_at = '2026-10-31T16:00:00.000Z' where reservation_id = 'multiple';
    update reservation set reserved_at = '2026-10-31T15:59:59.999Z' where reservation_id = 'free';
    update reservation set reserved_at = '2026-12-31T15:59:59.999Z' where reservation_id = 'shared';
    insert into reservation values ('future', 'guest-a', 'Confirmed', '2026-12-31T16:01:00.001Z');
    insert into reservation_item values ('future-item', 'future', 'ticket-a', null, 'ticket', 0);
  `);
  let profile = { id: "host-a" };
  const { GET } = loadTs("app/api/analytics/bookings-guests/route.ts", {
    ...mocks,
    "@/lib/auth": { getProfile: async () => profile },
    "@/lib/dashboard": dashboard,
  });
  const request = (query) =>
    new Request(`https://example.test/api/analytics/bookings-guests${query}`);

  const threeMonths = await GET(request("?range=3&hostId=host-b"));
  assert.equal(threeMonths.status, 200);
  assert.equal(threeMonths.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await threeMonths.json(), {
    range: 3,
    data: [
      { month: "Nov", bookings: 1, guests: 2 },
      { month: "Dec", bookings: 1, guests: 1 },
      { month: "Jan", bookings: 1, guests: 5 },
    ],
  });

  const sixMonths = await GET(request("?range=6"));
  const { data: sixMonthData } = await sixMonths.json();
  assert.deepEqual(sixMonthData.slice(0, 3), [
    { month: "Aug", bookings: 0, guests: 0 },
    { month: "Sep", bookings: 0, guests: 0 },
    { month: "Oct", bookings: 1, guests: 1 },
  ]);
  assert.equal(sixMonthData.length, 6);

  const defaultRange = await GET(request(""));
  const { range, data } = await defaultRange.json();
  assert.equal(range, 12);
  assert.equal(data.length, 12);
  assert.equal((await GET(request("?range=4"))).status, 400);

  profile = null;
  assert.equal((await GET(request("?range=3"))).status, 401);
});

test("confirming a booking updates earned revenue and invalidates the dashboard only once", async (t) => {
  const { mocks, dashboard } = fixture(t);
  const paths = [];
  const notifications = [];
  const { decideReservation } = loadTs("app/(app)/bookings/actions.ts", {
    ...mocks,
    "@/lib/auth": { verifyUser: async () => ({ id: "host-a" }) },
    "@/lib/push": {
      sendPushToProfile: async (...args) => notifications.push(args),
    },
    "next/cache": { revalidatePath: (value) => paths.push(value) },
  });
  assert.equal((await decideReservation("pending", "Confirmed")).ok, true);
  assert.equal(await dashboard.getTotalRevenue("host-a"), 7710.5);
  assert.deepEqual(paths, ["/bookings", "/dashboard"]);
  assert.deepEqual(notifications, [[
    "guest-b",
    "Ticket reservation confirmed",
    "Your reservation was confirmed.",
    {
      kind: "reservation-decision",
      reservationId: "pending",
      reservationItemId: "item-5",
      recipientId: "guest-b",
    },
  ]]);
  assert.equal((await decideReservation("pending", "Confirmed")).ok, false);
  assert.equal(await dashboard.getTotalRevenue("host-a"), 7710.5);
  assert.equal(notifications.length, 1);
});

test("denying a booking earns nothing and another host cannot confirm it", async (t) => {
  const { mocks, dashboard } = fixture(t);
  let hostId = "host-b";
  const notifications = [];
  const { decideReservation } = loadTs("app/(app)/bookings/actions.ts", {
    ...mocks,
    "@/lib/auth": { verifyUser: async () => ({ id: hostId }) },
    "@/lib/push": { sendPushToProfile: async (...args) => notifications.push(args) },
    "next/cache": { revalidatePath: () => {} },
  });
  assert.equal((await decideReservation("pending", "Confirmed")).ok, false);
  assert.equal(notifications.length, 0);
  hostId = "host-a";
  assert.equal((await decideReservation("pending", "Denied")).ok, true);
  assert.deepEqual(notifications, [[
    "guest-b",
    "Ticket reservation not approved",
    "Your reservation was not approved.",
    {
      kind: "reservation-decision",
      reservationId: "pending",
      reservationItemId: "item-5",
      recipientId: "guest-b",
    },
  ]]);
  assert.equal(await dashboard.getTotalRevenue("host-a"), 1710.5);
});

test("summary cards show current Manila month totals and previous-month comparisons", async (t) => {
  const { sqlite, mocks, dashboard } = fixture(t);
  const { renderToStaticMarkup } = require("react-dom/server");
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-31T16:01:00.000Z") });
  sqlite.exec(`
    update event set created_at = '2026-12-31T15:59:59.999Z';
    update event set created_at = '2026-12-31T16:00:00.000Z' where event_id = 'event-a';
    update event set created_at = '2026-12-31T16:01:00.001Z' where event_id = 'event-empty';
    update event set created_at = '2026-12-31T16:00:00.000Z' where event_id = 'event-other';
    update reservation set reserved_at = '2026-12-31T16:00:00.000Z';
    update reservation set reserved_at = '2026-12-31T16:01:00.000Z' where reservation_id = 'free';
    update reservation set reserved_at = '2026-12-31T15:59:59.999Z' where reservation_id = 'shared';
    insert into reservation values
      ('older', 'old-guest', 'Confirmed', '2026-11-30T15:59:59.999Z'),
      ('future', 'future-guest', 'Confirmed', '2026-12-31T16:01:00.001Z');
    insert into reservation_item values
      ('older-item', 'older', 'ticket-a', null, 'ticket', 25),
      ('future-item', 'future', 'ticket-a', null, 'ticket', 30),
      ('previous-table', 'shared', null, 'table-a', 'table', 0);
    insert into table_reservation_guests values
      ('previous-table', '["Guest 1","Guest 2","Guest 3","Guest 4","Guest 5","Guest 6","Guest 7","Guest 8","Guest 9"]');
    update reservation_item set unit_price = 850.25 where reservation_item_id = 'item-9';
  `);

  assert.deepEqual(await dashboard.getMonthlySummary("host-a"), {
    totals: { events: 1, bookings: 3, guests: 5, revenue: 1700.5 },
    changes: { events: 0, bookings: 2, guests: -0.5, revenue: 1 },
  });
  assert.deepEqual(await dashboard.getMonthlySummary("host-b"), {
    totals: { events: 1, bookings: 1, guests: 1, revenue: 1000 },
    changes: { events: null, bookings: 0, guests: 0, revenue: 1 },
  });
  assert.deepEqual(await dashboard.getMonthlySummary("no-events"), {
    totals: { events: 0, bookings: 0, guests: 0, revenue: 0 },
    changes: { events: 0, bookings: 0, guests: 0, revenue: 0 },
  });

  let hostId = "host-a";
  const { SummaryTotal } = loadTs("app/(app)/dashboard/summary-total.tsx", {
    ...mocks,
    "@/lib/dashboard": dashboard,
    "@/lib/auth": { verifyUser: async () => ({ id: hostId }) },
    "next/server": { connection: async () => {} },
  });
  const summary = renderToStaticMarkup(await SummaryTotal());
  assert.match(summary, /January 2027 totals<\/h2>/);
  assert.match(summary, /Total Events<\/h3><p\b[^>]*>1<\/p>/);
  assert.match(summary, /Total Bookings<\/h3><p\b[^>]*>3<\/p>/);
  assert.match(summary, /Total Guests<\/h3><p\b[^>]*>5<\/p>/);
  assert.match(summary, /Total Revenue<\/h3><p\b[^>]*>\u20B11,700\.50<\/p>/);
  const card = (title) =>
    summary.match(new RegExp(`>${title}</h3>[\\s\\S]*?</span></div>`))?.[0] ?? "";
  assert.match(card("Total Events"), />0%<\/span><span[^>]*>vs\. previous month<\/span>/);
  assert.match(card("Total Bookings"), /lucide-arrow-up-right[\s\S]*>\+200%<\/span>/);
  assert.match(card("Total Guests"), /lucide-arrow-down-right[\s\S]*>-50%<\/span>/);
  assert.match(card("Total Revenue"), />\+100%<\/span>/);

  hostId = "host-b";
  const newActivity = renderToStaticMarkup(await SummaryTotal());
  assert.match(newActivity, /Total Events<\/h3>[\s\S]*?>New<\/span><span[^>]*>this month<\/span>/);
});

test("dashboard cards render actual guest totals and confirmed revenue with centavos", async (t) => {
  const { sqlite, mocks, dashboard } = fixture(t);
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-02T00:00:00.000Z") });
  sqlite.exec(`
    update event set created_at = '2026-12-01T00:00:00.000Z';
    update reservation set reserved_at = '2026-12-01T00:00:00.000Z';
    update event
      set event_name = 'Ongoing event', status = 'published',
        start_time = '2026-12-01T10:00:00.000Z', end_time = '2026-12-02T10:00:00.000Z'
      where event_id = 'event-a';
    update event
      set event_name = 'Upcoming event', status = 'published',
        start_time = '2026-12-03T10:00:00.000Z', end_time = '2026-12-03T12:00:00.000Z'
      where event_id = 'event-empty';
    update event
      set event_name = 'Another host event', status = 'published',
        start_time = '2026-12-03T10:00:00.000Z', end_time = '2026-12-03T12:00:00.000Z'
      where event_id = 'event-other';
    update event
      set event_name = 'Draft event', status = 'draft',
        start_time = '2026-12-03T10:00:00.000Z', end_time = '2026-12-03T12:00:00.000Z'
      where event_id = 'event-b';
    with finished(id) as (values ('done-1'), ('done-2'), ('done-3'), ('done-4'), ('done-5'))
    insert into event (event_id, host_id, created_at, event_name, status, start_time, end_time)
      select id, 'host-a', '2026-12-01T12:00:00.000Z', 'Finished event', 'published',
        '2026-12-01T14:00:00.000Z', '2026-12-01T16:00:00.000Z'
      from finished;
  `);
  const boundaries = {
    ...mocks,
    "@/lib/dashboard": dashboard,
    "@/lib/auth": { verifyUser: async () => ({ id: "host-a" }) },
    "next/server": { connection: async () => {} },
    "next/link": ({ href, children, ...props }) =>
      React.createElement("a", { ...props, href }, children),
  };
  const { SummaryTotal } = loadTs(
    "app/(app)/dashboard/summary-total.tsx",
    boundaries,
  );
  const summary = renderToStaticMarkup(await SummaryTotal());
  assert.ok(summary.includes("₱1,710.50"));
  assert.match(summary, /Total Guests<\/h3><p\b[^>]*>6<\/p>/);
  const { RecentEvents } = loadTs(
    "app/(app)/dashboard/recent-events.tsx",
    boundaries,
  );
  const recent = renderToStaticMarkup(await RecentEvents());
  const ongoingRow = recent.match(/Ongoing event<\/span>[\s\S]*?<\/tr>/)?.[0] ?? "";
  assert.match(ongoingRow, />3<\/td><td\b[^>]*>7<\/td>/);
  assert.ok(ongoingRow.includes("₱1,601.00"));
  assert.match(ongoingRow, />Ongoing<\/span>/);
  assert.match(ongoingRow, /Starts<\/span> <time[^>]*>Dec 1, 2026, 6:00 PM<\/time>/);
  assert.match(ongoingRow, /Ends<\/span> <time[^>]*>Dec 2, 2026, 6:00 PM<\/time>/);
  assert.match(ongoingRow, /href="\/events\?event=event-a"/);
  assert.match(ongoingRow, /href="\/bookings\?event=event-a"/);
  assert.match(recent, /Upcoming event<\/span>[\s\S]*?>Upcoming<\/span>/);
  assert.ok(recent.includes("₱0.00"));
  assert.doesNotMatch(recent, /Finished event|Another host event|Draft event/);
});

test("booking details and payment preview show the reference for the selected item", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const { toBookings } = loadTs("app/(app)/bookings/toBookings.ts");
  const { default: BookingDetails } = loadTs("app/(app)/bookings/BookingDetails.tsx", {
    "next/image": () => null,
    "@/components/assets/images/no-profile.jpg": "avatar.jpg",
  });
  const rows = [
    { bookingType: "Ticket", paymentReference: "00018-AB", screenshotUrl: "/ticket.png" },
    { bookingType: "Table", paymentReference: "00991-CD", screenshotUrl: "/table.png" },
    { bookingType: "Free", paymentReference: null, screenshotUrl: null },
  ].map((item) => ({ ...item, reservationId: "same", tableGuestCount: 1 }));

  for (const [index, booking] of toBookings(rows).entries()) {
    const html = renderToStaticMarkup(React.createElement(BookingDetails, { booking }));
    const [details, preview] = html.split("<dialog");
    const reference = rows[index].paymentReference ?? "Not provided";
    for (const view of [details, preview]) {
      assert.match(view, /Reference Number/);
      assert.ok(view.includes(reference));
      assert.doesNotMatch(view, /Payment Method/);
    }
    if (rows[index].screenshotUrl) {
      assert.ok(preview.indexOf(reference) < preview.indexOf(rows[index].screenshotUrl));
    }
  }
});

test("dashboard links open the requested event and preselect its booking filter", async () => {
  const { renderToStaticMarkup } = require("react-dom/server");
  const firstId = "2d44c5b4-ee25-4cb1-90ad-418392eacf56";
  const selectedId = "3d44c5b4-ee25-4cb1-90ad-418392eacf56";
  const sameName = "Night Market";
  const request = { searchParams: Promise.resolve({ event: selectedId }) };
  const mocks = {
    "@/lib/auth": { verifyUser: async () => ({ id: "host-a" }) },
    "next/server": { connection: async () => {} },
  };

  const eventsPage = loadTs("app/(app)/events/page.tsx", {
    ...mocks,
    "./data": { getHostEvents: async () => [
      { id: firstId, name: "First event" },
      { id: selectedId, name: "Selected event" },
    ] },
    "./EventTable": () => null,
    "./EventDetails": ({ event }) => event.name,
  }).default;
  const eventsContent = eventsPage(request).props.children;
  const eventsHtml = renderToStaticMarkup(await eventsContent.type(eventsContent.props));
  assert.match(eventsHtml, /Selected event/);

  const bookingsPage = loadTs("app/(app)/bookings/page.tsx", {
    ...mocks,
    "./data": {
      getBookingEvent: async (hostId, eventId) => {
        assert.equal(hostId, "host-a");
        assert.equal(eventId, selectedId);
        return { id: selectedId, name: sameName };
      },
      getReservations: async () => [
        { reservationId: "first", eventId: firstId, eventName: sameName, guestName: "Other guest" },
        { reservationId: "selected", eventId: selectedId, eventName: sameName, guestName: "Selected guest" },
      ],
    },
    "./actions": { decideReservation: async () => ({ ok: true }) },
    "./BookingsTable": ({ bookings }) => bookings.map((booking) => booking.name).join(", "),
    "./BookingDetails": ({ booking }) => `Details for ${booking.name}`,
  }).default;
  const bookingsContent = bookingsPage(request).props.children;
  const bookingsHtml = renderToStaticMarkup(await bookingsContent.type(bookingsContent.props));
  assert.match(bookingsHtml, new RegExp(`<option value="${selectedId}" selected="">${sameName}</option>`));
  assert.match(bookingsHtml, /Details for Selected guest/);
  assert.doesNotMatch(bookingsHtml, /Other guest/);
});

test("the guest list shows check-in controls and arrivals while the workbook retains its arrival dropdowns", async () => {
  const { Workbook } = require("exceljs");
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const eventId = "2d44c5b4-ee25-4cb1-90ad-418392eacf56";
  const name = "Night Market & Friends";
  const scannedAt = "2026-12-08T12:34:56.000Z";
  const guests = [
    { id: "ticket", buyer: "=1+1", email: "ticket@example.test", ticketName: "Balcony", tableLabel: null, tableGuests: null, arrived: true, scannedAt, tableArrivalStatus: null },
    { id: "table", buyer: "Table buyer", email: "table@example.test", ticketName: null, tableLabel: "Table 4", tableGuests: ['Lee, Ren', 'Ren "RJ"'], arrived: false, scannedAt: null, tableArrivalStatus: "partial" },
    { id: "other", buyer: "Other ticket", email: "other@example.test", ticketName: "General", tableLabel: null, tableGuests: null, arrived: false, scannedAt: null, tableArrivalStatus: null },
    { id: "complete", buyer: "Checked-in table", email: "complete@example.test", ticketName: null, tableLabel: "Table 5", tableGuests: null, arrived: false, scannedAt: null, tableArrivalStatus: "complete" },
  ];
  const { default: GuestList } = loadTs("app/(app)/events/EventGuestList.tsx", {
    "next/navigation": { useRouter: () => ({ refresh() {} }) },
  });
  const markup = renderToStaticMarkup(React.createElement(GuestList, { guests, url: "/guests" }));
  assert.match(markup, /aria-label="Search guests"/);
  assert.match(markup, /aria-pressed="true"[^>]*>All<\/button>/);
  assert.match(markup, /aria-pressed="false"[^>]*>Not Arrived<\/button>/);
  assert.match(markup, /aria-pressed="false"[^>]*>Arrived<\/button>/);
  assert.match(markup, />Arrival<\/th>/);
  assert.doesNotMatch(markup, /<select\b/);
  const [, arrivedTicket, partialTable, waitingTicket, arrivedTable] = markup.match(/<tr\b[^>]*>.*?<\/tr>/gs);
  assert.match(arrivedTicket, /bg-emerald-50/);
  assert.match(arrivedTicket, /shadow-\[inset_4px/);
  assert.ok(arrivedTicket.includes(scannedAt));
  assert.doesNotMatch(arrivedTicket, />Check in<\/button>/);
  assert.match(partialTable, /Partially arrived/);
  assert.match(partialTable, /aria-label="Check in for Table buyer, Table 4"[^>]*>Check in<\/button>/);
  assert.match(waitingTicket, /aria-label="Check in for Other ticket, General"[^>]*>Check in<\/button>/);
  assert.doesNotMatch(partialTable + waitingTicket, /bg-emerald-50/);
  assert.match(arrivedTable, /bg-emerald-50/);
  assert.match(arrivedTable, /All guests arrived/);

  const { GET } = loadTs("app/api/events/[id]/guests/route.ts", {
    "@/lib/auth": { getProfile: async () => ({ id: "host-a" }) },
    "@/lib/event-guests": {
      getEventGuests: async (hostId, id) => {
        assert.equal(hostId, "host-a");
        assert.equal(id, eventId);
        return { name, guests };
      },
    },
  });
  const response = await GET(
    new Request(`http://localhost/api/events/${eventId}/guests?format=xlsx`),
    { params: Promise.resolve({ id: eventId }) },
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Content-Type"), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  assert.equal(response.headers.get("Content-Disposition"), 'attachment; filename="night-market-friends-guests.xlsx"');
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");

  const workbook = new Workbook();
  await workbook.xlsx.load(await response.arrayBuffer());
  const sheet = workbook.getWorksheet("Guest list");
  assert.equal(sheet.getCell("A1").value, name);
  assert.equal(sheet.getCell("F1").master.address, "A1");
  assert.equal(sheet.getCell("A1").alignment.wrapText, true);
  assert.ok(sheet.getCell("A1").font.size > sheet.getCell("A2").font.size);
  assert.equal(sheet.getCell("A2").value, "Booked by");
  assert.equal(sheet.getCell("A3").value, "=1+1");
  assert.equal(sheet.getCell("E3").value, null);
  assert.equal(sheet.getCell("E4").value, 'Lee, Ren\nRen "RJ"');
  assert.equal(sheet.getCell("F3").value, "Arrived");
  assert.equal(sheet.getCell("F4").value, "Partially arrived");
  assert.equal(sheet.getCell("F5").value, "Not arrived");
  assert.equal(sheet.getCell("F6").value, "All guests arrived");
  for (const cell of ["F3", "F5"]) {
    assert.equal(sheet.getCell(cell).dataValidation.type, "list");
    assert.deepEqual(sheet.getCell(cell).dataValidation.formulae, ['"Arrived,Not arrived"']);
  }
  assert.deepEqual(sheet.getCell("F4").dataValidation.formulae, [
    '"Not arrived,Partially arrived,All guests arrived"',
  ]);
});


test("profile QR check-in resolves the ticket's event and enforces host ownership", async (t) => {
  const { sqlite } = fixture(t);
  const itemIds = [
    "7f931447-031d-4d24-9e83-4743f5c0faa1",
    "7f931447-031d-4d24-9e83-4743f5c0faa2",
    "7f931447-031d-4d24-9e83-4743f5c0faa3",
    "7f931447-031d-4d24-9e83-4743f5c0faa4",
  ];
  sqlite.exec(
    "update event set status = 'published', event_name = event_id;" +
    "alter table event_ticket add column name text default 'Admission';" +
    "create table profiles (id text primary key, name text);" +
    "insert into profiles values ('guest-a', 'Guest A'), ('guest-b', 'Guest B'), ('guest-e', 'Guest E');" +
    "create table ticket_attendance (reservation_item_id text primary key, arrived boolean, scanned_at text);"
  );
  const rename = sqlite.prepare("update reservation_item set reservation_item_id = ? where reservation_item_id = ?");
  ["item-1", "item-4", "item-8", "item-5"].forEach((id, index) => {
    rename.run(itemIds[index], id);
  });
  sqlite.function("statement_timestamp", () => "2026-12-14T10:00:00.000Z");

  const db = drizzle(async (query, params) => {
    const bindings = Object.fromEntries(params.map((value, index) => ["$" + (index + 1), typeof value === "boolean" ? Number(value) : value]));
    // SQLite can exercise the real predicates and writes, but not the PostgreSQL row-lock syntax.
    const statement = sqlite.prepare(query.replace(/ for share of .+$/i, ""));
    statement.setReturnArrays(true);
    return { rows: statement.all(bindings) };
  });
  db.transaction = async (callback) => callback(db);

  let hostId = "host-a";
  const mocks = { "@/db": { db }, "@/lib/auth": { getProfile: async () => hostId ? { id: hostId } : null } };
  const { POST } = loadTs("app/api/ticket/check-in/route.ts", mocks);
  const scan = (itemId) => POST(new Request("https://example.test/api/ticket/check-in", {
    method: "POST", body: JSON.stringify({ itemId })
  }));

  for (const [index, eventName] of [[0, "event-a"], [1, "event-b"]]) {
    const response = await scan(itemIds[index]);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).eventName, eventName);
  }

  assert.equal((await scan(itemIds[0])).status, 409);
  sqlite.exec("update event set status = 'cancelled' where event_id = 'event-b'");
  assert.equal((await scan(itemIds[1])).status, 404);
  for (const index of [2, 3]) {
    const response = await scan(itemIds[index]);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { status: "invalid_ticket" });
  }
  assert.equal((await scan("not-a-uuid")).status, 400);
  hostId = null;
  assert.equal((await scan(itemIds[0])).status, 401);
  assert.equal(sqlite.prepare("select count(*) as count from ticket_attendance").get().count, 2);
});

