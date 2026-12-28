begin;
select plan(14);

create temp table t as select
  (select id from dishes where name = '김치찌개') as a,
  (select id from dishes where name = '된장찌개') as b,
  (select id from dishes where name = '제육볶음') as c;
grant select on t to anon;

set local role anon;
-- 표는 직접 읽거나 쓸 수 없다
select throws_ok($$select * from polls$$, '42501', null, 'anon cannot read polls directly');
select throws_ok($$insert into poll_votes (poll_id, voter, dish_id) values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid())$$,
  '42501', null, 'anon cannot write votes directly');

select throws_ok($$select create_poll('', array[(select a from t), (select b from t)])$$, '22023', null, 'empty question is refused');
select throws_ok($$select create_poll('저녁?', array[(select a from t)])$$, '22023', null, 'one menu is not a poll');
select throws_ok($$select create_poll('저녁?', array[(select a from t), (select a from t)])$$, '22023', null, 'the same menu twice is refused');
select throws_ok($$select create_poll('저녁?', array[(select a from t), gen_random_uuid()])$$, '22023', null, 'unknown menus are refused');

create temp table p on commit drop as select create_poll('  오늘 저녁 뭐 먹지?  ', array[(select a from t), (select b from t), (select c from t)]) as id;
select is((get_poll((select id from p), null))->>'question', '오늘 저녁 뭐 먹지?', 'question is trimmed');
select is((get_poll((select id from p), null))->'counts', '{}'::jsonb, 'a new poll has no votes');

select vote_poll((select id from p), '00000000-0000-0000-0000-00000000000a', (select a from t));
select vote_poll((select id from p), '00000000-0000-0000-0000-00000000000b', (select a from t));
select vote_poll((select id from p), '00000000-0000-0000-0000-00000000000b', (select b from t)); -- 마음을 바꿈
select vote_poll((select id from p), '00000000-0000-0000-0000-00000000000c', (select id from dishes where name = '김치볶음밥')); -- 보기에 없음
select is((vote_poll((select id from p), '00000000-0000-0000-0000-00000000000a', (select a from t)))->'counts',
  jsonb_build_object((select a from t)::text, 1, (select b from t)::text, 1), 'one vote per device, changing it moves the vote');
select is((get_poll((select id from p), '00000000-0000-0000-0000-00000000000b'))->>'mine', (select b from t)::text, 'the device sees its own vote');
select is((get_poll((select id from p), null))->>'closed', 'false', 'a new poll is open');
select is(get_poll(gen_random_uuid(), null), null, 'unknown poll is null');
reset role;

-- 닫힌 투표에는 표가 더해지지 않는다
update polls set closes_at = now() - interval '1 minute' where id = (select id from p);
set local role anon;
select is((vote_poll((select id from p), '00000000-0000-0000-0000-00000000000d', (select c from t)))->'counts',
  jsonb_build_object((select a from t)::text, 1, (select b from t)::text, 1), 'a closed poll takes no votes');
reset role;

select ok((select bool_and(proconfig @> array['search_path=""']) from pg_proc
           where proname in ('get_poll', 'create_poll', 'vote_poll') and pronamespace = 'public'::regnamespace),
          'poll functions have empty search_path');

select * from finish();
rollback;
