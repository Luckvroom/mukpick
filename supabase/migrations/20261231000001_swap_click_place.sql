-- 대체 재료 페이지(/swap/…)의 "그래도 필요하면" 쿠팡 링크 클릭도 센다: 화면 이름 'swap' 을 더한다(재료 링크만, 밀키트는 없다).
alter table public.buy_clicks drop constraint buy_clicks_place_check;
alter table public.buy_clicks add constraint buy_clicks_place_check check (place in ('results', 'dish', 'with', 'nextbuy', 'shopping', 'cup', 'today', 'cook', 'plan', 'quiz', 'vote', 'swap'));

create or replace function public.bump_buy_click(p_ingredient_id uuid, p_place text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_place is null or p_place not in ('results', 'dish', 'with', 'nextbuy', 'shopping', 'cup', 'today', 'cook', 'plan', 'quiz', 'vote', 'swap') then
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
