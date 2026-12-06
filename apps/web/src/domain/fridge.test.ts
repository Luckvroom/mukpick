import { byName, cat } from '../test/catalog';
import { searchableIds, toDisplayItems, type FridgeItem } from './fridge';

const known = (n: string): FridgeItem => ({ kind: 'known', ingredientId: byName(n).id, name: n, addedAt: '2026-12-06T00:00:00Z' });

test('known items carry catalog shape and kcal', () => {
  expect(toDisplayItems(cat, [known('양파')])[0]).toEqual({
    key: byName('양파').id, name: '양파', groupId: 'veg', shape: 'circle', color: '#EBCB9B', kcalPer100g: 40,
  });
});

test('custom items go to etc shelf as box', () => {
  const items: FridgeItem[] = [{ kind: 'custom', name: '당면', addedAt: '' }];
  expect(toDisplayItems(cat, items)[0]).toMatchObject({ key: 'custom:당면', name: '당면', groupId: 'etc', shape: 'box', kcalPer100g: null });
  expect(searchableIds(cat, items)).toEqual([]);
});

test('orphaned ids become custom', () => {
  const items: FridgeItem[] = [{ kind: 'known', ingredientId: 'gone-id', name: '당면', addedAt: '' }];
  expect(toDisplayItems(cat, items)[0]).toMatchObject({ name: '당면', groupId: 'etc', shape: 'box' });
  expect(searchableIds(cat, items)).toEqual([]);
});

test('inactive ingredient is treated as orphan', () => {
  const c = structuredClone(cat);
  c.ingredients.find((i) => i.name === '양파')!.isActive = false;
  expect(toDisplayItems(c, [known('양파')])[0].groupId).toBe('etc');
  expect(searchableIds(c, [known('양파')])).toEqual([]);
});

test('searchable ids keep known active ones', () => {
  expect(searchableIds(cat, [known('양파'), known('대파')])).toEqual([byName('양파').id, byName('대파').id]);
});
