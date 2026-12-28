begin;
select plan(3);

update ingredients set buy_url = 'https://link.coupang.com/a/x' where name = '대파';
update dishes set kit_url = 'https://link.coupang.com/a/kit' where name = '김치찌개';

set local role anon;
select bump_buy_click((select id from ingredients where name = '대파'), 'quiz');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'quiz');
select bump_buy_click((select id from ingredients where name = '대파'), 'plan');
reset role;

select is((select count from buy_clicks where place = 'quiz'), 1, 'quiz ingredient buy clicks are counted');
select is((select count from kit_clicks where place = 'quiz'), 1, 'quiz meal kit clicks are counted');
select is((select count from buy_clicks where place = 'plan'), 1, 'older places still work');

select * from finish();
rollback;
