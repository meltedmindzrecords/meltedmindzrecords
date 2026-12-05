-- Melted Mindz Records: artist detail page — Atlantic match
-- Run in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Adds the per-artist shop link, website link and the three extra social
-- links the detail page renders (shopping bag, globe, Facebook, X,
-- Amazon Music).
-- The admin save sends every field in the artists editor, so these
-- columns MUST exist before the matching code merges, or artist saves
-- will error. Safe to run again.
alter table public.artists
  add column if not exists shop_url text,
  add column if not exists facebook_url text,
  add column if not exists x_url text,
  add column if not exists amazon_music_url text,
  add column if not exists website_url text;
