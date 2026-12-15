begin;
select plan(3);

update ingredients set buy_url = 'https://link.coupang.com/a/test' where name = '양파';
update dishes set kit_url = 'https://link.coupang.com/a/kit' where name = '김치찌개';

set local role anon;
select bump_buy_click((select id from ingredients where name = '양파'), 'plan');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'plan');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'nowhere');
reset role;

select is((select count from buy_clicks where place = 'plan'), 1, 'week plan page ingredient clicks are counted');
select is((select count from kit_clicks where place = 'plan'), 1, 'week plan page kit clicks are counted');
select is((select count(*) from kit_clicks)::int, 1, 'unknown places are still ignored');

select * from finish();
rollback;
