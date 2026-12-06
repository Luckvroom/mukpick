-- 직접 입력 재료 집계: 어떤 이름이 자주 들어오는지만 센다(누가 넣었는지는 저장하지 않는다).
-- 관리자가 보고 카탈로그에 넣을 재료를 고르는 데 쓴다. 표는 관리자만 읽는다(20261206000003_rls.sql).
create or replace function public.bump_custom_ingredient(name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  n text := regexp_replace(btrim(normalize(coalesce(bump_custom_ingredient.name, ''), NFC)), '\s+', ' ', 'g');
begin
  if char_length(n) < 1 or char_length(n) > 12 then
    return;
  end if;
  insert into custom_ingredient_stats as s (name, count) values (n, 1)
  on conflict (name) do update set count = s.count + 1;
end;
$$;

revoke all on function public.bump_custom_ingredient(text) from public;
grant execute on function public.bump_custom_ingredient(text) to anon, authenticated;
