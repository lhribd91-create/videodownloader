-- Authorized Video Downloader: registers the tool and adds a log of download CHECKS.
-- No media is ever stored: this table holds request metadata only (no files, no full links).
insert into public.tools(slug, name, sort_order, description) values
 ('authorized-video-downloader', 'Authorized Video Downloader', 13, 'Check a link and download videos you own or may download, straight from the source to your device.')
on conflict (slug) do nothing;

-- Keep the new tool address from being claimed by a CMS page (and reserve the sign-up route too).
alter table public.pages drop constraint if exists pages_slug_reserved;
alter table public.pages add constraint pages_slug_reserved check (slug not in
 ('admin','api','blog','signin','signup','contact','unsubscribe','sitemap','robots','sitemap.xml','robots.txt',
  'youtube-downloader','facebook-downloader','instagram-downloader','tiktok-downloader','twitter-downloader','pinterest-downloader',
  'vimeo-downloader','dailymotion-downloader','reddit-downloader','threads-downloader','linkedin-downloader','video-to-mp3','authorized-video-downloader'));

create table public.download_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references public.profiles(id) on delete set null,
  visitor_hash text,                      -- anonymous, daily-rotating (same as usage_events)
  source_kind text not null,              -- archive | commons | direct | social | blocked_cdn | manifest
  platform text not null,
  host text,                              -- the host the visitor pasted, never the full link
  url_hash text,                          -- sha256 prefix of the link, for spotting repeats without keeping it
  permission text not null check (permission in ('AUTHORIZED','UNVERIFIED','NOT_SUPPORTED')),
  declared boolean not null default false,-- the visitor ticked the ownership/authorization confirmation
  options_offered int not null default 0, -- how many download buttons were shown
  content_type text,
  size_bytes bigint,
  license text
);
create index download_requests_created_idx on public.download_requests(created_at desc);
alter table public.download_requests enable row level security;
-- Only the server (service role) writes. Admins can read and purge. No public access.
create policy download_requests_admin_select on public.download_requests for select to authenticated using (public.is_admin());
create policy download_requests_admin_delete on public.download_requests for delete to authenticated using (public.is_admin());
