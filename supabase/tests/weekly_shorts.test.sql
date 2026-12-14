begin;
select plan(10);

insert into auth.users (id, email) values
  ('66666666-6666-6666-6666-666666666666', 'user@test.local'),
  ('77777777-7777-7777-7777-777777777777', 'admin@test.local');
update profiles set role = 'admin' where id = '77777777-7777-7777-7777-777777777777';

select ok(exists (select 1 from storage.buckets where id = 'shorts' and not public and allowed_mime_types = array['video/mp4']),
  'shorts bucket is private and mp4 only');

-- 관리자: 표에 쓰고 저장소에 올릴 수 있다
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';
select lives_ok($$ insert into weekly_shorts (week_start, video_path, title, description, hashtags)
  values ('2026-12-14', '2026-12-14.mp4', '제목', '설명', '#태그') $$, 'admin can add a weekly short');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('shorts', '2026-12-14.mp4') $$, 'admin can upload to shorts');
select is((select count(*) from weekly_shorts)::int, 1, 'admin sees the row');
select throws_ok($$ insert into weekly_shorts (week_start, video_path, title, description, hashtags)
  values ('2026-12-15', '2026-12-15.mp4', '제목', '설명', '#태그') $$, '23514', null, 'week_start must be a monday');
select throws_ok($$ insert into weekly_shorts (week_start, video_path, title, description, hashtags)
  values ('2026-12-21', '../x.mp4', '제목', '설명', '#태그') $$, '23514', null, 'video_path must be a plain date file name');

-- 일반 사용자: 보이지도 쓰지도 못한다
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}';
select is((select count(*) from weekly_shorts)::int, 0, 'normal user sees no rows');
select is((select count(*) from storage.objects where bucket_id = 'shorts')::int, 0, 'normal user sees no videos');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('shorts', 'x.mp4') $$, '42501', null, 'normal user cannot upload');

-- 비회원: 표에 아무 권한이 없다
reset role;
set local role anon;
select throws_ok($$ select * from weekly_shorts $$, '42501', null, 'anon cannot read weekly_shorts');

select * from finish();
rollback;
