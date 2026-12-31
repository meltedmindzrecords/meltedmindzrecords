-- Melted Mindz Records: Admin deletes stick (tombstones) + feat. dedupe
-- ------------------------------------------------------------------
-- RUN THIS BEFORE MERGING the delete-sticks PR.
--   Supabase project: zgjadklledqbldrmyymy (shared Artist Portal + website)
--   Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
--
-- Why (Theodore, Dec 31 2026): "Drown" by Okay Boomhauer duplicated,
-- he deleted the copy he did not need in Admin, and it would not go
-- away. Two causes, both fixed here:
--   1. Deleting a pulled CMS copy removed the only thing excluding
--      that portal release from the public fallback view, so the main
--      site re-served it -- and "Pull all" would re-import it.
--      Now an Admin delete tombstones the portal release
--      (portal_release_suppressions): the fallback excludes it and
--      pull skips it, until Theodore restores it in Admin.
--   2. Hand-made "Drown" vs portal "Drown (feat. Gutzombie)" failed
--      the title+artist+date match, so pull created a second copy.
--      Title matching now strips featuring credits (base title +
--      artist + date must still match exactly).
-- Idempotent, deletes nothing, changes no existing release content.
-- Existing duplicates: after this + the PR merge, delete the unwanted
-- copy once in Admin and it stays gone.

-- 1. Tombstones ------------------------------------------------------
create table if not exists public.portal_release_suppressions (
  portal_release_id bigint primary key,
  title text,
  artist text,
  suppressed_at timestamptz not null default now()
);

comment on table public.portal_release_suppressions is
  'Artist Tools releases Theodore deleted in Website Admin. Excluded from the public fallback and skipped by pull until restored in Admin.';

alter table public.portal_release_suppressions enable row level security;
revoke all on public.portal_release_suppressions from public, anon;
grant select, insert, update, delete
  on public.portal_release_suppressions to authenticated;

drop policy if exists "admins manage portal release suppressions"
  on public.portal_release_suppressions;
create policy "admins manage portal release suppressions"
  on public.portal_release_suppressions
  for all to authenticated
  using (public.portal_is_admin())
  with check (public.portal_is_admin());

-- 2. Title key: strip featuring credits, then normalise --------------
create or replace function public.normalise_release_title(p_title text)
returns text
language sql
immutable
as $$
  select trim(
    regexp_replace(
      lower(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(
                coalesce(p_title, ''),
                '\(\s*(feat\.?|ft\.?|featuring)\y[^)]*\)', ' ', 'gi'
              ),
              '\[\s*(feat\.?|ft\.?|featuring)\y[^\]]*\]', ' ', 'gi'
            ),
            '\s[-–—]\s*(feat\.?|ft\.?|featuring)\y.*$', ' ', 'i'
          ),
          '\s+(feat\.?|ft\.?|featuring)\s+.*$', ' ', 'i'
        )
      ),
      '[^a-z0-9]+', ' ', 'g'
    )
  )
$$;

comment on function public.normalise_release_title(text) is
  'Duplicate-detection title key: featuring credits stripped, punctuation/case normalised. Base title must still match.';

-- 3. Views: pull view gains `suppressed`; fallback excludes tombstones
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
  pr.youtube_url::text as youtube_url,
  exists (
    select 1 from public.portal_release_suppressions s
    where s.portal_release_id = pr.id
  ) as suppressed
from public.portal_releases pr
join public.artists a
  on a.id = pr.artist_id
where pr.status::text in ('Approved', 'Scheduled', 'Live')
  and pr.release_date is not null
  and a.visible is true;

comment on view public.portal_pull_releases is
  'Admin pull source: Approved/Scheduled/Live, dated, visible-artist portal releases, public fields only, cover coalesced, suppressed flag for Admin-deleted tombstones. Never add private portal fields.';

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
where not p.suppressed
  and not exists (
    select 1 from public.releases r where r.portal_release_id = p.id
  );

comment on view public.portal_public_releases is
  'Public fallback for portal releases not yet pulled into Website Admin and not deleted/tombstoned in Admin. Pulled releases are served from public.releases only. Never add private portal fields.';

revoke all on public.portal_public_releases from public;
revoke all on public.portal_public_releases from anon, authenticated;
grant select on public.portal_public_releases to anon, authenticated;

-- 4. Tombstone / restore RPCs (admin-only) ---------------------------
create or replace function public.admin_suppress_portal_release(
  p_portal_release_id bigint,
  p_title text default null,
  p_artist text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.portal_is_admin() then
    raise exception 'Only admins can remove releases from the website';
  end if;
  insert into public.portal_release_suppressions
    (portal_release_id, title, artist)
  values (p_portal_release_id, p_title, p_artist)
  on conflict (portal_release_id) do update
    set title = coalesce(excluded.title, portal_release_suppressions.title),
        artist = coalesce(excluded.artist, portal_release_suppressions.artist),
        suppressed_at = now();
end;
$$;

revoke execute on function public.admin_suppress_portal_release(bigint, text, text)
  from public, anon;
grant execute on function public.admin_suppress_portal_release(bigint, text, text)
  to authenticated;

create or replace function public.admin_restore_portal_release(
  p_portal_release_id bigint
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.portal_is_admin() then
    raise exception 'Only admins can restore releases to the website';
  end if;
  delete from public.portal_release_suppressions
  where portal_release_id = p_portal_release_id;
end;
$$;

revoke execute on function public.admin_restore_portal_release(bigint)
  from public, anon;
grant execute on function public.admin_restore_portal_release(bigint)
  to authenticated;

-- 5. Pull RPC: skip tombstones; feat.-variant title matching ---------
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
  v_new_id bigint;
begin
  if not public.portal_is_admin() then
    raise exception 'Only admins can pull releases from Artist Tools';
  end if;

  for p in
    select * from public.portal_pull_releases
    where p_portal_release_id is null or id = p_portal_release_id
    order by release_date, id
  loop
    -- Deleted in Admin = stays deleted. Pull never resurrects a
    -- tombstoned release; restore it in Admin first.
    if p.suppressed then
      v_skipped := v_skipped + 1;
      continue;
    end if;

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
    -- (slug, or title+artist+date with featuring credits stripped,
    -- so "Drown" links to "Drown (feat. Gutzombie)") instead of
    -- duplicating it.
    select * into existing from public.releases
      where portal_release_id = p.id limit 1;
    if not found then
      select * into existing from public.releases
        where portal_release_id is null
          and (
            lower(slug) = lower(p.slug)
            or (
              public.normalise_release_title(title)
                = public.normalise_release_title(p.title)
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
          cover_url = coalesce(p.cover_url, cover_url),
          spotify_url = p.spotify_url,
          apple_music_url = p.apple_music_url,
          youtube_url = p.youtube_url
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
      returning id into v_new_id;
      v_imported := v_imported + 1;
      v_ids := v_ids || v_new_id;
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
--   select * from public.portal_release_suppressions;
--   select public.normalise_release_title('Drown (feat. Gutzombie)');
--   -- expect: drown
