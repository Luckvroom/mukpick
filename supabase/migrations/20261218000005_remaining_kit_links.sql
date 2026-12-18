-- 밀키트 링크가 없던 메뉴 3개(docs/kit-links-todo-3.csv). 링크가 아직 없는 줄에만 넣는다.
update public.dishes d set kit_url = v.url, updated_at = now()
from (values
  ('떡국', 'https://link.coupang.com/a/jzwrOvYkdE'),
  ('땅콩버터 바나나 토스트', 'https://link.coupang.com/a/jzwsUxsmQe'),
  ('땅콩버터 잼 샌드위치', 'https://link.coupang.com/a/jzwtMGkXZY')
) as v(name, url)
where d.name = v.name and d.kit_url is null;
