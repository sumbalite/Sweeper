-- Sweepr schema for Supabase. Run in the SQL Editor (Dashboard -> SQL Editor -> New query).
-- Designed for instant community participation (no mandatory email wall for hackathon judges).
create extension if not exists "pgcrypto";

create table if not exists profiles (
  id text primary key,
  display_name text not null default '',
  points int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists spots (
  id text primary key,
  reporter_id text not null,
  reporter_name text not null default '',
  title text not null,
  lat double precision not null,
  lng double precision not null,
  photo_url text not null default '',
  waste_types text[] not null default '{}',
  severity text not null check (severity in ('low','medium','high')),
  est_kg numeric not null default 0,
  status text not null default 'open' check (status in ('open','scheduled','cleaned')),
  recurrences int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id text primary key,
  spot_id text not null references spots(id) on delete cascade,
  organizer_id text not null,
  organizer_name text not null default '',
  starts_at timestamptz not null,
  description text not null default '',
  needed_items text[] not null default '{}',
  max_people int not null default 10,
  cleanup_id text,
  created_at timestamptz not null default now()
);

create table if not exists event_participants (
  event_id text not null references events(id) on delete cascade,
  user_id text not null,
  user_name text not null default '',
  checked_in_at timestamptz,
  primary key (event_id, user_id)
);

create table if not exists event_comments (
  id text primary key,
  event_id text not null references events(id) on delete cascade,
  user_id text not null,
  user_name text not null default '',
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists cleanups (
  id text primary key,
  event_id text not null references events(id) on delete cascade,
  spot_id text not null references spots(id) on delete cascade,
  before_photo text not null default '',
  after_photo text not null default '',
  verified boolean not null default false,
  confidence numeric not null default 0,
  collected_kg numeric not null default 0,
  breakdown jsonb not null default '{}',
  recyclable_ratio numeric not null default 0,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security with public community policies
alter table profiles enable row level security;
alter table spots enable row level security;
alter table events enable row level security;
alter table event_participants enable row level security;
alter table event_comments enable row level security;
alter table cleanups enable row level security;

create policy "public read profiles" on profiles for select using (true);
create policy "public upsert profiles" on profiles for insert with check (true);
create policy "public update profiles" on profiles for update using (true);

create policy "public read spots" on spots for select using (true);
create policy "public insert spots" on spots for insert with check (true);
create policy "public update spots" on spots for update using (true);
create policy "public delete spots" on spots for delete using (true);

create policy "public read events" on events for select using (true);
create policy "public insert events" on events for insert with check (true);
create policy "public update events" on events for update using (true);
create policy "public delete events" on events for delete using (true);

create policy "public read participants" on event_participants for select using (true);
create policy "public insert participants" on event_participants for insert with check (true);
create policy "public update participants" on event_participants for update using (true);
create policy "public delete participants" on event_participants for delete using (true);

create policy "public read comments" on event_comments for select using (true);
create policy "public insert comments" on event_comments for insert with check (true);
create policy "public delete comments" on event_comments for delete using (true);

create policy "public read cleanups" on cleanups for select using (true);
create policy "public insert cleanups" on cleanups for insert with check (true);
create policy "public update cleanups" on cleanups for update using (true) with check (true);
create policy "public delete cleanups" on cleanups for delete using (true);

-- Optional Storage bucket for photos (run in SQL editor or create in Storage UI):
-- insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict do nothing;
