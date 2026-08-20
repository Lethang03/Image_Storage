create extension if not exists vector with schema extensions;
create table if not exists public.photos (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, storage_path text not null, thumbnail_path text, relative_path text, folder_path text,
 media_type text not null default 'image' check(media_type in('image','video')), captured_at timestamptz,
 favorite boolean not null default false, ai_description text, ai_tags text[] not null default '{}', embedding extensions.vector(1536),
 size_bytes bigint, latitude double precision, longitude double precision, signature text, people text[] not null default '{}',
 deleted_at timestamptz, created_at timestamptz not null default now()
);
alter table public.photos add column if not exists thumbnail_path text;
alter table public.photos add column if not exists relative_path text;
alter table public.photos add column if not exists folder_path text;
alter table public.photos add column if not exists latitude double precision;
alter table public.photos add column if not exists longitude double precision;
alter table public.photos add column if not exists signature text;
alter table public.photos add column if not exists people text[] not null default '{}';
alter table public.photos add column if not exists deleted_at timestamptz;
create index if not exists photos_user_signature_idx on public.photos(user_id,signature);
create index if not exists photos_user_deleted_idx on public.photos(user_id,deleted_at);
create table if not exists public.albums(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,name text not null,emoji text not null default '✨',locked boolean not null default false,pin_hash text,pin_salt text,created_at timestamptz not null default now());
create table if not exists public.album_photos(album_id uuid not null references public.albums(id) on delete cascade,photo_id uuid not null references public.photos(id) on delete cascade,primary key(album_id,photo_id));
create table if not exists public.shares(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,album_id uuid references public.albums(id) on delete cascade,token text unique not null,expires_at timestamptz not null,created_at timestamptz not null default now());
alter table public.photos enable row level security; alter table public.albums enable row level security; alter table public.album_photos enable row level security; alter table public.shares enable row level security;
drop policy if exists photos_owner_all on public.photos;create policy photos_owner_all on public.photos for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists albums_owner_all on public.albums;create policy albums_owner_all on public.albums for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists album_photos_owner_all on public.album_photos;create policy album_photos_owner_all on public.album_photos for all using(exists(select 1 from public.albums a where a.id=album_id and a.user_id=auth.uid())) with check(exists(select 1 from public.albums a where a.id=album_id and a.user_id=auth.uid()));
drop policy if exists shares_owner_all on public.shares;create policy shares_owner_all on public.shares for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
insert into storage.buckets(id,name,public) values('memories','memories',false) on conflict(id) do nothing;
drop policy if exists memory_upload on storage.objects;create policy memory_upload on storage.objects for insert to authenticated with check(bucket_id='memories' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists memory_read on storage.objects;create policy memory_read on storage.objects for select to authenticated using(bucket_id='memories' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists memory_delete on storage.objects;create policy memory_delete on storage.objects for delete to authenticated using(bucket_id='memories' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.match_photos(query_embedding extensions.vector(1536),match_threshold float default .45,match_count int default 30) returns table(id uuid,name text,storage_path text,ai_description text,ai_tags text[],similarity float) language sql stable security invoker as $$select p.id,p.name,p.storage_path,p.ai_description,p.ai_tags,1-(p.embedding<=>query_embedding) similarity from public.photos p where p.user_id=auth.uid() and p.deleted_at is null and p.embedding is not null and 1-(p.embedding<=>query_embedding)>match_threshold order by p.embedding<=>query_embedding limit match_count$$;
-- Optional scheduled cleanup: enable pg_cron and run daily if your Supabase plan supports it.
-- select cron.schedule('purge-memoryvault-trash','0 3 * * *',$$delete from public.photos where deleted_at < now()-interval '30 days'$$);


-- MemoryVault V3 account/profile + searchable OCR metadata
alter table public.photos add column if not exists ocr_text text;
alter table public.photos add column if not exists width integer;
alter table public.photos add column if not exists height integer;
alter table public.photos add column if not exists duration_seconds double precision;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_name text,
  platform text,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.devices enable row level security;

drop policy if exists profiles_owner_all on public.profiles;
create policy profiles_owner_all on public.profiles for all using(auth.uid()=id) with check(auth.uid()=id);

drop policy if exists preferences_owner_all on public.user_preferences;
create policy preferences_owner_all on public.user_preferences for all using(auth.uid()=user_id) with check(auth.uid()=user_id);

drop policy if exists devices_owner_all on public.devices;
create policy devices_owner_all on public.devices for all using(auth.uid()=user_id) with check(auth.uid()=user_id);

create index if not exists photos_user_created_idx on public.photos(user_id, created_at desc);
create index if not exists photos_user_captured_idx on public.photos(user_id, captured_at desc);
create index if not exists photos_ocr_fts_idx on public.photos using gin(to_tsvector('simple', coalesce(ocr_text,'')));
