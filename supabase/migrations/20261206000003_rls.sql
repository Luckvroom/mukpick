create function is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- 카탈로그: 누구나 읽기, 관리자만 쓰기
do $$
declare t text;
begin
  foreach t in array array['ingredient_groups', 'categories', 'ingredients', 'ingredient_aliases',
                           'dishes', 'dish_ingredients', 'dish_links', 'day_themes', 'catalog_meta'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('create policy %I on %I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_write', t);
  end loop;
end $$;

-- 프로필: 본인만, role 열은 사용자가 못 바꾼다
alter table profiles enable row level security;
create policy profiles_own_read on profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on profiles from anon, authenticated;
grant update (nickname, age_confirmed_at) on profiles to authenticated;

-- 사용자 데이터: 본인만
do $$
declare t text;
begin
  foreach t in array array['fridge_items', 'favorites', 'weekly_picks'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_own', t);
    execute format('revoke all on %I from anon', t);
  end loop;
end $$;

-- 집계: 관리자만 읽기 (쓰기는 함수로만, ..._custom_stats.sql)
alter table custom_ingredient_stats enable row level security;
create policy custom_stats_admin_read on custom_ingredient_stats for select to authenticated using (public.is_admin());
revoke insert, update, delete on custom_ingredient_stats from anon, authenticated;
