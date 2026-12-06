begin;
select plan(8);
select has_table('public', 'catalog_meta', 'catalog_meta exists');
select is((select count(*) from catalog_meta)::int, 1, 'one catalog_meta row');
select has_table('public', 'custom_ingredient_stats', 'custom stats table exists');
select has_index('public', 'dish_ingredients', 'dish_ingredients_ingredient_id_idx', 'ingredient lookup index');

insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'c@test.local');
select throws_ok(
  $$insert into fridge_items (user_id, name_snapshot) values ('33333333-3333-3333-3333-333333333333', 'x')$$,
  '23514', null, 'fridge item needs ingredient or custom name');
select throws_ok(
  $$insert into fridge_items (user_id, custom_name, name_snapshot) values ('33333333-3333-3333-3333-333333333333', '가나다라마바사아자차카타파', 'x')$$,
  '23514', null, 'custom name max 12 chars');
delete from auth.users where id = '33333333-3333-3333-3333-333333333333';
select is((select count(*) from profiles where id = '33333333-3333-3333-3333-333333333333')::int, 0, 'profile deleted with user');
select is((select count(*) from day_themes)::int, 7, 'seeded day themes');
select * from finish();
rollback;
