-- 메뉴별 "밀키트로 한 번에 사기" 쿠팡 파트너스 링크. 재료 링크(buy_url)와 같은 규칙.
alter table public.dishes add column kit_url text
  check (kit_url is null or (kit_url ~ '^https://link\.coupang\.com/\S+$' and char_length(kit_url) <= 300));

-- 링크가 있는 메뉴만 kitUrl 키를 내보낸다(없으면 앱 내장 카탈로그와 그대로 같다).
create or replace function get_catalog() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'version', (select version from public.catalog_meta where id = 1),
    'groups', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'sort', sort) order by sort), '[]') from public.ingredient_groups),
    'ingredients', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'groupId', group_id, 'shape', shape, 'color', color,
        'kcalPer100g', kcal_per_100g, 'nutritionSource', nutrition_source,
        'isStaple', is_staple, 'isActive', is_active, 'sort', sort)
        || case when buy_url is null then '{}'::jsonb else jsonb_build_object('buyUrl', buy_url) end order by sort, name), '[]') from public.ingredients),
    'aliases', (select coalesce(jsonb_object_agg(alias, ingredient_id), '{}') from public.ingredient_aliases),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'sort', sort) order by sort), '[]') from public.categories),
    'dishes', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', d.id, 'slug', d.slug, 'name', d.name, 'categoryId', d.category_id,
        'kcalPerServing', d.kcal_per_serving, 'kcalNote', d.kcal_note,
        'keyIngredientIds', coalesce((select jsonb_agg(di.ingredient_id order by di.sort) from public.dish_ingredients di where di.dish_id = d.id and di.is_key), '[]'),
        'optionalIngredientIds', coalesce((select jsonb_agg(di.ingredient_id order by di.sort) from public.dish_ingredients di where di.dish_id = d.id and not di.is_key), '[]'),
        'steps', d.steps, 'isActive', d.is_active)
        || case when d.kit_url is null then '{}'::jsonb else jsonb_build_object('kitUrl', d.kit_url) end order by d.name), '[]') from public.dishes d),
    'dayThemes', (select coalesce(jsonb_agg(jsonb_build_object(
        'weekday', weekday, 'name', name, 'theme', theme, 'categoryIds', to_jsonb(category_ids), 'maxKcal', max_kcal)
        order by (weekday + 6) % 7), '[]') from public.day_themes)
  )
$$;

-- 밀키트 링크 클릭 집계: 메뉴·화면·날짜별 횟수만(누가 눌렀는지는 저장하지 않는다). 읽기는 관리자만.
create table public.kit_clicks (
  day date not null,
  dish_id uuid not null references public.dishes (id) on delete cascade,
  place text not null check (place in ('dish', 'cook', 'cup', 'today')),
  count int not null default 0 check (count >= 0),
  primary key (day, dish_id, place)
);

alter table public.kit_clicks enable row level security;
create policy kit_clicks_admin_read on public.kit_clicks for select to authenticated using (public.is_admin());
revoke all on public.kit_clicks from anon;
revoke insert, update, delete, truncate, references, trigger on public.kit_clicks from authenticated;

create or replace function public.bump_kit_click(p_dish_id uuid, p_place text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d date := (now() at time zone 'Asia/Seoul')::date;
begin
  if p_place is null or p_place not in ('dish', 'cook', 'cup', 'today') then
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

revoke all on function public.bump_kit_click(uuid, text) from public;
grant execute on function public.bump_kit_click(uuid, text) to anon, authenticated;

-- 관리자 화면: 최근 p_days 일(1~180) 메뉴·화면별 합계. 관리자가 아니면 빈 결과.
create or replace function public.admin_kit_clicks(p_days int default 30)
returns table (dish_id uuid, place text, clicks bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.dish_id, c.place, sum(c.count)::bigint
  from public.kit_clicks c
  where c.day > (now() at time zone 'Asia/Seoul')::date - greatest(1, least(coalesce(p_days, 30), 180))
  group by c.dish_id, c.place
$$;

revoke all on function public.admin_kit_clicks(int) from public, anon;
grant execute on function public.admin_kit_clicks(int) to authenticated;

-- 자리 점검용: 쿠팡 링크(재료·밀키트) 클릭이 처음 쌓인 날(며칠치 데이터인지 보여 준다)
create or replace function public.admin_clicks_since()
returns date
language sql
stable
security invoker
set search_path = ''
as $$
  select least((select min(day) from public.buy_clicks), (select min(day) from public.kit_clicks))
$$;

revoke all on function public.admin_clicks_since() from public, anon;
grant execute on function public.admin_clicks_since() to authenticated;
