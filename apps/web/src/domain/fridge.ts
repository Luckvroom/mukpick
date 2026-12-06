import type { Catalog, Ingredient, ShapeKind } from './types';

// name: 넣을 때의 재료 이름(카탈로그에서 사라져도 표시할 수 있게)
export type FridgeItem =
  | { kind: 'known'; ingredientId: string; name: string; addedAt: string }
  | { kind: 'custom'; name: string; addedAt: string };

export type DisplayItem = { key: string; name: string; groupId: string; shape: ShapeKind; color: string; kcalPer100g: number | null };

export const CUSTOM_GROUP = 'etc';
const CUSTOM_LOOK = { shape: 'box' as ShapeKind, color: '#E8E2D6' };

const activeIndex = new WeakMap<Catalog, Map<string, Ingredient>>();
export function activeIngredients(c: Catalog): Map<string, Ingredient> {
  let m = activeIndex.get(c);
  if (!m) { m = new Map(c.ingredients.filter((i) => i.isActive).map((i) => [i.id, i])); activeIndex.set(c, m); }
  return m;
}

export const itemKey = (item: FridgeItem) => (item.kind === 'known' ? item.ingredientId : `custom:${item.name}`);

export function toDisplayItems(c: Catalog, items: FridgeItem[]): DisplayItem[] {
  const idx = activeIngredients(c);
  return items.map((item) => {
    const ing = item.kind === 'known' ? idx.get(item.ingredientId) : undefined;
    if (ing) return { key: ing.id, name: ing.name, groupId: ing.groupId, shape: ing.shape, color: ing.color, kcalPer100g: ing.kcalPer100g };
    return { key: itemKey(item), name: item.name, groupId: CUSTOM_GROUP, ...CUSTOM_LOOK, kcalPer100g: null };
  });
}

export function searchableIds(c: Catalog, items: FridgeItem[]): string[] {
  const idx = activeIngredients(c);
  return items.flatMap((i) => (i.kind === 'known' && idx.has(i.ingredientId) ? [i.ingredientId] : []));
}
