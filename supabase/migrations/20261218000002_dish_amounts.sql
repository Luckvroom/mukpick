-- 메뉴별 2인분 재료 분량("돼지고기 200g" 같은 줄의 배열). 만드는 순서(steps)와 같은 기준으로 쓴다.
alter table public.dishes add column amounts jsonb
  check (amounts is null or (jsonb_typeof(amounts) = 'array' and jsonb_array_length(amounts) between 1 and 40));

-- 분량이 있는 메뉴만 amounts 키를 내보낸다(앱 내장 카탈로그와 같은 모양).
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
        || case when d.kit_url is null then '{}'::jsonb else jsonb_build_object('kitUrl', d.kit_url) end
        || case when d.amounts is null then '{}'::jsonb else jsonb_build_object('amounts', d.amounts) end order by d.name), '[]') from public.dishes d),
    'dayThemes', (select coalesce(jsonb_agg(jsonb_build_object(
        'weekday', weekday, 'name', name, 'theme', theme, 'categoryIds', to_jsonb(category_ids), 'maxKcal', max_kcal)
        order by (weekday + 6) % 7), '[]') from public.day_themes)
  )
$$;
