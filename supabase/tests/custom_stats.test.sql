begin;
select plan(6);

insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'c@test.local');

-- 비회원(anon)도 호출할 수 있다
set local role anon;
select lives_ok($$select bump_custom_ingredient('당면')$$, 'anon can bump');
select bump_custom_ingredient('당면');
select bump_custom_ingredient('  당면 ');
select bump_custom_ingredient('가나다라마바사아자차카타파');  -- 13자
select bump_custom_ingredient('   ');
reset role;

select is((select count from custom_ingredient_stats where name = '당면'), 3, 'same normalized name counted three times');
select is((select count(*) from custom_ingredient_stats where char_length(name) > 12)::int, 0, '13 chars ignored');
select is((select count(*) from custom_ingredient_stats where name = '')::int, 0, 'blank ignored');

-- 일반 사용자는 표를 읽을 수 없다
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
select is((select count(*) from custom_ingredient_stats)::int, 0, 'normal user reads nothing');
select throws_ok($$update custom_ingredient_stats set count = 99$$, '42501', null, 'normal user cannot write table directly');
reset role;

select * from finish();
rollback;
