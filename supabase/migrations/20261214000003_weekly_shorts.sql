-- 매주 숏츠(/admin '숏츠' 탭). 관리자 컴퓨터의 scripts/weekly.mjs(mukpick_shorts) 가 매주 영상을 만들어
-- 비공개 저장소 shorts 에 올리고, 올릴 때 쓸 제목·설명·해시태그를 이 표에 남긴다. 표와 저장소 모두 관리자만.

create table public.weekly_shorts (
  week_start date primary key check (extract(isodow from week_start) = 1),
  video_path text not null check (video_path ~ '^\d{4}-\d{2}-\d{2}\.mp4$'),
  title text not null check (char_length(title) between 1 and 100),
  description text not null check (char_length(description) <= 2000),
  hashtags text not null check (char_length(hashtags) <= 500),
  dishes jsonb not null default '[]' check (jsonb_typeof(dishes) = 'array' and octet_length(dishes::text) <= 4000),
  created_at timestamptz not null default now()
);

alter table public.weekly_shorts enable row level security;
create policy weekly_shorts_admin on public.weekly_shorts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.weekly_shorts from anon;
revoke truncate, references, trigger on public.weekly_shorts from authenticated;

-- 비공개 저장소: mp4 만, 한 파일 50MB 까지(무료 구간 한도)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shorts', 'shorts', false, 52428800, array['video/mp4'])
on conflict (id) do nothing;

create policy shorts_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'shorts' and public.is_admin());
create policy shorts_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'shorts' and public.is_admin());
create policy shorts_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'shorts' and public.is_admin()) with check (bucket_id = 'shorts' and public.is_admin());
create policy shorts_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'shorts' and public.is_admin());
