-- 보안 감사(2026-12-07) 후 보강. 유출 경로는 없었고, 무료 DB 용량(500MB)을 지키는 제한과 남는 권한 회수.

-- 1. 길이 제한: 재료 이름을 복사해 두는 칸과 수량 칸에 제한이 없었다
alter table fridge_items
  add constraint fridge_items_name_snapshot_len check (char_length(name_snapshot) between 1 and 40),
  add constraint fridge_items_quantity_len check (quantity is null or char_length(quantity) <= 20);

-- 2. 냉장고는 한 사람당 200개까지
create function public.enforce_fridge_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- 이미 넣은 재료를 다시 넣는 요청(upsert)은 행이 늘지 않으니 가득 차 있어도 통과시킨다
  if exists (select 1 from public.fridge_items f
             where f.user_id = new.user_id
               and (f.ingredient_id = new.ingredient_id or f.custom_name = new.custom_name)) then
    return new;
  end if;
  -- 같은 사람의 요청이 동시에 와도 한도를 넘지 않게 줄을 세운다
  perform pg_advisory_xact_lock(hashtextextended('fridge:' || new.user_id::text, 0));
  if (select count(*) from public.fridge_items f where f.user_id = new.user_id) >= 200 then
    raise exception 'fridge item limit reached (200)' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger fridge_items_limit before insert on fridge_items
  for each row execute function public.enforce_fridge_limit();

-- 3. 주간 선택: 주의 시작은 월요일(apps/web/src/domain/week.ts kstWeekStart), 최근 1년 안의 주만 받는다.
--    아무 날짜나 받으면 한 사람이 행을 끝없이 만들 수 있다. 지난 선택은 지우지 않는다.
alter table weekly_picks
  add constraint weekly_picks_week_start_monday check (extract(isodow from week_start) = 1);

create function public.enforce_weekly_pick_window() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- 서버 날짜는 UTC, 화면은 한국 시간이라 앞쪽은 2주 여유를 둔다
  if new.week_start < current_date - 371 or new.week_start > current_date + 14 then
    raise exception 'week_start out of range' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger weekly_picks_window before insert or update of week_start on weekly_picks
  for each row execute function public.enforce_weekly_pick_window();

revoke all on function public.enforce_fridge_limit(), public.enforce_weekly_pick_window() from public, anon, authenticated;

-- 4. 남는 권한 회수. RLS 는 TRUNCATE 를 막지 않는다(공개 API 로는 닿지 않지만 주지 않는다).
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
    -- 비회원은 어떤 표에도 쓰지 않는다(집계는 bump_custom_ingredient 함수로만)
    execute format('revoke insert, update, delete on public.%I from anon', t);
  end loop;
end $$;
-- 비회원은 프로필과 집계를 읽을 일도 없다
revoke all on profiles, custom_ingredient_stats from anon;

-- 5. 권한이 올라가는 함수의 search_path 를 다른 함수처럼 비운다(내용은 ..._custom_stats_cap.sql 과 같다)
create or replace function public.bump_custom_ingredient(name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  n text := regexp_replace(btrim(normalize(coalesce(bump_custom_ingredient.name, ''), NFC)), '\s+', ' ', 'g');
begin
  if char_length(n) < 1 or char_length(n) > 12 then
    return;
  end if;
  if not exists (select 1 from public.custom_ingredient_stats s where s.name = n)
     and (select count(*) from public.custom_ingredient_stats) >= 5000 then
    return;
  end if;
  insert into public.custom_ingredient_stats as s (name, count) values (n, 1)
  on conflict (name) do update set count = s.count + 1;
end;
$$;
