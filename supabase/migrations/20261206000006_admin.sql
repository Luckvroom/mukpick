-- 관리자 화면: 무료 구간 사용량(설계 0장). 관리자가 아니면 오류.
create or replace function public.admin_usage()
returns table (db_bytes bigint, monthly_active_users int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select pg_database_size(current_database())::bigint,
           (select count(*) from auth.users u where u.last_sign_in_at > now() - interval '30 days')::int;
end;
$$;

revoke all on function public.admin_usage() from public, anon;
grant execute on function public.admin_usage() to authenticated;

-- 음식과 재료 구성을 한 번에 저장(중간 상태가 검색에 보이지 않게). 관리자만.
create or replace function public.admin_save_dish(
  p_name text, p_slug text, p_category text, p_kcal int, p_active boolean, p_key uuid[], p_optional uuid[],
  p_id uuid default null, p_kcal_note text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if coalesce(array_length(p_key, 1), 0) = 0 then
    raise exception 'key ingredients required' using errcode = '22023';
  end if;
  insert into public.dishes (id, slug, name, category_id, kcal_per_serving, kcal_note, is_active)
  values (v_id, btrim(p_slug), btrim(p_name), p_category, p_kcal, nullif(btrim(p_kcal_note), ''), p_active)
  on conflict (id) do update set slug = excluded.slug, name = excluded.name, category_id = excluded.category_id,
    kcal_per_serving = excluded.kcal_per_serving, kcal_note = excluded.kcal_note, is_active = excluded.is_active,
    updated_at = now();
  delete from public.dish_ingredients where dish_id = v_id;
  insert into public.dish_ingredients (dish_id, ingredient_id, is_key, sort)
  select v_id, k.id, true, k.ord - 1 from unnest(p_key) with ordinality as k(id, ord)
  union all
  select v_id, o.id, false, coalesce(array_length(p_key, 1), 0) + o.ord - 1
  from unnest(coalesce(p_optional, '{}')) with ordinality as o(id, ord)
  where o.id <> all (p_key);
  return v_id;
end;
$$;

revoke all on function public.admin_save_dish(text, text, text, int, boolean, uuid[], uuid[], uuid, text) from public, anon;
grant execute on function public.admin_save_dish(text, text, text, int, boolean, uuid[], uuid[], uuid, text) to authenticated;
