begin;
select plan(7);

insert into auth.users (id, email) values
  ('66666666-6666-6666-6666-666666666666', 'user@test.local'),
  ('77777777-7777-7777-7777-777777777777', 'admin@test.local');
update profiles set role = 'admin' where id = '77777777-7777-7777-7777-777777777777';

-- 관리자: 아무 요일이나 하루 한 편, 저장소 daily/ 아래에 올릴 수 있다
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';
select lives_ok($$ insert into daily_shorts (day, video_path, dish_name, dish_slug, title, description, hashtags)
  values ('2026-12-23', 'daily/2026-12-23.mp4', '연근조림', '연근조림', '제목', '설명', '#태그') $$, 'admin can add a daily short on any weekday');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('shorts', 'daily/2026-12-23.mp4') $$, 'admin can upload under daily/');
select throws_ok($$ insert into daily_shorts (day, video_path, dish_name, dish_slug, title, description, hashtags)
  values ('2026-12-23', 'daily/2026-12-23.mp4', '김치찌개', '김치찌개', '제목', '설명', '#태그') $$, '23505', null, 'one short per day');
select throws_ok($$ insert into daily_shorts (day, video_path, dish_name, dish_slug, title, description, hashtags)
  values ('2026-12-24', '../x.mp4', '김치찌개', '김치찌개', '제목', '설명', '#태그') $$, '23514', null, 'video_path must be daily/date.mp4');

-- 일반 사용자: 보이지도 쓰지도 못한다
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
select is((select count(*) from daily_shorts)::int, 0, 'normal user sees no rows');
select throws_ok($$ insert into daily_shorts (day, video_path, dish_name, dish_slug, title, description, hashtags)
  values ('2026-12-25', 'daily/2026-12-25.mp4', '김치찌개', '김치찌개', '제목', '설명', '#태그') $$, '42501', null, 'normal user cannot add');

-- 비회원: 표에 아무 권한이 없다
reset role;
set local role anon;
select throws_ok($$ select * from daily_shorts $$, '42501', null, 'anon cannot read daily_shorts');

select * from finish();
rollback;
