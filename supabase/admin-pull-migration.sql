-- Melted Mindz Records: Artist Tools -> Website Admin -> Main Site
-- ------------------------------------------------------------------
-- RUN THIS BEFORE MERGING the admin-pull PR.
--   Supabase project: zgjadklledqbldrmyymy (shared Artist Portal + website)
--   Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
--
-- Flow after this migration + PR:
--   1. Artist Tools approves/schedules a release.
--   2. Website Admin -> Releases -> "Pull from Artist Tools" imports it
--      into the CMS table public.releases (linked by portal_release_id).
--   3. The main site serves that CMS copy: editable, featureable and
--      sortable in Admin like any other release.
--   Until a release is pulled, the existing portal_public_releases
--   fallback keeps it on the main site, so nothing live today breaks.
--   Once pulled, the CMS copy is the ONLY copy the site serves (the
--   public view excludes pulled releases), so Admin unpublish/hide
--   really takes it down. Deleting the CMS copy returns it to the
--   fallback until it is pulled again.
--
-- Field ownership on re-pull (enforced in admin_pull_portal_releases):
--   Portal-owned (refreshed): title, artist, artist_id, artist_slug,
--     type, release_date, cover_url (only when Artist Tools has a
--     public cover; a missing portal cover never wipes an Admin cover),
--     spotify_url, apple_music_url, youtube_url, portal_status.
--   Admin-owned (preserved): slug, description, short_description,
--     about, link_url, presave links, release_time, publish_at,
--     featured, sort_order, visible.
-- Re-pull updates the same CMS row (portal_release_id unique) -- it
-- never duplicates. An existing unlinked CMS row matching by slug or
-- title+artist+date is linked instead of duplicated.
--
-- Security: the pull RPC is SECURITY DEFINER but refuses anyone who is
-- not a site/portal admin (public.portal_is_admin()). It reads only
-- the narrow portal_pull_releases view (Approved/Scheduled/Live, dated,
-- visible artist; public fields only -- never notes, lyrics, splits,
-- money or UPC). Submitted / In review / Changes requested releases
-- cannot be pulled. No secret keys are involved.
--
-- Idempotent: safe to re-run. Deletes nothing, rewrites no existing
-- release content.

-- 1. Link columns on the CMS releases table -------------------------
alter table public.releases add column if not exists portal_release_id bigint;
alter table public.releases add column if not exists portal_status text;
alter table public.releases add column if not exists portal_pulled_at timestamptz;
alter table public.releases add column if not exists portal_snapshot jsonb;
alter table public.releases add column if not exists artist_id bigint references public.artists(id) on delete set null;
alter table public.releases add column if not exists artist_slug text;

create unique index if not exists releases_portal_release_id_unique
  on public.releases (portal_release_id)
  where portal_release_id is not null;

comment on column public.releases.portal_release_id is
  'Artist Tools portal_releases.id this CMS row was pulled from. Null = hand-made CMS release.';
comment on column public.releases.portal_snapshot is
  'Portal-owned fields as of the last pull; Admin compares it to Artist Tools to show "update available".';

-- 2. Admin pull source: same narrow gate as the public view, but
--    includes already-pulled releases so Admin can show their state.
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
  pr.cover_url::text as cover_url,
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
  'Admin pull source: Approved/Scheduled/Live, dated, visible-artist portal releases, public fields only. Read by Website Admin and admin_pull_portal_releases(). Never add private portal fields.';

revoke all on public.portal_pull_releases from public;
revoke all on public.portal_pull_releases from anon, authenticated;
grant select on public.portal_pull_releases to authenticated;

-- 3. Public fallback view: exclude releases already pulled into the
--    CMS, so the Admin copy is the single copy the main site serves
--    (Admin hide/unpublish then really removes it from the site).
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
  'Public fallback for portal releases not yet pulled into Website Admin. Pulled releases are served from public.releases only. Never add private portal fields.';

revoke all on public.portal_public_releases from public;
revoke all on public.portal_public_releases from anon, authenticated;
grant select on public.portal_public_releases to anon, authenticated;

-- 4. The pull itself -------------------------------------------------
create or replace function public.admin_pull_portal_releases(
  p_portal_release_id bigint default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p record;
  existing public.releases%rowtype;
  snap jsonb;
  v_slug text;
  v_imported int := 0;
  v_updated int := 0;
  v_skipped int := 0;
  v_ids bigint[] := '{}';
begin
  if not public.portal_is_admin() then
    raise exception 'Only admins can pull releases from Artist Tools';
  end if;

  for p in
    select * from public.portal_pull_releases
    where p_portal_release_id is null or id = p_portal_release_id
    order by release_date, id
  loop
    snap := jsonb_build_object(
      'title', p.title,
      'artist', p.artist,
      'artist_id', p.artist_id,
      'artist_slug', p.artist_slug,
      'type', p.type,
      'status', p.status,
      'release_date', p.release_date,
      'cover_url', p.cover_url,
      'spotify_url', p.spotify_url,
      'apple_music_url', p.apple_music_url,
      'youtube_url', p.youtube_url
    );

    -- Same row on re-pull; else link a matching hand-made CMS row
    -- (slug, or title+artist+date) instead of duplicating it.
    select * into existing from public.releases
      where portal_release_id = p.id limit 1;
    if not found then
      select * into existing from public.releases
        where portal_release_id is null
          and (
            lower(slug) = lower(p.slug)
            or (
              lower(regexp_replace(coalesce(title, ''), '[^a-zA-Z0-9]+', ' ', 'g'))
                = lower(regexp_replace(coalesce(p.title, ''), '[^a-zA-Z0-9]+', ' ', 'g'))
              and lower(regexp_replace(coalesce(artist, ''), '[^a-zA-Z0-9]+', ' ', 'g'))
                = lower(regexp_replace(coalesce(p.artist, ''), '[^a-zA-Z0-9]+', ' ', 'g'))
              and (
                release_date = p.release_date
                or release_date = to_char(p.release_date::date, 'FMMonth FMDD, YYYY')
              )
            )
          )
        order by id limit 1;
    end if;

    if found then
      if existing.portal_release_id = p.id
         and existing.portal_snapshot is not distinct from snap then
        v_skipped := v_skipped + 1;
      else
        update public.releases set
          portal_release_id = p.id,
          portal_status = p.status,
          portal_pulled_at = now(),
          portal_snapshot = snap,
          title = p.title,
          artist = p.artist,
          artist_id = p.artist_id,
          artist_slug = p.artist_slug,
          type = p.type,
          release_date = p.release_date,
          -- A missing portal cover never wipes cover art set in Admin.
          cover_url = coalesce(p.cover_url, cover_url),
          spotify_url = p.spotify_url,
          apple_music_url = p.apple_music_url,
          youtube_url = p.youtube_url
          -- Admin-owned fields untouched: slug, descriptions, about,
          -- link_url, presave links, release_time, publish_at,
          -- featured, sort_order, visible.
        where id = existing.id;
        v_updated := v_updated + 1;
      end if;
      v_ids := v_ids || existing.id;
    else
      v_slug := p.slug;
      while exists (select 1 from public.releases where lower(slug) = lower(v_slug)) loop
        v_slug := v_slug || '-' || p.id::text;
      end loop;
      insert into public.releases (
        slug, title, artist, artist_id, artist_slug, type, release_date,
        cover_url, spotify_url, apple_music_url, youtube_url,
        featured, sort_order, visible,
        portal_release_id, portal_status, portal_pulled_at, portal_snapshot
      ) values (
        v_slug, p.title, p.artist, p.artist_id, p.artist_slug, p.type,
        p.release_date, p.cover_url, p.spotify_url, p.apple_music_url,
        p.youtube_url, false,
        coalesce((select max(sort_order) from public.releases), 0) + 10,
        true, p.id, p.status, now(), snap
      )
      returning id into existing.id;
      v_imported := v_imported + 1;
      v_ids := v_ids || existing.id;
    end if;
  end loop;

  if p_portal_release_id is not null and v_imported + v_updated + v_skipped = 0 then
    raise exception 'That release is not pullable: it must be Approved, Scheduled or Live, dated, and on a visible artist in Artist Tools.';
  end if;

  return jsonb_build_object(
    'imported', v_imported,
    'updated', v_updated,
    'skipped', v_skipped,
    'cms_ids', to_jsonb(v_ids)
  );
end;
$$;

revoke execute on function public.admin_pull_portal_releases(bigint) from public, anon;
grant execute on function public.admin_pull_portal_releases(bigint) to authenticated;

-- Verification (read-only; safe any time after running):
--   select count(*) from public.portal_pull_releases;
--   select id, title, portal_release_id, portal_status, visible
--     from public.releases where portal_release_id is not null;
