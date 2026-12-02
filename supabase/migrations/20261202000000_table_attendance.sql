create table public.table_attendance (
  reservation_item_id uuid primary key
    references public.reservation_item (reservation_item_id) on delete cascade,
  status text not null
    constraint table_attendance_status_check
    check (status in ('not_arrived', 'partial', 'complete'))
);

alter table public.table_attendance enable row level security;
revoke all on table public.table_attendance from public, anon, authenticated;
