-- Decouple the website admin (/admin) from the Artist Portal.
-- Run in the Supabase SQL Editor on project zgjadklledqbldrmyymy
-- BEFORE merging the matching site code (PR: decouple-site-admin).
-- Safe to re-run: CREATE TABLE IF NOT EXISTS, CREATE OR REPLACE FUNCTION,
-- INSERT ... ON CONFLICT DO NOTHING, DROP POLICY IF EXISTS + CREATE POLICY.
--
-- After this runs, the site admin signs in with Supabase Auth and its admin
-- check is public.site_admins only. Nothing here reads portal_members,
-- portal_is_admin(), or anything else portal-related, and the check works
-- regardless of what state portal_is_admin() is in.

-- 1) Site admins: keyed by email. Only the SECURITY DEFINER function below
--    reads this table, so RLS is enabled with no permissive policies
--    (default deny for anon/authenticated direct access).
create table if not exists public.site_admins (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;

-- 2) The site admin check. True when the signed-in Supabase Auth user's
--    email is in site_admins. Never touches the portal.
create or replace function public.site_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $f$
  select exists (
    select 1 from public.site_admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$f$;

-- 3) Seed: Theodore's working sign-in only. Do NOT add
--    admin@meltedmindzrecords.com (its saved password is wrong/unknown).
insert into public.site_admins (email)
values ('theodorepirkle@meltedmindzrecords.com')
on conflict (email) do nothing;

-- 4) Re-point every site-admin RLS policy from portal_is_admin() to
--    site_is_admin(). (These policies were created by supabase/site-admin.sql;
--    the repo copy is updated to match.)
do $$
declare t text;
begin
  foreach t in array array['artists','releases','team','news'] loop
    execute format('drop policy if exists "Site admins read all %1$s" on public.%1$I', t);
    execute format('create policy "Site admins read all %1$s" on public.%1$I for select to authenticated using (public.site_is_admin())', t);
    execute format('drop policy if exists "Site admins insert %1$s" on public.%1$I', t);
    execute format('create policy "Site admins insert %1$s" on public.%1$I for insert to authenticated with check (public.site_is_admin())', t);
    execute format('drop policy if exists "Site admins update %1$s" on public.%1$I', t);
    execute format('create policy "Site admins update %1$s" on public.%1$I for update to authenticated using (public.site_is_admin()) with check (public.site_is_admin())', t);
    execute format('drop policy if exists "Site admins delete %1$s" on public.%1$I', t);
    execute format('create policy "Site admins delete %1$s" on public.%1$I for delete to authenticated using (public.site_is_admin())', t);
  end loop;
end $$;

-- Storage: site-images bucket writes for site admins only.
drop policy if exists "site images admin insert" on storage.objects;
create policy "site images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'site-images' and public.site_is_admin());
drop policy if exists "site images admin update" on storage.objects;
create policy "site images admin update" on storage.objects for update to authenticated using (bucket_id = 'site-images' and public.site_is_admin()) with check (bucket_id = 'site-images' and public.site_is_admin());
drop policy if exists "site images admin delete" on storage.objects;
create policy "site images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'site-images' and public.site_is_admin());
drop policy if exists "site images admin select" on storage.objects;
create policy "site images admin select" on storage.objects for select to authenticated using (bucket_id = 'site-images' and public.site_is_admin());

-- Site settings.
drop policy if exists "Site admins insert site settings" on public.site_settings;
create policy "Site admins insert site settings" on public.site_settings for insert to authenticated with check (public.site_is_admin());
drop policy if exists "Site admins update site settings" on public.site_settings;
create policy "Site admins update site settings" on public.site_settings for update to authenticated using (public.site_is_admin()) with check (public.site_is_admin());

-- Careers / internship listings.
drop policy if exists "Site admins read all listings" on public.listings;
create policy "Site admins read all listings" on public.listings for select to authenticated using (public.site_is_admin());
drop policy if exists "Site admins insert listings" on public.listings;
create policy "Site admins insert listings" on public.listings for insert to authenticated with check (public.site_is_admin());
drop policy if exists "Site admins update listings" on public.listings;
create policy "Site admins update listings" on public.listings for update to authenticated using (public.site_is_admin()) with check (public.site_is_admin());
drop policy if exists "Site admins delete listings" on public.listings;
create policy "Site admins delete listings" on public.listings for delete to authenticated using (public.site_is_admin());

-- Activity log.
drop policy if exists "Site admins read activity" on public.admin_activity;
create policy "Site admins read activity" on public.admin_activity for select to authenticated using (public.site_is_admin());
drop policy if exists "Site admins add activity" on public.admin_activity;
create policy "Site admins add activity" on public.admin_activity for insert to authenticated
  with check (public.site_is_admin() and user_id = auth.uid());

-- 5) Activity log actor: take the name from the signed-in user's JWT email
--    instead of the portal's portal_members table.
create or replace function public.log_site_change() returns trigger
language plpgsql security definer set search_path = public as $f$
declare
  rec jsonb;
  prev jsonb;
  who text;
  label text;
  changed text[] := '{}';
  act text;
begin
  begin
    if tg_op = 'DELETE' then rec := to_jsonb(old); else rec := to_jsonb(new); end if;
    if tg_op = 'UPDATE' then
      prev := to_jsonb(old);
      if tg_table_name = 'site_settings' then
        select coalesce(array_agg(k order by k), '{}') into changed from (
          select k from jsonb_object_keys(coalesce(new.data, '{}'::jsonb) || coalesce(old.data, '{}'::jsonb)) as k
          where (new.data -> k) is distinct from (old.data -> k)) s;
      else
        select coalesce(array_agg(key order by key), '{}') into changed from jsonb_each(rec) e
          where key not in ('updated_at', 'created_at', 'previous_slugs') and (prev -> key) is distinct from e.value;
      end if;
      if array_length(changed, 1) is null then return null; end if;
      act := case when changed = array['sort_order'] then 'reorder' else 'update' end;
    else
      act := lower(tg_op);
      if tg_op = 'INSERT' then act := 'create'; end if;
    end if;
    who := auth.jwt() ->> 'email';
    label := coalesce(rec ->> 'name', rec ->> 'title', rec ->> 'email', case when tg_table_name = 'site_settings' then 'Site settings' end);
    insert into public.admin_activity (user_id, actor, action, area, item_id, item_label, changes)
    values (auth.uid(), coalesce(who, case when auth.uid() is null then 'database' else 'unknown' end),
            act, tg_table_name, rec ->> 'id', label, changed);
  exception when others then
    raise warning 'activity log skipped: %', sqlerrm;
  end;
  return null;
end $f$;
