begin;
select plan(12);

insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999998', 'kitboss@test.local');
update profiles set role = 'admin' where id = '99999999-9999-9999-9999-999999999998';

select throws_ok($$update dishes set kit_url = 'https://www.coupang.com/vp/products/1' where name = '김치찌개'$$, '23514', null, 'only partners links are stored');
update dishes set kit_url = 'https://link.coupang.com/a/kimchikit' where name = '김치찌개';
update dishes set kit_url = null where name = '된장찌개';

select is((select d->>'kitUrl' from jsonb_array_elements(get_catalog()->'dishes') d where d->>'name' = '김치찌개'), 'https://link.coupang.com/a/kimchikit', 'catalog exports the kit link');
select ok(not (select d ? 'kitUrl' from jsonb_array_elements(get_catalog()->'dishes') d where d->>'name' = '된장찌개'), 'no kitUrl key without a link');

select ok(has_function_privilege('anon', 'public.bump_kit_click(uuid,text)', 'execute'), 'anon can count kit clicks');
select ok(not has_function_privilege('anon', 'public.admin_kit_clicks(int)', 'execute'), 'anon cannot read the kit report');
select ok(not has_function_privilege('anon', 'public.admin_clicks_since()', 'execute'), 'anon cannot read when clicks started');

set local role anon;
select bump_kit_click((select id from dishes where name = '김치찌개'), 'cup');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'cup');
select bump_kit_click((select id from dishes where name = '김치찌개'), 'results');
select bump_kit_click((select id from dishes where name = '된장찌개'), 'cup');
select throws_ok($$select * from kit_clicks$$, '42501', null, 'anon cannot read kit clicks');
select throws_ok($$update dishes set kit_url = null$$, '42501', null, 'anon cannot change kit links');
reset role;

select is((select count from kit_clicks where place = 'cup'), 2, 'same day, place and dish add up');
select is((select count(*) from kit_clicks)::int, 1, 'unknown place and dish without a kit are ignored');

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999998","role":"authenticated"}';
select is((select clicks from admin_kit_clicks(30) where place = 'cup'), 2::bigint, 'admin sees kit clicks');
select is(admin_clicks_since(), (now() at time zone 'Asia/Seoul')::date, 'admin sees when clicks started');
reset role;

select * from finish();
rollback;
