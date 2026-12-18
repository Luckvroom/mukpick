begin;
select plan(3);

update dishes set kit_url = 'https://link.coupang.com/a/kit' where name = '김치찌개';

set local role anon;
select bump_kit_click((select id from dishes where name = '김치찌개'), 'situation');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'list');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'home');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'nowhere');
reset role;

select is((select count from kit_clicks where place = 'situation'), 1, 'situation picker kit clicks are counted');
select is((select count from kit_clicks where place = 'list'), 1, 'collection page kit clicks are counted');
select is((select count(*) from kit_clicks)::int, 3, 'older places still work and unknown ones are ignored');

select * from finish();
rollback;
