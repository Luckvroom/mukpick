begin;
select plan(5);

select has_column('public', 'ingredients', 'buy_url', 'buy_url column');
select lives_ok($$update ingredients set buy_url = 'https://link.coupang.com/a/abc123' where name = '대파'$$, 'partners link ok');
select throws_ok($$update ingredients set buy_url = 'https://www.coupang.com/vp/products/1' where name = '대파'$$, '23514', null, 'plain coupang link rejected');
select is((select e ->> 'buyUrl' from jsonb_array_elements(get_catalog() -> 'ingredients') e where e ->> 'name' = '대파'),
          'https://link.coupang.com/a/abc123', 'catalog exports buyUrl');
select ok(not exists (select 1 from jsonb_array_elements(get_catalog() -> 'ingredients') e where e ->> 'name' = '양파' and e ? 'buyUrl'),
          'no buyUrl key when null');

select * from finish();
rollback;
