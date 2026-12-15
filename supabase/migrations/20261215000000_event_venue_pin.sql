alter table public.event
  add column venue_latitude double precision,
  add column venue_longitude double precision,
  add constraint event_venue_pin_check check (
    (venue_latitude is null and venue_longitude is null)
    or (
      venue_latitude is not null and venue_longitude is not null
      and venue_latitude between -85.051129 and 85.051129
      and venue_longitude between -180 and 180
    )
  );
