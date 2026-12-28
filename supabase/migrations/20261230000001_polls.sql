-- 같이 고르기 투표(/vote/<id>): 메뉴 2~4개를 골라 링크를 만들고, 받은 사람이 가입 없이 눌러서 투표한다.
-- 누가 투표했는지는 기기가 만든 무작위 번호(voter)로만 구분한다(이름·계정·IP 는 저장하지 않는다).
-- 표는 함수로만 읽고 쓴다. 투표는 3일 뒤 닫히고, 닫히고 7일 지난 투표는 새 투표를 만들 때 지운다(무료 DB 용량).
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 1 and 40),
  dish_ids uuid[] not null check (cardinality(dish_ids) between 2 and 4),
  created_at timestamptz not null default now(),
  closes_at timestamptz not null default now() + interval '3 days'
);
create index polls_closes_at on public.polls (closes_at);

create table public.poll_votes (
  poll_id uuid not null references public.polls (id) on delete cascade,
  voter uuid not null,
  dish_id uuid not null,
  voted_at timestamptz not null default now(),
  primary key (poll_id, voter)
);

alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
revoke all on public.polls, public.poll_votes from anon, authenticated;

/** 투표 하나의 지금 상태. 없는 투표면 null */
create or replace function public.get_poll(p_id uuid, p_voter uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'question', p.question,
    'dishIds', to_jsonb(p.dish_ids),
    'closesAt', p.closes_at,
    'closed', p.closes_at <= now(),
    'counts', coalesce((select jsonb_object_agg(v.dish_id, v.n) from (
      select dish_id, count(*)::int as n from public.poll_votes where poll_id = p.id group by dish_id) v), '{}'::jsonb),
    'mine', (select dish_id from public.poll_votes where poll_id = p.id and voter = p_voter))
  from public.polls p where p.id = p_id;
$$;

/** 새 투표. 질문은 1~40자, 메뉴는 지금 보이는 서로 다른 메뉴 2~4개 */
create or replace function public.create_poll(p_question text, p_dish_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  q text := btrim(coalesce(p_question, ''));
  ids uuid[] := (select array_agg(distinct x) from unnest(p_dish_ids) x);
  new_id uuid;
begin
  if char_length(q) not between 1 and 40 then
    raise exception 'question must be 1-40 characters' using errcode = '22023';
  end if;
  if coalesce(cardinality(ids), 0) not between 2 and 4 or cardinality(ids) <> cardinality(p_dish_ids)
     or (select count(*) from public.dishes d where d.id = any (ids) and d.is_active) <> cardinality(ids) then
    raise exception 'pick 2-4 different menus' using errcode = '22023';
  end if;
  -- 한꺼번에 쏟아지는 생성 막기(정상 사용으로는 닿지 않는 수)
  if (select count(*) from public.polls where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'too many polls, try again soon' using errcode = '54000';
  end if;
  delete from public.polls where closes_at < now() - interval '7 days';
  insert into public.polls (question, dish_ids) values (q, p_dish_ids) returning id into new_id;
  return new_id;
end;
$$;

/** 투표하기(같은 기기가 다시 누르면 고친다). 닫혔거나 보기에 없는 메뉴면 바꾸지 않는다. 지금 상태를 돌려준다 */
create or replace function public.vote_poll(p_id uuid, p_voter uuid, p_dish_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_voter is not null and exists (
    select 1 from public.polls p where p.id = p_id and p.closes_at > now() and p_dish_id = any (p.dish_ids))
    -- 투표 하나에 들어올 수 있는 사람 수(가족·친구 규모를 넉넉히 넘는 값)
    and (exists (select 1 from public.poll_votes where poll_id = p_id and voter = p_voter)
         or (select count(*) from public.poll_votes where poll_id = p_id) < 100) then
    insert into public.poll_votes as v (poll_id, voter, dish_id) values (p_id, p_voter, p_dish_id)
    on conflict (poll_id, voter) do update set dish_id = excluded.dish_id, voted_at = now();
  end if;
  return public.get_poll(p_id, p_voter);
end;
$$;

revoke all on function public.get_poll(uuid, uuid) from public;
revoke all on function public.create_poll(text, uuid[]) from public;
revoke all on function public.vote_poll(uuid, uuid, uuid) from public;
grant execute on function public.get_poll(uuid, uuid) to anon, authenticated;
grant execute on function public.create_poll(text, uuid[]) to anon, authenticated;
grant execute on function public.vote_poll(uuid, uuid, uuid) to anon, authenticated;

-- 투표 결과 화면의 쿠팡 링크(1등 메뉴 재료·밀키트) 클릭도 센다: 화면 이름 'vote' 를 더한다.
alter table public.buy_clicks drop constraint buy_clicks_place_check;
alter table public.buy_clicks add constraint buy_clicks_place_check check (place in ('results', 'dish', 'with', 'nextbuy', 'shopping', 'cup', 'today', 'cook', 'plan', 'quiz', 'vote'));
alter table public.kit_clicks drop constraint kit_clicks_place_check;
alter table public.kit_clicks add constraint kit_clicks_place_check check (place in ('dish', 'cook', 'cup', 'today', 'plan', 'home', 'situation', 'list', 'quiz', 'vote'));

create or replace function public.bump_buy_click(p_ingredient_id uuid, p_place text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_place is null or p_place not in ('results', 'dish', 'with', 'nextbuy', 'shopping', 'cup', 'today', 'cook', 'plan', 'quiz', 'vote') then
    return;
  end if;
  if not exists (select 1 from public.ingredients i where i.id = p_ingredient_id and i.buy_url is not null) then
    return;
  end if;
  insert into public.buy_clicks as c (day, ingredient_id, place, count) values (d, p_ingredient_id, p_place, 1)
  on conflict (day, ingredient_id, place) do update set count = c.count + 1;
  delete from public.buy_clicks where day < d - 180;
end;
$$;

create or replace function public.bump_kit_click(p_dish_id uuid, p_place text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_place is null or p_place not in ('dish', 'cook', 'cup', 'today', 'plan', 'home', 'situation', 'list', 'quiz', 'vote') then
    return;
  end if;
  if not exists (select 1 from public.dishes x where x.id = p_dish_id and x.kit_url is not null) then
    return;
  end if;
  insert into public.kit_clicks as c (day, dish_id, place, count) values (d, p_dish_id, p_place, 1)
  on conflict (day, dish_id, place) do update set count = c.count + 1;
  delete from public.kit_clicks where day < d - 180;
end;
$$;
