begin;
select plan(9);

select is(fnv1a32(''), 2166136261::bigint, 'fnv empty');
select is(fnv1a32('a'), 3826002220::bigint, 'fnv a');
select is(fnv1a32('foobar'), 3214735720::bigint, 'fnv foobar');

create temp table fridge as
  select array_agg(id) ids from ingredients where name in ('김치','돼지고기','두부','대파','양파','달걀','당근');

select is(
  (select array_agg(d.name order by m.ord) from (
     select dish_id, row_number() over () ord from match_dishes((select ids from fridge), array['korean'], 2, 0)) m
   join dishes d on d.id = m.dish_id),
  array['김치찌개','계란말이'], 'ready dishes first, more hits breaks ties');

select is((select count(*) from match_dishes((select ids from fridge), array['korean'], 3, 0))::int, 3, 'limit');
select is(
  (select distinct total from match_dishes((select ids from fridge), array['korean'], 3, 0)),
  (select count(*) from match_dishes((select ids from fridge), array['korean'], 1000, 0)),
  'total ignores paging');
select is(
  (select dish_id from match_dishes((select ids from fridge), array['korean'], 1, 2)),
  (select dish_id from match_dishes((select ids from fridge), array['korean'], 3, 0) offset 2 limit 1),
  'offset');

select is((select count(*) from weekly_plan('{}', '2026-11-30', 's'))::int, 7, 'seven days');
select ok((select (get_catalog() -> 'dishes') is not null and jsonb_array_length(get_catalog() -> 'dishes') = 138), 'catalog json');

select * from finish();
rollback;
