create table public.ticket_attendance (
  reservation_item_id uuid primary key
    references public.reservation_item (reservation_item_id) on delete cascade,
  arrived boolean not null
);

alter table public.ticket_attendance enable row level security;
revoke all on table public.ticket_attendance from public, anon, authenticated;
