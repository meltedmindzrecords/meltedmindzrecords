-- Melted Mindz Records: portal -> website release sync (public view)
-- ------------------------------------------------------------------
-- RUN THIS BEFORE MERGING the website PR that reads this view.
--   Supabase project: zgjadklledqbldrmyymy (shared with the Artist Portal)
--   Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
--
-- Migration-before-merge rule stands even though this one degrades
-- gracefully: if the code merged first the site would NOT break (the
-- website treats a missing view as "no portal releases" and behaves
-- exactly as it does today), it just would not show portal releases
-- until this file is run. Run it first anyway.
--
-- Safe to run again (idempotent): CREATE OR REPLACE VIEW + re-asserted
-- grants. It creates no tables and changes no existing data.
--
-- What this exposes, and nothing else:
--   Portal releases (public.portal_releases) that are Approved,
--   Scheduled, or Live, have a release_date, and belong to a visible
--   artist (public.artists.visible IS TRUE), reshaped to the website's
--   public.releases column shape so the site can merge both sources.
--
--   * Approved-but-undated releases are held back until they are dated
--     or scheduled: an undated row would render as "Out now", which
--     would be untrue.
--   * Every other status stays private -- e.g. a release still
--     "In review" (or Submitted / Changes requested) never appears.
--   * Private portal fields are never selected: notes, pitch_notes,
--     admin_note, lyrics, submitted_by, artwork_path, upc, other_links,
--     splits, and any money fields do not leave the portal tables.
--     Artwork only appears via the public cover_url; when that is null
--     (artwork held in the private artwork_path) the website falls
--     back to its default cover image.
--   * slug is deterministic and stable: slugified title + '-' + the
--     portal release id, so it is unique even when two releases share
--     a title, and it does not change unless the title does.
--
-- Security shape (deliberate):
--   security_invoker = false  -> the view runs with its owner's rights,
--     so anon can read these approved rows without any grant or RLS
--     policy opening up portal_releases / artists themselves.
--   security_barrier = true   -> the WHERE gate below cannot be
--     bypassed by leaky user-supplied functions in a query.
--   SELECT is granted to anon + authenticated only; PUBLIC is revoked.
--   No insert/update/delete is granted to anyone through this view.

create or replace view public.portal_public_releases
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
  pr.cover_url::text as cover_url,
  null::text as description,
  null::text as short_description,
  null::text as about,
  null::text as link_url,
  pr.spotify_url::text as spotify_url,
  pr.apple_music_url::text as apple_music_url,
  pr.youtube_url::text as youtube_url,
  null::text as presave_url,
  null::text as presave_spotify_url,
  null::text as presave_apple_music_url,
  false as featured,
  true as visible,
  100 as sort_order
from public.portal_releases pr
join public.artists a
  on a.id = pr.artist_id
where pr.status::text in ('Approved', 'Scheduled', 'Live')
  and pr.release_date is not null
  and a.visible is true;

comment on view public.portal_public_releases is
  'Public, website-shaped portal releases: Approved/Scheduled/Live, dated, visible artist only. '
  'Read by the Melted Mindz website (src/lib/content.ts fetchPortalReleases) and merged with public.releases, CMS rows winning duplicates. '
  'Never add private portal fields (notes/pitch_notes/admin_note/lyrics/submitted_by/artwork_path/upc/other_links/splits/money) to this view.';

revoke all on public.portal_public_releases from public;
revoke all on public.portal_public_releases from anon, authenticated;
grant select on public.portal_public_releases to anon, authenticated;

-- Verification (optional, read-only -- uncomment and run separately):
--   select id, slug, title, artist, status, release_date
--     from public.portal_public_releases order by release_date desc;
--   -- A release still 'In review' in the portal must NOT appear above.
--   -- An Approved release with no release_date must NOT appear either;
--   -- give it a date (or schedule it) and it appears on the next read.
