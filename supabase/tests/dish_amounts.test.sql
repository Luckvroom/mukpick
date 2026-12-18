begin;
select plan(5);

select has_column('public', 'dishes', 'amounts', 'dishes have 2-serving amounts');
select ok((select count(*) from public.dishes where amounts is null) = 0, 'every seeded dish has amounts');
select is(
  (select d -> 'amounts' -> 0 from jsonb_array_elements(get_catalog() -> 'dishes') d where d ->> 'name' = '김치찌개'),
  '"김치 300g (2컵)"'::jsonb, 'get_catalog carries amounts');
select throws_ok(
  $$update public.dishes set amounts = '"김치 300g"'::jsonb where name = '김치찌개'$$,
  '23514', null, 'amounts must be an array');

update public.dishes set amounts = null where name = '김치찌개';
select ok(
  (select not (d ? 'amounts') from jsonb_array_elements(get_catalog() -> 'dishes') d where d ->> 'name' = '김치찌개'),
  'no amounts key when empty');

select * from finish();
rollback;
