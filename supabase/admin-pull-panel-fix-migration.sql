-- Melted Mindz Records: Artist Tools pull panel fix (views)
-- ------------------------------------------------------------------
-- RUN THIS BEFORE MERGING the admin pull-panel fix PR.
--   Supabase project: zgjadklledqbldrmyymy (shared Artist Portal + website)
--   Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
--
-- Why: the release-covers migration recreated portal_public_releases
-- from the original sync definition. That (a) dropped the
-- pulled-row exclusion, so a pulled release could show on the main
-- site from BOTH the Admin copy and the public fallback, and
-- (b) never added the published-cover coalesce to
-- portal_pull_releases, so pulling a release with uploaded artwork
-- copied no cover into Admin. This file restores both, together:
--   portal_pull_releases   = Approved/Scheduled/Live, dated, visible
--                            artist, cover = pasted link OR published
--                            public copy. Includes already-pulled rows
--                            so Admin always lists them with state.
--   portal_public_releases = same, EXCLUDING pulled releases (Admin
--                            copy is the single copy the site serves).
-- Idempotent, deletes nothing, changes no release content.

alter table public.portal_releases
  add column if not exists public_cover_url text;

create or replace view public.portal_pull_releases
with (security_invoker = false, security_barrier = true) as
select
  pr.id,
  (
    coalesce(
      nullif(
        trim(both '-' from regexp_replace(lower(coalesce(pr.title::text, '')), '[^a-z0-9]+', '-', 'g')),
        ''
      ),
      'release'
    )
    || '-' || pr.id::text
  ) as slug,
  pr.title::text as title,
  a.name::text as artist,
  pr.artist_id,
  a.slug::text as artist_slug,
  coalesce(nullif(trim(pr.release_type::text), ''), 'Single') as type,
  pr.status::text as status,
  to_char(pr.release_date, 'YYYY-MM-DD') as release_date,
  null::text as release_time,
  coalesce(pr.cover_url::text, pr.public_cover_url::text) as cover_url,
  pr.spotify_url::text as spotify_url,
  pr.apple_music_url::text as apple_music_url,
  pr.youtube_url::text as youtube_url
from public.portal_releases pr
join public.artists a
  on a.id = pr.artist_id
where pr.status::text in ('Approved', 'Scheduled', 'Live')
  and pr.release_date is not null
  and a.visible is true;

comment on view public.portal_pull_releases is
  'Admin pull source: Approved/Scheduled/Live, dated, visible-artist portal releases, public fields only, cover coalesced to published public copy. Includes already-pulled rows. Never add private portal fields.';

revoke all on public.portal_pull_releases from public;
revoke all on public.portal_pull_releases from anon, authenticated;
grant select on public.portal_pull_releases to authenticated;

create or replace view public.portal_public_releases
with (security_invoker = false, security_barrier = true) as
select
  p.id,
  p.slug,
  p.title,
  p.artist,
  p.artist_id,
  p.artist_slug,
  p.type,
  p.status,
  p.release_date,
  p.release_time,
  p.cover_url,
  null::text as description,
  null::text as short_description,
  null::text as about,
  null::text as link_url,
  p.spotify_url,
  p.apple_music_url,
  p.youtube_url,
  null::text as presave_url,
  null::text as presave_spotify_url,
  null::text as presave_apple_music_url,
  false as featured,
  true as visible,
  100 as sort_order
from public.portal_pull_releases p
where not exists (
  select 1 from public.releases r where r.portal_release_id = p.id
);

comment on view public.portal_public_releases is
  'Public fallback for portal releases not yet pulled into Website Admin; cover coalesced to published public copy. Pulled releases are served from public.releases only. Never add private portal fields.';

revoke all on public.portal_public_releases from public;
revoke all on public.portal_public_releases from anon, authenticated;
grant select on public.portal_public_releases to anon, authenticated;

-- Verification (read-only):
--   select count(*) from public.portal_pull_releases;    -- incl. pulled
--   select count(*) from public.portal_public_releases;  -- unpulled only
