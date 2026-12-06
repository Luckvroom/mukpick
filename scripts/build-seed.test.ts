import { v5 as uuidv5 } from 'uuid';
import { buildCatalog, loadPrototype, MUKPICK_NS, toSeedSql } from './build-seed';

const cat = buildCatalog(loadPrototype('prototype/data.js'));
const byName = (n: string) => cat.ingredients.find((i) => i.name === n)!;

test('carries all prototype rows', () => {
  expect(cat.ingredients).toHaveLength(58);
  expect(cat.dishes).toHaveLength(71);
  expect(cat.dayThemes).toHaveLength(7);
  expect(cat.categories.map((c) => c.id)).toEqual(['western', 'japanese', 'korean', 'diet', 'snack']);
});

test('every dish ingredient exists', () => {
  const ids = new Set(cat.ingredients.map((i) => i.id));
  cat.dishes.forEach((d) => d.keyIngredientIds.forEach((id) => expect(ids.has(id)).toBe(true)));
});

test('ids are stable', () => {
  expect(byName('달걀').id).toBe(uuidv5('ingredient:달걀', MUKPICK_NS));
  expect(cat.dishes.find((d) => d.name === '김치찌개')!.id).toBe(uuidv5('dish:김치찌개', MUKPICK_NS));
});

test('prototype calories carried with source flag', () => {
  expect(byName('양파').kcalPer100g).toBe(40);
  expect(byName('양파').nutritionSource).toBe('prototype-estimate');
  expect(cat.dishes.find((d) => d.name === '김치찌개')!.kcalPerServing).toBe(350);
});

test('kcal notes by dish type', () => {
  const note = (n: string) => cat.dishes.find((d) => d.name === n)!.kcalNote;
  expect(note('김치찌개')).toBe('밥 제외');
  expect(note('규동')).toBe('밥 포함');
  expect(note('감자튀김')).toBeNull();
});

test('slug keeps hangul and dashes spaces', () => {
  expect(cat.dishes.find((d) => d.name === '토마토 파스타')!.slug).toBe('토마토-파스타');
});

test('seed aliases', () => {
  expect(cat.aliases['계란']).toBe(byName('달걀').id);
  expect(cat.aliases['쪽파']).toBe(byName('대파').id);
});

test('sunday theme carries max kcal', () => {
  expect(cat.dayThemes.find((t) => t.weekday === 0)).toMatchObject({ maxKcal: 400, categoryIds: ['korean', 'diet'] });
});

test('seed sql upserts every table', () => {
  const sql = toSeedSql(cat);
  for (const t of ['ingredient_groups', 'ingredients', 'ingredient_aliases', 'categories', 'dishes', 'dish_ingredients', 'day_themes'])
    expect(sql).toContain(`insert into ${t}`);
  expect(sql).toContain("'김치찌개'");
  expect(sql).toContain('insert into dish_ingredients (dish_id, ingredient_id, is_key, sort)');
});
