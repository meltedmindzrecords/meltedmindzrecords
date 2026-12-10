-- Melted Mindz Records: link-in-bio tab branding (artist-controlled)
-- ------------------------------------------------------------------
-- RUN THIS FIRST, BEFORE MERGING the tab-branding PRs.
-- Supabase Dashboard -> SQL Editor -> New query -> paste this whole
-- file -> Run. Project: zgjadklledqbldrmyymy (the project the website
-- and the Artist Portal share). Safe to run again.
--
-- What it is: three new columns on public.artist_link_bio_settings
-- (created by supabase/artist-link-bio-settings.sql) so the ARTIST —
-- not just the Vanity look — brands the tabs (Shop, Tour, Listen,
-- Watch, Signup) on their link page at meltedmindzrecords.com/links/<slug>:
--   tab_font: which font the tabs use. 'great-vibes' (default — the
--     flowing script the Vanity pages use now), 'sans' (clean sans,
--     the site's Inter Tight), 'display' (bold condensed grotesk,
--     the site's Roboto Flex), 'serif' (classic serif, Playfair Display).
--   tab_color: the artist's own brand color for the tab text, as
--     #RRGGBB. NULL = unset, and the page falls back to the theme's
--     colors (white tab text on the photo, as now).
--   hidden_tabs: which of the five tabs to hide. Empty array = show
--     every tab that has something behind it. A tab with no URL or
--     data behind it (Shop with no shop link, Listen with nothing to
--     listen to, Watch with no YouTube link) stays hidden either way
--     — this only ever hides more, never invents a tab.
--
-- Until an artist picks otherwise, pages look exactly as they do now:
-- every column defaults to the current Vanity look, and a missing row
-- (or a row from before this migration) is the same as the default.
--
-- Who can edit: BOTH the label (in /admin) and the artist (in the
-- Artist Portal) edit the same row. Conflict rule: last write wins
-- (updated_at). The label resets to the default by DELETING the row;
-- no row is the same as the default.
--
-- The Artist Portal PR references this same file; it does not duplicate it.
-- ------------------------------------------------------------------

alter table public.artist_link_bio_settings
  add column if not exists tab_font text not null default 'great-vibes'
    check (tab_font in ('great-vibes', 'sans', 'display', 'serif')),
  add column if not exists tab_color text
    check (tab_color is null or tab_color ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists hidden_tabs text[] not null default '{}'
    check (hidden_tabs <@ array['shop', 'tour', 'listen', 'watch', 'signup']::text[]);

comment on table public.artist_link_bio_settings is
  'How an artist''s link-in-bio page looks: which links show, in what order, which theme, and how the tabs are branded (font, color, which tabs show). One row per artist; no row is the default. Edited by the label in /admin and by the artist in the Artist Portal; last write wins.';
