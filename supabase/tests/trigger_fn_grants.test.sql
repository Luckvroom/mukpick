begin;
select plan(3);

-- 트리거 함수는 API 역할(anon, authenticated)이 실행할 수 없다. 새 트리거 함수를 만들고 빠뜨려도 여기서 걸린다.
select is((select count(*) from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prorettype = 'trigger'::regtype
             and (has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('authenticated', p.oid, 'EXECUTE')))::int,
          0, 'api roles cannot execute trigger functions');

-- 권한을 거둬도 트리거는 그대로 동작한다: 새 사용자에게 프로필이 생기고, 카탈로그를 바꾸면 버전이 오른다
insert into auth.users (id, email) values ('33333333-3333-3333-3333-333333333333', 'c@test.local');
select ok(exists (select 1 from profiles where id = '33333333-3333-3333-3333-333333333333'), 'new user still gets a profile');

select lives_ok($$
  do $b$
  declare v0 bigint; v1 bigint;
  begin
    select version into v0 from catalog_meta;
    update ingredients set kcal_per_100g = kcal_per_100g where id = (select id from ingredients order by name limit 1);
    select version into v1 from catalog_meta;
    if v1 <= v0 then raise exception 'catalog version did not bump (% -> %)', v0, v1; end if;
  end $b$
$$, 'catalog edits still bump the version');

select * from finish();
rollback;
