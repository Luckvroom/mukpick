begin;
select plan(12);

-- 두 사용자 (profiles 는 트리거가 만든다)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.local');
insert into fridge_items (user_id, ingredient_id, name_snapshot)
  select '22222222-2222-2222-2222-222222222222', id, name from ingredients where name = '달걀';
create temp table v0 as select version from catalog_meta;
grant select on v0 to authenticated;

select is((select count(*) from profiles)::int, 2, 'profiles created by trigger');

-- 사용자 A
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*) from fridge_items)::int, 0, 'A cannot read B fridge');
select throws_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values ('22222222-2222-2222-2222-222222222222', '당면', '당면')$$,
  '42501', null, 'A cannot write B fridge');
select lives_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values ('11111111-1111-1111-1111-111111111111', '당면', '당면')$$,
  'A writes own fridge');
select is((select count(*) from fridge_items)::int, 1, 'A reads own fridge');
select throws_ok($$update profiles set role = 'admin' where id = auth.uid()$$, '42501', null, 'user cannot self-promote');
select lives_ok($$update profiles set nickname = '냉장고지기' where id = auth.uid()$$, 'user renames self');
select is((select count(*) from dishes)::int, 138, 'authenticated reads catalog');
select throws_ok(
  $$insert into dishes (slug, name, category_id, kcal_per_serving) values ('x', 'x', 'korean', 1)$$,
  '42501', null, 'non-admin cannot write catalog');

-- 비회원
reset role;
set local role anon;
select is((select count(*) from ingredients)::int, 85, 'anon reads catalog');

-- 관리자
reset role;
update profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111';
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$update dishes set kcal_per_serving = 351 where name = '김치찌개'$$, 'admin writes catalog');
select ok((select version from catalog_meta) > (select version from v0), 'catalog version bumps');

select * from finish();
rollback;
