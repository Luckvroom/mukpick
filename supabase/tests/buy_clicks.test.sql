begin;
select plan(15);

insert into auth.users (id, email) values
  ('88888888-8888-8888-8888-888888888888', 'clicker@test.local'),
  ('99999999-9999-9999-9999-999999999999', 'boss@test.local');
update profiles set role = 'admin' where id = '99999999-9999-9999-9999-999999999999';

select ok(not has_function_privilege('anon', 'public.admin_buy_clicks(int)', 'execute'), 'anon cannot call the admin report at all');
select ok(has_function_privilege('anon', 'public.bump_buy_click(uuid,text)', 'execute'), 'anon can count clicks');

-- 링크가 있는 재료 하나, 없는 재료 하나
update ingredients set buy_url = 'https://link.coupang.com/a/test' where name = '양파';
update ingredients set buy_url = null where name = '대파';

-- 비회원(anon)도 셀 수 있다
set local role anon;
select lives_ok($$select bump_buy_click((select id from ingredients where name = '양파'), 'results')$$, 'anon can bump');
select bump_buy_click((select id from ingredients where name = '양파'), 'results');
select bump_buy_click((select id from ingredients where name = '양파'), 'shopping');
select bump_buy_click((select id from ingredients where name = '대파'), 'results');
select bump_buy_click((select id from ingredients where name = '양파'), 'nowhere');
select bump_buy_click((select id from ingredients where name = '양파'), null);
select bump_buy_click('00000000-0000-0000-0000-000000000000', 'results');
select throws_ok($$select * from buy_clicks$$, '42501', null, 'anon cannot read the table');
select throws_ok($$select * from admin_buy_clicks(30)$$, '42501', null, 'anon cannot call the admin report');
reset role;

select is((select count from buy_clicks where ingredient_id = (select id from ingredients where name = '양파') and place = 'results'), 2, 'same day, place and ingredient add up');
select is((select count from buy_clicks where place = 'shopping'), 1, 'each place counted apart');
select is((select count(*) from buy_clicks where ingredient_id = (select id from ingredients where name = '대파'))::int, 0, 'ingredient without a link is not counted');
select is((select count(*) from buy_clicks)::int, 2, 'unknown place, null place and unknown ingredient are ignored');

-- 180일 넘은 줄은 다음 클릭 때 지워진다
insert into buy_clicks (day, ingredient_id, place, count)
  values ((now() at time zone 'Asia/Seoul')::date - 200, (select id from ingredients where name = '양파'), 'dish', 5);
select bump_buy_click((select id from ingredients where name = '양파'), 'dish');
select is((select count(*) from buy_clicks where day < (now() at time zone 'Asia/Seoul')::date - 180)::int, 0, 'rows older than 180 days are pruned');

-- 일반 사용자는 읽지도 쓰지도 못한다
set local role authenticated;
set local request.jwt.claims = '{"sub":"88888888-8888-8888-8888-888888888888","role":"authenticated"}';
select is((select count(*) from buy_clicks)::int, 0, 'normal user reads nothing');
select is((select count(*) from admin_buy_clicks(30))::int, 0, 'normal user gets an empty report');
select throws_ok($$update buy_clicks set count = 99$$, '42501', null, 'normal user cannot write directly');
reset role;

-- 관리자는 기간 합계를 본다
set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}';
select results_eq(
  $$select place, clicks from admin_buy_clicks(30) order by place$$,
  $$values ('dish'::text, 1::bigint), ('results', 2), ('shopping', 1)$$,
  'admin sees totals per place');
select is((select count(*) from admin_buy_clicks(7))::int, 3, 'today is inside a 7 day window');
reset role;

select * from finish();
rollback;
