import { byName, cat, cloneCat, ids } from '../test/catalog';
import { parseShare, readyDishes, SHARE_MAX, shareIngredients, shareNames, sharePath, shareText } from './share';

test('round trip: fridge ids to a path and back to the same ingredients', () => {
  const ings = shareIngredients(cat, ids('두부', '김치', '달걀'));
  const path = sharePath(ings);
  expect(path.startsWith('/share?i=')).toBe(true);
  const raw = new URLSearchParams(path.split('?')[1]).get('i');
  expect(parseShare(cat, raw).map((i) => i.id)).toEqual(ings.map((i) => i.id));
});

test('staples are left out of the shared list', () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.id === byName('양파').id)!.isStaple = true;
  const out = shareIngredients(c, ids('두부', '양파'));
  expect(out.map((i) => i.name)).toEqual(['두부']);
});

test('unknown names, duplicates and empty values are dropped', () => {
  expect(parseShare(cat, null)).toEqual([]);
  expect(parseShare(cat, '')).toEqual([]);
  expect(parseShare(cat, '두부,없는재료,두부, 김치 ').map((i) => i.name).sort()).toEqual(['김치', '두부'].sort());
});

test('inactive ingredients are not accepted', () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.id === byName('두부').id)!.isActive = false;
  expect(parseShare(c, '두부,김치').map((i) => i.name)).toEqual(['김치']);
});

test('no more than the cap', () => {
  const all = cat.ingredients.filter((i) => i.isActive && !i.isStaple).map((i) => i.id);
  expect(shareIngredients(cat, all)).toHaveLength(SHARE_MAX);
  expect(parseShare(cat, cat.ingredients.map((i) => i.name).join(','))).toHaveLength(SHARE_MAX);
});

test('ready dishes need nothing more, across every category', () => {
  const fridge = ids('김치', '돼지고기', '두부', '대파', '양파', '당근');
  const out = readyDishes(cat, fridge);
  expect(out.map((d) => d.name)).toContain('김치찌개');
  const have = new Set(fridge);
  const staples = new Set(cat.ingredients.filter((i) => i.isStaple).map((i) => i.id));
  for (const d of out) for (const id of d.keyIngredientIds) expect(have.has(id) || staples.has(id)).toBe(true);
});

test('names and text', () => {
  const ings = shareIngredients(cat, ids('김치', '두부', '달걀', '양파', '대파'));
  expect(shareNames(ings)).toMatch(/ 외 2가지$/);
  expect(shareText(ings, 7)).toMatch(/^내 냉장고\(.+\)로 지금 바로 만들 수 있는 메뉴 7개$/);
  expect(shareText(ings, 0)).toMatch(/로 뭐 해 먹지\?$/);
});
