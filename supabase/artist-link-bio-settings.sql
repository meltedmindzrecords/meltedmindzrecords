-- Melted Mindz Records: link-in-bio settings (shared by the website and the Artist Portal)
-- ------------------------------------------------------------------
-- RUN THIS FIRST, BEFORE MERGING the link-in-bio editing PRs.
-- Supabase Dashboard -> SQL Editor -> New query -> paste this whole
-- file -> Run. Project: zgjadklledqbldrmyymy (the project the website
-- and the Artist Portal share). Safe to run again.
--
-- What it is: one row per artist holding how their link-in-bio page
-- (links.meltedmindzrecords.com/<slug>) looks — which links show, in
-- what order, and which of the three themes. The link URLs themselves
-- stay on public.artists; this table only styles and orders them.
--   link_order NULL = the default order (Spotify, Apple Music, Amazon
--     Music, YouTube, Instagram, TikTok, X, Facebook, Shop, Website);
--     an empty array = show no links.
--   theme: 'midnight' (default — black page, first button solid molten),
--     'molten' (molten-red page, black buttons/text), 'bone'
--     (off-white #F2EFE8 page, black buttons/text).
--
-- Who can edit: BOTH the label (in /admin) and the artist (in the
-- Artist Portal) edit the same row. Conflict rule: last write wins
-- (updated_at). The label resets to the default by DELETING the row;
-- no row is the same as the default.
--
-- The Artist Portal PR references this same file; it does not duplicate it.
-- ------------------------------------------------------------------

create table if not exists public.artist_link_bio_settings (
  artist_id bigint primary key references public.artists(id) on delete cascade,
  link_order text[],
  theme text not null default 'midnight'
    check (theme in ('midnight', 'molten', 'bone')),
  updated_at timestamptz not null default now(),
  updated_by text not null default 'label'
    check (updated_by in ('artist', 'label'))
);

comment on table public.artist_link_bio_settings is
  'How an artist''s link-in-bio page looks: which links show, in what order, and which theme. One row per artist; no row (or link_order NULL) is the default. Edited by the label in /admin and by the artist in the Artist Portal; last write wins.';

-- Keep updated_at current on every edit (reuses the website's helper
-- from supabase/cms.sql when it exists; otherwise updated_at is still
-- set by the writers, so this step is optional).
do $$
begin
  if exists (select 1 from pg_proc where proname = 'set_updated_at'
             and pg_function_is_visible(oid)) then
    drop trigger if exists artist_link_bio_settings_updated_at
      on public.artist_link_bio_settings;
    create trigger artist_link_bio_settings_updated_at
      before update on public.artist_link_bio_settings
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- SECURITY
alter table public.artist_link_bio_settings enable row level security;

-- Anyone can read a row: the public link page reads with the anon key.
drop policy if exists "Public can read link bio settings"
  on public.artist_link_bio_settings;
create policy "Public can read link bio settings"
  on public.artist_link_bio_settings
  for select to anon, authenticated using (true);

-- Label admins (the same portal admins who can edit the website in
-- /admin) can write any artist's row. The website's /admin editor
-- writes as the signed-in admin through the browser Supabase client.
drop policy if exists "Label admins can manage link bio settings"
  on public.artist_link_bio_settings;
create policy "Label admins can manage link bio settings"
  on public.artist_link_bio_settings
  for all to authenticated
  using (public.portal_is_admin())
  with check (public.portal_is_admin());

-- Artists can write only their own row (the Artist Portal's
-- user-scoped write path). The portal function may not exist yet when
-- this file first runs — the policy is then skipped with a notice, and
-- re-running this file once the portal migration has landed adds it.
do $$
begin
  if to_regprocedure('public.portal_my_artist_id()') is not null then
    drop policy if exists "Artists can manage their own link bio settings"
      on public.artist_link_bio_settings;
    create policy "Artists can manage their own link bio settings"
      on public.artist_link_bio_settings
      for all to authenticated
      using (artist_id = public.portal_my_artist_id())
      with check (artist_id = public.portal_my_artist_id());
  else
    raise notice 'portal_my_artist_id() not found — artist write policy skipped. Re-run this file after the Artist Portal migration creates it.';
  end if;
end $$;

grant select on public.artist_link_bio_settings to anon, authenticated;
grant insert, update, delete on public.artist_link_bio_settings to authenticated;
