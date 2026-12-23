-- 매일 숏츠(/admin '숏츠' 탭). 관리자 컴퓨터의 scripts/daily.mjs(mukpick_shorts) 가 매일 메뉴 하나의 "재료·만드는 법" 영상을
-- 만들어 비공개 저장소 shorts 의 daily/ 아래에 올리고, 올릴 때 쓸 제목·설명·해시태그를 이 표에 남긴다. 관리자만.
-- 저장소(shorts)와 그 권한은 weekly_shorts 때 만든 것을 같이 쓴다.

create table public.daily_shorts (
  day date primary key,
  video_path text not null check (video_path ~ '^daily/\d{4}-\d{2}-\d{2}\.mp4$'),
  dish_name text not null check (char_length(dish_name) between 1 and 100),
  dish_slug text not null check (char_length(dish_slug) between 1 and 200),
  title text not null check (char_length(title) between 1 and 100),
  description text not null check (char_length(description) <= 2000),
  hashtags text not null check (char_length(hashtags) <= 500),
  created_at timestamptz not null default now()
);

alter table public.daily_shorts enable row level security;
create policy daily_shorts_admin on public.daily_shorts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.daily_shorts from anon;
revoke truncate, references, trigger on public.daily_shorts from authenticated;
