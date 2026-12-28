begin;
select plan(2);

update ingredients set buy_url = 'https://link.coupang.com/a/x' where name = '버터';

set local role anon;
select bump_buy_click((select id from ingredients where name = '버터'), 'swap');
select bump_buy_click((select id from ingredients where name = '버터'), 'vote');
reset role;

select is((select count from buy_clicks where place = 'swap'), 1, 'swap page buy clicks are counted');
select is((select count from buy_clicks where place = 'vote'), 1, 'older places still work');

select * from finish();
rollback;
