import { cat as catalog } from '../test/catalog';
import { tonightDishes } from './tonight';

test('same order all day, another order the next day, only dinner-sized dishes with steps', () => {
  const a = tonightDishes(catalog, '2026-12-16', []);
  expect(a.length).toBeGreaterThan(20);
  expect(tonightDishes(catalog, '2026-12-16', []).map((d) => d.id)).toEqual(a.map((d) => d.id));
  expect(tonightDishes(catalog, '2026-12-17', []).map((d) => d.id)).not.toEqual(a.map((d) => d.id));
  expect(a.every((d) => d.isActive && d.categoryId !== 'snack' && d.kcalPerServing >= 250 && d.steps!.length > 0)).toBe(true);
});

test('dishes missing at most one ingredient come first', () => {
  const kimchi = catalog.dishes.find((d) => d.name === '김치찌개')!;
  const list = tonightDishes(catalog, '2026-12-16', kimchi.keyIngredientIds);
  const missing = list.map((d) => d.keyIngredientIds.filter((id) => !kimchi.keyIngredientIds.includes(id)).length);
  expect(missing[0]).toBeLessThanOrEqual(1);
  expect(list).toHaveLength(tonightDishes(catalog, '2026-12-16', []).length);
  const firstFar = list.findIndex((_, i) => missing[i] > 1);
  expect(list.indexOf(kimchi)).toBeLessThan(firstFar);
});
