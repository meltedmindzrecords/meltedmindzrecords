-- Melted Mindz Records: legacy artists
-- Run in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Adds the flag the website admin's "Legacy artist" toggle writes.
-- Safe to run again.
alter table public.artists
  add column if not exists is_legacy boolean not null default false;
