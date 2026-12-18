-- 첫 화면 '상황별 메뉴'와 메뉴 모음 페이지의 밀키트 클릭도 센다: 화면 이름 'situation', 'list' 를 더한다.
alter table public.kit_clicks drop constraint kit_clicks_place_check;
alter table public.kit_clicks add constraint kit_clicks_place_check check (place in ('dish', 'cook', 'cup', 'today', 'plan', 'home', 'situation', 'list'));

create or replace function public.bump_kit_click(p_dish_id uuid, p_place text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_place is null or p_place not in ('dish', 'cook', 'cup', 'today', 'plan', 'home', 'situation', 'list') then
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
