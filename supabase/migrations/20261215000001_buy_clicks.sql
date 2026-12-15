-- 쿠팡 링크 클릭 집계: 어느 화면에서 어떤 재료의 쿠팡 링크가 눌렸는지 날짜별 횟수만 센다(누가 눌렀는지는 저장하지 않는다).
-- 관리자가 보고 수익이 나는 자리를 고르는 데 쓴다. 누구나 셀 수 있고, 읽기는 관리자만.
create table public.buy_clicks (
  day date not null,
  ingredient_id uuid not null references public.ingredients (id) on delete cascade,
  place text not null check (place in ('results', 'dish', 'with', 'nextbuy', 'shopping', 'cup', 'today', 'cook')),
  count int not null default 0 check (count >= 0),
  primary key (day, ingredient_id, place)
);

alter table public.buy_clicks enable row level security;
create policy buy_clicks_admin_read on public.buy_clicks for select to authenticated using (public.is_admin());
revoke all on public.buy_clicks from anon;
revoke insert, update, delete, truncate, references, trigger on public.buy_clicks from authenticated;

-- 한 번 누를 때 1 을 더한다. 링크가 있는 재료와 정해 둔 화면 이름만 받는다(아무 값이나 쌓이지 않게).
-- 180일이 지난 줄은 지워서 무료 DB 용량을 지킨다(날짜가 기본 키 맨 앞이라 지우기가 가볍다).
create or replace function public.bump_buy_click(p_ingredient_id uuid, p_place text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_place is null or p_place not in ('results', 'dish', 'with', 'nextbuy', 'shopping', 'cup', 'today', 'cook') then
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

revoke all on function public.bump_buy_click(uuid, text) from public;
grant execute on function public.bump_buy_click(uuid, text) to anon, authenticated;

-- 관리자 화면: 최근 p_days 일(1~180) 동안 재료·화면별 합계. 호출한 사람의 권한으로 읽어서 관리자가 아니면 빈 결과다.
create or replace function public.admin_buy_clicks(p_days int default 30)
returns table (ingredient_id uuid, place text, clicks bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.ingredient_id, c.place, sum(c.count)::bigint
  from public.buy_clicks c
  where c.day > (now() at time zone 'Asia/Seoul')::date - greatest(1, least(coalesce(p_days, 30), 180))
  group by c.ingredient_id, c.place
$$;

revoke all on function public.admin_buy_clicks(int) from public;
grant execute on function public.admin_buy_clicks(int) to authenticated;
