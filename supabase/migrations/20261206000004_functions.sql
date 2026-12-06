-- 음식 재료의 표시 순서 (TS 카탈로그 keyIngredientIds 순서와 같게)
alter table dish_ingredients add column sort int not null default 0;

-- FNV-1a 32비트, 코드 포인트 단위. apps/web/src/domain/hash.ts 와 같은 값.
create function fnv1a32(s text) returns bigint
language plpgsql immutable strict set search_path = '' as $$
declare h bigint := 2166136261;
begin
  for i in 1 .. char_length(s) loop
    h := ((h # ascii(substr(s, i, 1))) * 16777619) % 4294967296;
  end loop;
  return h;
end $$;

-- 한 음식의 핵심 재료(기본 양념 제외) 중 있는 것/없는 것/비율
create function dish_ratio(p_dish_id uuid, ingredient_ids uuid[])
returns table (hit_ids uuid[], miss_ids uuid[], ratio numeric)
language sql stable set search_path = '' as $$
  select
    coalesce(array_agg(di.ingredient_id order by di.sort) filter (where di.ingredient_id = any(ingredient_ids)), '{}'),
    coalesce(array_agg(di.ingredient_id order by di.sort) filter (where not (di.ingredient_id = any(ingredient_ids))), '{}'),
    case when count(*) = 0 then 0
         else (count(*) filter (where di.ingredient_id = any(ingredient_ids)))::numeric / count(*) end
  from public.dish_ingredients di
  join public.ingredients i on i.id = di.ingredient_id
  where di.dish_id = p_dish_id and di.is_key and not i.is_staple
$$;

-- 설계 9장 (음식마다 함수를 부르지 않고 한 번에 묶어 계산)
create function match_dishes(ingredient_ids uuid[], category_ids text[], lim int default 50, off int default 0)
returns table (dish_id uuid, hit_ids uuid[], miss_ids uuid[], ratio numeric, total bigint)
language sql stable set search_path = '' as $$
  with have as (select unnest(coalesce(ingredient_ids, '{}')) as id),
  cand as (
    select distinct di.dish_id
    from public.dish_ingredients di join have h on h.id = di.ingredient_id
    where di.is_key
  ),
  r as (
    select d.id, d.name,
      coalesce(array_agg(di.ingredient_id order by di.sort) filter (where h.id is not null), '{}') as hit_ids,
      coalesce(array_agg(di.ingredient_id order by di.sort) filter (where h.id is null), '{}') as miss_ids,
      count(h.id)::numeric / count(*) as ratio
    from cand c
    join public.dishes d on d.id = c.dish_id
    join public.dish_ingredients di on di.dish_id = d.id and di.is_key
    join public.ingredients i on i.id = di.ingredient_id and not i.is_staple
    left join have h on h.id = di.ingredient_id
    where d.is_active and d.category_id = any(category_ids)
    group by d.id, d.name
  )
  select r.id, r.hit_ids, r.miss_ids, r.ratio, count(*) over ()
  from r
  where cardinality(r.hit_ids) > 0
  order by r.ratio desc, cardinality(r.miss_ids) asc, cardinality(r.hit_ids) desc, r.name collate "ko-KR-x-icu"
  limit lim offset off
$$;

-- 설계 10장 (요일 순서 월→일, 앞에서 고른 음식 제외, 저장된 선택 우선)
create function weekly_plan(ingredient_ids uuid[], week_start date, seed text, picks jsonb default '{}')
returns table (weekday smallint, dish_id uuid, candidate_ids uuid[], hit_ids uuid[], miss_ids uuid[])
language plpgsql stable set search_path = '' as $$
declare
  wd smallint;
  used uuid[] := '{}';
  t public.day_themes;
  cands uuid[];
  want text;
  chosen uuid;
begin
  foreach wd in array array[1, 2, 3, 4, 5, 6, 0]::smallint[] loop
    select * into t from public.day_themes d where d.weekday = wd;
    select coalesce(array_agg(x.id order by x.ratio desc, x.h asc), '{}') into cands
    from (
      select d.id, r.ratio, public.fnv1a32(seed || ':' || wd || ':' || d.id) as h
      from public.dishes d
      cross join lateral public.dish_ratio(d.id, coalesce(ingredient_ids, '{}')) r
      where d.is_active and d.category_id = any(t.category_ids)
        and (t.max_kcal is null or d.kcal_per_serving <= t.max_kcal)
        and not (d.id = any(used))
    ) x;
    want := coalesce(picks, '{}') ->> wd::text;
    chosen := coalesce((select c from unnest(cands) c where c::text = want), cands[1]);

    weekday := wd; dish_id := chosen; candidate_ids := cands;
    if chosen is null then
      hit_ids := '{}'; miss_ids := '{}';
    else
      select r.hit_ids, r.miss_ids into hit_ids, miss_ids from public.dish_ratio(chosen, coalesce(ingredient_ids, '{}')) r;
      used := used || chosen;
    end if;
    return next;
  end loop;
end $$;

-- 카탈로그 전체 (apps/web/src/domain/types.ts Catalog 와 같은 모양)
create function get_catalog() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'version', (select version from public.catalog_meta where id = 1),
    'groups', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'sort', sort) order by sort), '[]') from public.ingredient_groups),
    'ingredients', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'groupId', group_id, 'shape', shape, 'color', color,
        'kcalPer100g', kcal_per_100g, 'nutritionSource', nutrition_source,
        'isStaple', is_staple, 'isActive', is_active, 'sort', sort) order by sort, name), '[]') from public.ingredients),
    'aliases', (select coalesce(jsonb_object_agg(alias, ingredient_id), '{}') from public.ingredient_aliases),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'sort', sort) order by sort), '[]') from public.categories),
    'dishes', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', d.id, 'slug', d.slug, 'name', d.name, 'categoryId', d.category_id,
        'kcalPerServing', d.kcal_per_serving, 'kcalNote', d.kcal_note,
        'keyIngredientIds', coalesce((select jsonb_agg(di.ingredient_id order by di.sort) from public.dish_ingredients di where di.dish_id = d.id and di.is_key), '[]'),
        'optionalIngredientIds', coalesce((select jsonb_agg(di.ingredient_id order by di.sort) from public.dish_ingredients di where di.dish_id = d.id and not di.is_key), '[]'),
        'steps', d.steps, 'isActive', d.is_active) order by d.name), '[]') from public.dishes d),
    'dayThemes', (select coalesce(jsonb_agg(jsonb_build_object(
        'weekday', weekday, 'name', name, 'theme', theme, 'categoryIds', to_jsonb(category_ids), 'maxKcal', max_kcal)
        order by (weekday + 6) % 7), '[]') from public.day_themes)
  )
$$;

grant execute on function fnv1a32(text), dish_ratio(uuid, uuid[]), match_dishes(uuid[], text[], int, int),
  weekly_plan(uuid[], date, text, jsonb), get_catalog() to anon, authenticated;
