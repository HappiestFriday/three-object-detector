-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Demo setup: no user accounts, the browser (anon key) can read and write these two tables.

create table if not exists public.detections (
  id           uuid primary key default gen_random_uuid(),
  username     text,                                              -- demo login name
  source       text not null check (source in ('image', 'live')),
  model        text not null,                                     -- detector(s) used
  confidence   numeric not null,                                  -- threshold used (0-1)
  object_count int not null,
  counts       jsonb not null default '{}'::jsonb,                -- e.g. {"book": 2, "perfume": 1}
  inference_ms numeric not null,
  created_at   timestamptz not null default now()
);

create table if not exists public.feedback (
  id           uuid primary key default gen_random_uuid(),
  detection_id uuid references public.detections(id) on delete cascade,
  note         text not null,
  created_at   timestamptz not null default now()
);

alter table public.detections enable row level security;
alter table public.feedback   enable row level security;

create policy "demo read detections"   on public.detections for select to anon using (true);
create policy "demo insert detections" on public.detections for insert to anon with check (true);
create policy "demo delete detections" on public.detections for delete to anon using (true);
create policy "demo read feedback"     on public.feedback    for select to anon using (true);
create policy "demo insert feedback"   on public.feedback    for insert to anon with check (true);

grant select, insert, delete on public.detections to anon;
grant select, insert         on public.feedback   to anon;
