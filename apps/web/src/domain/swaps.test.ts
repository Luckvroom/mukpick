import { cat } from '../test/catalog';
import { findSwap, ingredientByName, SWAPS, swapDesc, swapDishes, swapPath, swapsByIngredient, swapTitle } from './swaps';

test('every swap has a unique slug, at least two options and ratios', () => {
  expect(new Set(SWAPS.map((x) => x.slug)).size).toBe(SWAPS.length);
  for (const x of SWAPS) {
    expect(x.options.length, x.slug).toBeGreaterThanOrEqual(2);
    for (const o of x.options) expect(o.ratio && o.note && o.best, `${x.slug}: ${o.name}`).toBeTruthy();
  }
});

test('every linked ingredient name exists in the catalog', () => {
  for (const x of SWAPS) {
    if (x.ing) expect(ingredientByName(cat, x.ing), x.slug).toBeTruthy();
    for (const o of x.options) if (o.ing) expect(ingredientByName(cat, o.ing), `${x.slug}: ${o.name}`).toBeTruthy();
  }
});

test('titles use the word people search, 계란 for 달걀', () => {
  const egg = findSwap('계란-대신')!;
  expect(swapTitle(egg)).toBe('계란 대신 쓸 수 있는 재료 4가지 · 비율과 맛 차이 | 먹픽');
  expect(swapPath(egg.slug)).toBe(`/swap/${encodeURIComponent('계란-대신')}`);
  expect(swapDesc(findSwap('버터-대신')!)).toMatch(/^버터가 없을 때 식용유, 올리브유, 마가린 등으로 바꾸는 비율과 맛 차이를 정리했어요\. 버터는 /);
  expect(swapDesc(egg)).toMatch(/^계란이 없을 때 .+ 계란은 /);
});

test('lists dishes that use the ingredient, and maps ingredients back to their swap page', () => {
  const butter = findSwap('버터-대신')!;
  const id = ingredientByName(cat, '버터')!.id;
  const dishes = swapDishes(cat, butter);
  expect(dishes.length).toBeGreaterThan(0);
  expect(dishes.every((d) => d.keyIngredientIds.includes(id) || d.optionalIngredientIds.includes(id))).toBe(true);
  expect(swapDishes(cat, findSwap('맛술-대신')!)).toEqual([]);
  const by = swapsByIngredient(cat);
  expect(by.get(id)?.slug).toBe('버터-대신');
  expect(by.get(ingredientByName(cat, '마늘')!.id)?.slug).toBe('다진마늘-대신');
});
