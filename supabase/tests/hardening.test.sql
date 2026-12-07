begin;
select plan(26);

-- 두 사용자와 B 의 데이터
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');
insert into favorites (user_id, dish_id)
  select '22222222-2222-2222-2222-222222222222', id from dishes order by name limit 1;
insert into weekly_picks (user_id, week_start, weekday, dish_id)
  select '22222222-2222-2222-2222-222222222222', date_trunc('week', current_date)::date, 1, id from dishes order by name limit 1;

-- 권한: RLS 가 막지 않는 TRUNCATE 등은 아예 주지 않는다(새 표를 만들고 빠뜨려도 여기서 걸린다)
select is((select count(*) from information_schema.role_table_grants
           where table_schema = 'public' and grantee in ('anon', 'authenticated')
             and privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER'))::int,
          0, 'no truncate/references/trigger grants for api roles');
select is((select count(*) from information_schema.role_table_grants
           where table_schema = 'public' and grantee = 'anon'
             and privilege_type in ('INSERT', 'UPDATE', 'DELETE'))::int,
          0, 'anon has no write grants');
select is((select count(*) from information_schema.role_table_grants
           where table_schema = 'public' and grantee = 'anon'
             and table_name in ('profiles', 'fridge_items', 'favorites', 'weekly_picks', 'custom_ingredient_stats'))::int,
          0, 'anon has no grants on user tables');
select ok((select proconfig @> array['search_path=""'] from pg_proc
           where proname = 'bump_custom_ingredient' and pronamespace = 'public'::regnamespace),
          'bump_custom_ingredient has empty search_path');

-- 사용자 A
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*) from favorites)::int, 0, 'A cannot read B favorites');
select is((select count(*) from weekly_picks)::int, 0, 'A cannot read B weekly picks');
select throws_ok(
  $$insert into favorites (user_id, dish_id) select '22222222-2222-2222-2222-222222222222', id from dishes order by name offset 1 limit 1$$,
  '42501', null, 'A cannot write B favorites');
select throws_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select '22222222-2222-2222-2222-222222222222', date_trunc('week', current_date)::date, 2, id from dishes limit 1$$,
  '42501', null, 'A cannot write B weekly picks');

-- 길이 제한
select throws_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values (auth.uid(), '긴이름', repeat('가', 41))$$,
  '23514', null, 'name_snapshot over 40 chars rejected');
select throws_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot, quantity) values (auth.uid(), '수량', '수량', repeat('1', 21))$$,
  '23514', null, 'quantity over 20 chars rejected');

-- 냉장고는 한 사람당 200개까지
select throws_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) select auth.uid(), 'n' || g, 'n' || g from generate_series(1, 201) g$$,
  '23514', null, '201 fridge items in one statement rejected');
select lives_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) select auth.uid(), 'n' || g, 'n' || g from generate_series(1, 200) g$$,
  '200 fridge items allowed');
select throws_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values (auth.uid(), '하나더', '하나더')$$,
  '23514', null, '201st fridge item rejected');
select lives_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values (auth.uid(), 'n1', 'n1')
    on conflict (user_id, custom_name) do nothing$$,
  'adding an item already in a full fridge still works');
select lives_ok(
  $$insert into fridge_items (user_id, ingredient_id, name_snapshot) select auth.uid(), ingredient_id, 'x' from (
      select null::uuid as ingredient_id where false) s$$,
  'empty insert into a full fridge works');
delete from fridge_items where custom_name = 'n200';
select lives_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values (auth.uid(), '하나더', '하나더')$$,
  'room again after removing one');
select is((select count(*) from fridge_items)::int, 200, 'fridge stays at 200');

-- 주간 선택: 월요일 시작, 최근 1년 안의 주만
select throws_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select auth.uid(), date_trunc('week', current_date)::date + 1, 1, id from dishes limit 1$$,
  '23514', null, 'week_start must be a Monday');
select throws_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select auth.uid(), date_trunc('week', current_date)::date - 378, 1, id from dishes limit 1$$,
  '23514', null, 'week older than a year rejected');
select throws_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select auth.uid(), date_trunc('week', current_date)::date + 28, 1, id from dishes limit 1$$,
  '23514', null, 'week far in the future rejected');
select lives_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select auth.uid(), date_trunc('week', current_date)::date, 1, id from dishes order by name limit 1$$,
  'this week allowed');
select lives_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select auth.uid(), date_trunc('week', current_date)::date, 1, id from dishes order by name offset 1 limit 1
    on conflict (user_id, week_start, weekday) do update set dish_id = excluded.dish_id$$,
  'changing this week''s pick allowed');
select lives_ok(
  $$insert into weekly_picks (user_id, week_start, weekday, dish_id)
    select auth.uid(), date_trunc('week', current_date)::date - 364, 0, id from dishes limit 1$$,
  'a week within the last year allowed');

-- 비회원
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select count(*) from fridge_items$$, '42501', null, 'anon cannot read fridge');
select throws_ok($$select count(*) from profiles$$, '42501', null, 'anon cannot read profiles');
select bump_custom_ingredient('  새재료 ');
reset role;
select is((select count from custom_ingredient_stats where name = '새재료'), 1, 'anon can still bump custom ingredient stats');

select * from finish();
rollback;
