create extension if not exists pgcrypto;

create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo_url text,
  seed integer generated always as identity,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.round_scores (
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  round smallint not null check (round between 1 and 3),
  score integer not null default 0 check (score >= 0),
  qualified boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (athlete_id, round)
);

create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  line_user_id text not null,
  display_name text not null,
  round smallint not null check (round between 1 and 3),
  athlete_ids uuid[] not null,
  created_at timestamptz not null default now(),
  unique(line_user_id)
);

create table if not exists public.winner_draws (
  id uuid primary key default gen_random_uuid(),
  round smallint not null check (round between 1 and 3),
  winner_line_user_id text not null,
  winner_display_name text not null,
  eligible_count integer not null,
  drawn_by text not null,
  drawn_at timestamptz not null default now()
);

-- API routes use the Supabase service role key on the server only.
-- Do not expose SUPABASE_SERVICE_ROLE_KEY in NEXT_PUBLIC_* variables.
alter table public.athletes enable row level security;
alter table public.round_scores enable row level security;
alter table public.predictions enable row level security;
alter table public.winner_draws enable row level security;

-- Anonymous browser clients may read public athlete and score data only.
create policy "public can read athletes" on public.athletes for select using (true);
create policy "public can read scores" on public.round_scores for select using (true);
-- No public write policies. Writes must go through authenticated server API routes.

-- Enable Realtime for score and athlete updates.
alter publication supabase_realtime add table public.round_scores;
alter publication supabase_realtime add table public.athletes;

-- Optional: add 24 starter records through the Admin screen after deployment.


-- If you already created the earlier prototype schema, run this migration once
-- after ensuring each LINE user has at most one prediction row:
-- alter table public.predictions drop constraint if exists predictions_line_user_id_round_key;
-- create unique index if not exists predictions_one_per_line_user on public.predictions(line_user_id);
