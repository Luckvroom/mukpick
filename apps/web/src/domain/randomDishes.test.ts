import { byName, cat } from '../test/catalog';
import { matchDishes } from './match';
import { newSeed, parseSeed, randomDishes } from './randomDishes';

const ids = (...names: string[]) => names.map((n) => byName(n).id);
const all = cat.categories.map((c) => c.id);
const names = (seed: number, fridge: string[]) => randomDishes(cat, fridge, seed).map((m) => m.dish.name);

test('draws from every category, not just one', () => {
  const fridge = ids('양파', '대파', '마늘', '달걀', '감자');
  const drawn = randomDishes(cat, fridge, 7);
  expect(new Set(drawn.map((m) => m.dish.categoryId)).size).toBeGreaterThan(1);
  expect(drawn.map((m) => m.dish.id).sort()).toEqual(matchDishes(cat, fridge, all).map((m) => m.dish.id).sort());
});

test('only has dishes that use something in the fridge', () => {
  for (const m of randomDishes(cat, ids('김치', '돼지고기'), 3)) expect(m.hitIds.length).toBeGreaterThan(0);
});

test('the same seed gives the same order and another seed a different one', () => {
  const fridge = ids('양파', '대파', '마늘', '달걀', '감자');
  expect(names(42, fridge)).toEqual(names(42, fridge));
  expect(names(42, fridge)).not.toEqual(names(43, fridge));
});

test('the order is not the usual best-match order', () => {
  const fridge = ids('양파', '대파', '마늘', '달걀', '감자');
  expect(names(42, fridge)).not.toEqual(matchDishes(cat, fridge, all).map((m) => m.dish.name));
});

test('nothing in the fridge gives nothing', () => {
  expect(randomDishes(cat, [], 1)).toEqual([]);
});

test('a new seed is a positive integer and avoids the current one', () => {
  for (const r of [0, 0.5, 0.999999]) expect(parseSeed(String(newSeed(undefined, () => r)))).not.toBeNull();
  expect(newSeed(6, () => 0.000000005)).not.toBe(6);
});

test('reads only positive whole numbers as a seed', () => {
  expect(parseSeed('15')).toBe(15);
  for (const bad of [null, '', '0', '-3', '1.5', 'abc']) expect(parseSeed(bad)).toBeNull();
});
