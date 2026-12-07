import { byName, cat } from '../test/catalog';
import { matchDishes } from './match';
import { pickRandomCategory } from './randomCategory';

const ids = (...names: string[]) => names.map((n) => byName(n).id);
const all = cat.categories.map((c) => c.id);

test('picks only categories that have a menu for the fridge', () => {
  const fridge = ids('김치', '돼지고기');
  const withMenu = all.filter((id) => matchDishes(cat, fridge, [id]).length > 0);
  expect(withMenu.length).toBeGreaterThan(0);
  expect(withMenu.length).toBeLessThan(all.length);
  for (const r of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) expect(withMenu).toContain(pickRandomCategory(cat, fridge, undefined, () => r));
});

test('can reach every category that has a menu', () => {
  const fridge = ids('양파', '대파', '마늘', '달걀', '감자');
  const withMenu = all.filter((id) => matchDishes(cat, fridge, [id]).length > 0);
  const seen = new Set(Array.from({ length: 50 }, (_, i) => pickRandomCategory(cat, fridge, undefined, () => i / 50)));
  expect([...seen].sort()).toEqual([...withMenu].sort());
});

test('a redraw avoids the current category when another one is possible', () => {
  const fridge = ids('양파', '대파', '마늘', '달걀', '감자');
  for (const r of [0, 0.3, 0.6, 0.999]) expect(pickRandomCategory(cat, fridge, 'korean', () => r)).not.toBe('korean');
});

test('falls back to any category when nothing matches', () => {
  for (const r of [0, 0.5, 0.999]) expect(all).toContain(pickRandomCategory(cat, [], undefined, () => r));
});

test('keeps the only possible category on redraw', () => {
  const only = { ...cat, categories: cat.categories.filter((c) => c.id === 'korean') };
  expect(pickRandomCategory(only, ids('김치'), 'korean', () => 0.5)).toBe('korean');
});
