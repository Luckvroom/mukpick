import { byName, cat, cloneCat } from '../test/catalog';
import { categoryCollection, collectionPath, collections, findCollection, pickDish } from './collections';

const names = (slug: string, c = cat) => findCollection(c, slug)!.dishes.map((d) => d.name);

test('one collection per category, then the rule based ones', () => {
  const all = collections(cat);
  expect(all.slice(0, 5).map((x) => x.slug)).toEqual(['양식', '일식', '한식', '다이어트식', '군것질']);
  expect(all.map((x) => x.slug)).toEqual(expect.arrayContaining(['300kcal-이하', '500kcal-이하', '재료-3개-이하', '밥-요리', '면-요리', '국-찌개']));
  expect(all.reduce((n, x) => n + (x.slug.includes('-') || x.situation ? 0 : x.dishes.length), 0)).toBe(cat.dishes.length);
  expect(new Set(all.map((x) => x.slug)).size).toBe(all.length);
});

test('title carries the count', () => {
  const korean = findCollection(cat, '한식')!;
  expect(korean.title).toBe(`한식 메뉴 ${korean.dishes.length}가지`);
  const low = findCollection(cat, '300kcal-이하')!;
  expect(low.title).toBe(`300kcal 이하 요리 ${low.dishes.length}가지`);
});

test('calorie lists hold only dishes under the limit, lowest first', () => {
  const low = findCollection(cat, '300kcal-이하')!.dishes;
  expect(low.every((d) => d.kcalPerServing <= 300)).toBe(true);
  expect(low.map((d) => d.kcalPerServing)).toEqual([...low.map((d) => d.kcalPerServing)].sort((a, b) => a - b));
  expect(names('300kcal-이하')).toContain('미소시루');
  expect(names('300kcal-이하')).not.toContain('김치찌개');
  expect(names('500kcal-이하')).toContain('김치찌개');
});

test('few ingredient list counts key ingredients', () => {
  const few = findCollection(cat, '재료-3개-이하')!.dishes;
  expect(few.every((d) => d.keyIngredientIds.length <= 3)).toBe(true);
  expect(few[0].keyIngredientIds).toHaveLength(1);
  expect(names('재료-3개-이하')).not.toContain('김치찌개');
});

test('rice, noodle and soup lists', () => {
  expect(names('밥-요리')).toEqual(expect.arrayContaining(['김치볶음밥', '규동', '짜장밥']));
  expect(findCollection(cat, '밥-요리')!.dishes.every((d) => d.keyIngredientIds.includes(byName('밥').id))).toBe(true);
  expect(names('면-요리')).toEqual(expect.arrayContaining(['까르보나라', '야키우동', '잔치국수', '바지락칼국수', '라볶이']));
  expect(names('면-요리')).not.toContain('잡채');
  expect(names('국-찌개')).toEqual(expect.arrayContaining(['김치찌개', '미역국', '미소시루', '감자 수프', '닭볶음탕']));
  expect(names('국-찌개')).not.toContain('잔치국수');
});

test('inactive dishes drop out and an emptied collection disappears', () => {
  const c = cloneCat();
  for (const d of c.dishes) if (d.categoryId === 'snack') d.isActive = false;
  expect(findCollection(c, '군것질')).toBeNull();
  expect(categoryCollection(c, 'snack')).toBeNull();
  expect(names('재료-3개-이하', c)).not.toContain('감자튀김');
});

test('category collection and path', () => {
  expect(categoryCollection(cat, 'korean')!.slug).toBe('한식');
  expect(collectionPath('300kcal-이하')).toBe(`/list/${encodeURIComponent('300kcal-이하')}`);
  expect(findCollection(cat, '없는모음')).toBeNull();
});

test('pick a dish from all or from the chosen categories', () => {
  const active = cat.dishes.filter((d) => d.isActive);
  expect(pickDish(cat, [], undefined, () => 0)).toBe(active[0]);
  expect(pickDish(cat, [], undefined, () => 0.999999)).toBe(active[active.length - 1]);
  for (const r of [0, 0.3, 0.6, 0.99]) expect(pickDish(cat, ['snack'], undefined, () => r)!.categoryId).toBe('snack');
});

test('picking again never returns the same dish while another exists', () => {
  const first = pickDish(cat, ['korean'], undefined, () => 0)!;
  for (const r of [0, 0.5, 0.99]) expect(pickDish(cat, ['korean'], first.id, () => r)!.id).not.toBe(first.id);

  const c = cloneCat();
  const only = c.dishes.filter((d) => d.categoryId === 'snack');
  only.slice(1).forEach((d) => { d.isActive = false; });
  expect(pickDish(c, ['snack'], only[0].id)!.id).toBe(only[0].id);
  only[0].isActive = false;
  expect(pickDish(c, ['snack'])).toBeNull();
});
