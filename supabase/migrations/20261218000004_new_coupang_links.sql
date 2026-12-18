-- 2026-12-18 추가한 재료 10개·메뉴 24개의 쿠팡 파트너스 링크(docs/coupang-links-todo-5.csv, docs/kit-links-todo-2.csv).
-- 링크가 아직 없는 줄에만 넣는다(관리자 화면에서 이미 넣거나 고친 링크는 그대로 둔다). 카탈로그가 없는 빈 DB 에서는 바뀌는 줄이 없다.
update public.ingredients i set buy_url = v.url, updated_at = now()
from (values
  ('미나리', 'https://link.coupang.com/a/jztABG3UU8'),
  ('연근', 'https://link.coupang.com/a/jztBzPwTUO'),
  ('우엉', 'https://link.coupang.com/a/jztCpJT7Wm'),
  ('아스파라거스', 'https://link.coupang.com/a/jztDB3RcNo'),
  ('홍합', 'https://link.coupang.com/a/jztEDribSK'),
  ('굴', 'https://link.coupang.com/a/jztFkHpVWm'),
  ('주꾸미', 'https://link.coupang.com/a/jztGqbJ7Bs'),
  ('황태채', 'https://link.coupang.com/a/jztHhaLRV6'),
  ('메밀면', 'https://link.coupang.com/a/jztH4kuXwO'),
  ('굴소스', 'https://link.coupang.com/a/jztIMEb2Dk')
) as v(name, url)
where i.name = v.name and i.buy_url is null;

update public.dishes d set kit_url = v.url, updated_at = now()
from (values
  ('오징어 미나리무침', 'https://link.coupang.com/a/jztKRewiL6'),
  ('미나리전', 'https://link.coupang.com/a/jztLWol9Ou'),
  ('연근조림', 'https://link.coupang.com/a/jztMJj1ymW'),
  ('우엉조림', 'https://link.coupang.com/a/jztNzOaO0O'),
  ('홍합탕', 'https://link.coupang.com/a/jztOtHJr4u'),
  ('굴국밥', 'https://link.coupang.com/a/jztPA61T9o'),
  ('굴전', 'https://link.coupang.com/a/jztQB991k4'),
  ('주꾸미볶음', 'https://link.coupang.com/a/jztRsVMO4q'),
  ('북엇국', 'https://link.coupang.com/a/jztSwGxCFg'),
  ('비빔 막국수', 'https://link.coupang.com/a/jztTlhkXBY'),
  ('계란찜', 'https://link.coupang.com/a/jztUetCjqS'),
  ('감자채볶음', 'https://link.coupang.com/a/jztU6EpqFw'),
  ('애호박볶음', 'https://link.coupang.com/a/jztVUdX057'),
  ('콩나물무침', 'https://link.coupang.com/a/jztWEYFHoW'),
  ('어묵탕', 'https://link.coupang.com/a/jztXB4fkvk'),
  ('김치찜', 'https://link.coupang.com/a/jztYwKaMqi'),
  ('수제비', 'https://link.coupang.com/a/jztZjrvY0y'),
  ('동그랑땡', 'https://link.coupang.com/a/jztZ9z1Whg'),
  ('닭죽', 'https://link.coupang.com/a/jzt01ZWteS'),
  ('버섯 굴소스덮밥', 'https://link.coupang.com/a/jzt1UDDst2'),
  ('메밀소바', 'https://link.coupang.com/a/jzt2292GDA'),
  ('홍합 파스타', 'https://link.coupang.com/a/jzt5Bdux8S'),
  ('아스파라거스 베이컨말이', 'https://link.coupang.com/a/jzt6CTZScC'),
  ('새우 아스파라거스볶음', 'https://link.coupang.com/a/jzt7Kd5ZLw')
) as v(name, url)
where d.name = v.name and d.kit_url is null;
