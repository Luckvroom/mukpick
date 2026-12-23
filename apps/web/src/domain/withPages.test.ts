import { byName, cat, cloneCat, dishByName } from '../test/catalog';
import {
  dishesWith, findWithPage, MIN_PAIR_DISHES, relatedWithPages, withIndex, withPages, withPagesForDish, withParticle, withSlug, withTitle,
} from './withPages';

const names = (ds: { name: string }[]) => ds.map((d) => d.name);

test('dishes that use every given ingredient, fewest ingredients first', () => {
  const tofu = dishesWith(cat, [byName('두부').id]);
  expect(names(tofu)).toEqual(expect.arrayContaining(['김치찌개', '된장찌개', '미소시루', '두부 스테이크']));
  expect(tofu.every((d) => d.keyIngredientIds.includes(byName('두부').id))).toBe(true);
  expect(tofu.map((d) => d.keyIngredientIds.length)).toEqual([...tofu.map((d) => d.keyIngredientIds.length)].sort((a, b) => a - b));

  const pair = dishesWith(cat, [byName('두부').id, byName('김치').id]);
  expect(names(pair).sort()).toEqual(['김치찌개', '두부김치', '부대찌개', '참치김치찌개']);
});

test('inactive dishes are left out', () => {
  const c = cloneCat();
  // 레몬이 들어가는 메뉴는 연어 스테이크 하나뿐이다
  c.dishes.find((d) => d.name === '연어 스테이크')!.isActive = false;
  expect(dishesWith(c, [byName('레몬').id])).toEqual([]);
  expect(findWithPage(c, '레몬')).toBeNull();
});

test('one page per ingredient that has a dish, pairs only with enough dishes', () => {
  const pages = withPages(cat);
  const singles = pages.filter((p) => p.ingredients.length === 1);
  const pairs = pages.filter((p) => p.ingredients.length === 2);
  expect(singles).toHaveLength(95);
  expect(pairs.length).toBeGreaterThan(20);
  expect(pairs.every((p) => p.dishes.length >= MIN_PAIR_DISHES)).toBe(true);
  expect(new Set(pages.map((p) => p.slug)).size).toBe(pages.length);
  // 김치·라면은 부대찌개 하나뿐이라 조합 페이지가 없다
  expect(pages.find((p) => p.slug === withSlug([byName('김치'), byName('라면')]))).toBeUndefined();
});

test('slug follows catalog order whichever way it is asked for', () => {
  const slug = withSlug([byName('달걀'), byName('양파')]);
  expect(slug).toBe('양파-달걀');
  expect(findWithPage(cat, '양파-달걀')!.slug).toBe('양파-달걀');
  expect(findWithPage(cat, '달걀-양파')!.slug).toBe('양파-달걀');
});

test('unknown, repeated or too many ingredients find nothing', () => {
  expect(findWithPage(cat, '없는재료')).toBeNull();
  expect(findWithPage(cat, '두부-두부')).toBeNull();
  expect(findWithPage(cat, '두부-김치-양파')).toBeNull();
  expect(findWithPage(cat, '')).toBeNull();
});

test('title picks the right particle', () => {
  expect(withParticle('두부')).toBe('로');
  expect(withParticle('달걀')).toBe('로');
  expect(withParticle('김')).toBe('으로');
  expect(withParticle('밥')).toBe('으로');
  const tofu = findWithPage(cat, '두부')!;
  expect(withTitle(tofu)).toBe(`두부로 만드는 요리 ${tofu.dishes.length}가지`);
  expect(withTitle(findWithPage(cat, '김치-두부')!)).toBe('두부, 김치로 만드는 요리 4가지');
});

test('single page links to its pairs, pair page links back to both singles', () => {
  const tofu = findWithPage(cat, '두부')!;
  const related = relatedWithPages(cat, tofu);
  expect(related.length).toBeGreaterThan(0);
  expect(related.every((p) => p.ingredients.length === 2 && p.ingredients.some((i) => i.name === '두부'))).toBe(true);

  const back = relatedWithPages(cat, findWithPage(cat, '김치-두부')!);
  expect(back.map((p) => p.slug).sort()).toEqual(['김치', '두부']);
});

test('dish links only to ingredients that have another dish', () => {
  const pages = withPagesForDish(cat, dishByName('김치찌개'));
  expect(pages.map((p) => p.slug)).toEqual(['김치', '돼지고기', '두부', '대파', '양파']);
  // 순두부는 순두부찌개 하나뿐이라 빠지고, 다른 메뉴가 있는 재료만 남는다
  expect(withPagesForDish(cat, dishByName('순두부찌개')).map((p) => p.slug)).toEqual(['달걀', '대파', '양파']);
});

test('the index lists every single-ingredient page once, grouped', () => {
  const idx = withIndex(cat);
  const listed = idx.flatMap((x) => x.pages.map((p) => p.slug));
  const singles = withPages(cat).filter((p) => p.ingredients.length === 1).map((p) => p.slug);
  expect(listed.sort()).toEqual([...singles].sort());
  for (const { group, pages } of idx) for (const p of pages) expect(p.ingredients[0].groupId).toBe(group.id);
});
