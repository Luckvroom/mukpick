import { byName, cat, cloneCat } from '../test/catalog';
import { normalizeName, resolveIngredient } from './aliases';

test('alias with spaces resolves to canonical', () => {
  expect(resolveIngredient(cat, '  계란 ')).toEqual({ kind: 'known', ingredientId: byName('달걀').id, name: '달걀' });
});
test('exact name resolves', () => {
  expect(resolveIngredient(cat, '두부')).toMatchObject({ kind: 'known', name: '두부' });
});
test('unknown becomes custom', () => {
  expect(resolveIngredient(cat, '당면')).toEqual({ kind: 'custom', name: '당면' });
});
test('blank is invalid', () => {
  expect(resolveIngredient(cat, '   ')).toEqual({ kind: 'invalid', reason: 'empty' });
});
test('13 chars too long, 12 ok', () => {
  expect(resolveIngredient(cat, '가'.repeat(13))).toEqual({ kind: 'invalid', reason: 'too_long' });
  expect(resolveIngredient(cat, '가'.repeat(12)).kind).toBe('custom');
});
test('collapses inner spaces', () => {
  expect(normalizeName('대  파')).toBe('대 파');
});
test('NFD input is normalized to NFC', () => {
  expect(resolveIngredient(cat, '두부'.normalize('NFD'))).toMatchObject({ kind: 'known', name: '두부' });
});
test('inactive ingredient name becomes custom', () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.name === '두부')!.isActive = false;
  expect(resolveIngredient(c, '두부')).toEqual({ kind: 'custom', name: '두부' });
});
