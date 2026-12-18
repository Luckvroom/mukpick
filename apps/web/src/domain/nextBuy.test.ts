import { byName, cat, cloneCat, ids } from '../test/catalog';
import { ratioOf } from './match';
import { suggestNextBuy } from './nextBuy';

test('nothing to suggest for an empty fridge', () => {
  expect(suggestNextBuy(cat, [])).toEqual([]);
});

test('suggests the ingredient that completes a dish', () => {
  // 된장, 두부가 있으면 대파 하나로 미소시루가 된다
  const out = suggestNextBuy(cat, ids('된장', '두부'), 10);
  const green = out.find((s) => s.ingredient.name === '대파')!;
  expect(green.dishes.map((d) => d.name)).toContain('미소시루');
});

test('every suggested dish is exactly one ingredient short, and that ingredient is the suggestion', () => {
  const fridge = ids('달걀', '밥', '양파', '대파', '김치');
  const have = new Set(fridge);
  const out = suggestNextBuy(cat, fridge, 50);
  expect(out.length).toBeGreaterThan(0);
  for (const s of out) {
    expect(have.has(s.ingredient.id)).toBe(false);
    for (const d of s.dishes) expect(ratioOf(cat, d, have).missIds).toEqual([s.ingredient.id]);
  }
});

test('most dishes first, and no more than the limit', () => {
  const out = suggestNextBuy(cat, ids('달걀', '밥', '양파', '대파', '김치'), 50);
  const counts = out.map((s) => s.dishes.length);
  expect(counts).toEqual([...counts].sort((a, b) => b - a));
  expect(suggestNextBuy(cat, ids('달걀', '밥', '양파', '대파', '김치'), 2)).toHaveLength(Math.min(2, out.length));
});

test('an ingredient that only opens dishes unrelated to the fridge is left out', () => {
  // 감자튀김은 감자만 있으면 되지만, 냉장고의 김과는 상관이 없다
  const out = suggestNextBuy(cat, ids('김'), 50);
  expect(out.find((s) => s.ingredient.name === '감자')).toBeUndefined();
  expect(out.find((s) => s.ingredient.name === '사과')).toBeUndefined();
});

test('inactive dishes and ingredients are not suggested', () => {
  const c = cloneCat();
  c.dishes.find((d) => d.name === '미소시루')!.isActive = false;
  const out = suggestNextBuy(c, ids('된장', '두부'), 50);
  expect(out.flatMap((s) => s.dishes.map((d) => d.name))).not.toContain('미소시루');

  const c2 = cloneCat();
  c2.ingredients.find((i) => i.id === byName('대파').id)!.isActive = false;
  expect(suggestNextBuy(c2, ids('된장', '두부'), 50).find((s) => s.ingredient.name === '대파')).toBeUndefined();
});

test('only dishes in the chosen categories count when categories are given', () => {
  const fridge = ids('달걀', '밥', '양파', '대파', '김치');
  const out = suggestNextBuy(cat, fridge, 50, ['korean']);
  expect(out.length).toBeGreaterThan(0);
  for (const s of out) for (const d of s.dishes) expect(d.categoryId).toBe('korean');
  const all = suggestNextBuy(cat, fridge, 50).flatMap((s) => s.dishes);
  expect(all.some((d) => d.categoryId !== 'korean')).toBe(true);
});
