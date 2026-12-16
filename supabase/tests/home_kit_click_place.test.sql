begin;
select plan(2);

update dishes set kit_url = 'https://link.coupang.com/a/kit' where name = '김치찌개';

set local role anon;
select bump_kit_click((select id from dishes where name = '김치찌개'), 'home');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'plan');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'nowhere');
reset role;

select is((select count from kit_clicks where place = 'home'), 1, 'home card kit clicks are counted');
select is((select count(*) from kit_clicks)::int, 2, 'other places still work and unknown ones are ignored');

select * from finish();
rollback;
