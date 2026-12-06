begin;
select plan(3);

-- 표가 가득 차면(서로 다른 이름 5,000개) 새 이름은 더 받지 않고, 있던 이름은 계속 센다(무료 DB 용량 보호)
insert into custom_ingredient_stats (name, count) select 'n' || g, 1 from generate_series(1, 5000) g;

set local role anon;
select bump_custom_ingredient('새재료');
select bump_custom_ingredient('n1');
reset role;

select is((select count(*) from custom_ingredient_stats)::int, 5000, 'no new names once full');
select is((select count from custom_ingredient_stats where name = 'n1'), 2, 'existing names still counted');
select is((select count(*) from custom_ingredient_stats where name = '새재료')::int, 0, 'new name ignored');

select * from finish();
rollback;
