-- Run once in Supabase SQL Editor when upgrading from the first prototype.
-- If a LINE user has multiple old round predictions, decide which row to retain first.
alter table public.predictions drop constraint if exists predictions_line_user_id_round_key;
create unique index if not exists predictions_one_per_line_user on public.predictions(line_user_id);
