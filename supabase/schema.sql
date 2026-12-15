-- Run this in the Supabase SQL editor, then create your admin user under
-- Authentication -> Users (email + password) and turn public signups OFF.
-- Replace YOUR-USER-UUID with your UID from: select id, email from auth.users;
-- Safe to run again: every statement is idempotent.

create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

grant select on public.site_content to anon;
grant select, insert, update, delete on public.site_content to authenticated;

alter table public.site_content enable row level security;

-- Visitors may read site content; only the designated owner UID may write.
drop policy if exists "public read" on public.site_content;
create policy "public read" on public.site_content
  for select using (true);

drop policy if exists "admin write" on public.site_content;
drop policy if exists "owner write" on public.site_content;
create policy "owner write" on public.site_content
  for all to authenticated
  using (auth.uid() = 'YOUR-USER-UUID')
  with check (auth.uid() = 'YOUR-USER-UUID');

-- Storage bucket "images" (photos + CV PDF) with server-side 10 MB & MIME cap.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images',
  'images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "images public read" on storage.objects;
create policy "images public read" on storage.objects
  for select using (bucket_id = 'images');

drop policy if exists "images admin upload" on storage.objects;
drop policy if exists "images admin update" on storage.objects;
drop policy if exists "images admin delete" on storage.objects;
drop policy if exists "images owner write" on storage.objects;

create policy "images owner write" on storage.objects
  for all to authenticated
  using (bucket_id = 'images' and auth.uid() = 'YOUR-USER-UUID')
  with check (bucket_id = 'images' and auth.uid() = 'YOUR-USER-UUID');
