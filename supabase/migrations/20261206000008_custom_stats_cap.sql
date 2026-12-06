-- 직접 입력 재료 집계에 상한: 서로 다른 이름은 5,000개까지만 받는다(누구나 호출할 수 있어 무료 DB 용량을 지킨다).
-- 이미 있는 이름은 계속 센다.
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
  if not exists (select 1 from custom_ingredient_stats s where s.name = n)
     and (select count(*) from custom_ingredient_stats) >= 5000 then
    return;
  end if;
  insert into custom_ingredient_stats as s (name, count) values (n, 1)
  on conflict (name) do update set count = s.count + 1;
end;
$$;
