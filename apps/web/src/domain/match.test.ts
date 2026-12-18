import { cat, cloneCat, dishByName, ids } from '../test/catalog';
import { matchDishes, ratioOf } from './match';

test('ready dishes first, more hits breaks ties', () => {
  const r = matchDishes(cat, ids('김치', '돼지고기', '두부', '대파', '양파', '달걀', '당근'), ['korean']);
  // 다 갖춰진 메뉴 8개: 재료를 많이 쓰는 것부터, 같으면 이름순
  expect(r.slice(0, 8).map((m) => m.dish.name)).toEqual(['김치찌개', '동그랑땡', '김치찜', '계란말이', '두부김치', '두부조림', '계란찜', '달걀국']);
  expect(r[8].ratio).toBeLessThan(1);
});

test('fewer missing ranks higher at equal ratio', () => {
  // 감자조림(감자,양파,마늘) 2/3, 콩나물국(콩나물,대파,마늘) 1/3 ...
  const r = matchDishes(cat, ids('감자', '양파'), ['korean']);
  expect(r[0].dish.name).toBe('감자조림');
  expect(r[0].missIds).toEqual(ids('마늘'));
});

test('only selected categories', () => {
  const r = matchDishes(cat, ids('달걀'), ['snack']);
  expect(r.length).toBeGreaterThan(0);
  expect(r.every((m) => m.dish.categoryId === 'snack')).toBe(true);
});

test('zero hits excluded', () => {
  expect(matchDishes(cat, ids('초콜릿'), ['korean'])).toEqual([]);
});

test('staples ignored', () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.name === '양파')!.isStaple = true;
  const m = matchDishes(c, ids('감자', '마늘'), ['korean']).find((x) => x.dish.name === '감자조림')!;
  expect(m.ratio).toBe(1);
  expect(m.hitIds.length + m.missIds.length).toBe(2);
});

test('inactive dishes excluded', () => {
  const c = cloneCat();
  c.dishes.find((d) => d.name === '김치찌개')!.isActive = false;
  expect(matchDishes(c, ids('김치', '돼지고기'), ['korean']).some((m) => m.dish.name === '김치찌개')).toBe(false);
});

test('ratioOf reports hits and misses in dish order', () => {
  const r = ratioOf(cat, dishByName('계란말이'), new Set(ids('당근', '달걀')));
  expect(r).toEqual({ hitIds: ids('달걀', '당근'), missIds: ids('대파'), ratio: 2 / 3 });
});

test('search over 5000 dishes is fast', () => {
  const c = cloneCat();
  const base = c.dishes;
  c.dishes = Array.from({ length: 5000 }, (_, i) => ({ ...base[i % base.length], id: `d${i}`, name: `${base[i % base.length].name}${i}` }));
  const run = () => matchDishes(c, ids('김치', '돼지고기', '두부', '대파', '양파', '달걀', '당근', '감자', '밥'), ['korean', 'western', 'japanese', 'diet', 'snack']);
  run(); // 카탈로그별 캐시 준비(앱에서는 카탈로그를 한 번 읽고 계속 씀)
  const t = performance.now();
  run();
  expect(performance.now() - t).toBeLessThan(50);
});
