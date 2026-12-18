// "하나만 더 있으면": 냉장고 재료에 재료 하나를 더하면 바로 만들 수 있게 되는 메뉴를 재료별로 모은다.
import { activeIngredients } from './fridge';
import { ratioOf } from './match';
import type { Catalog, CategoryId, Dish, Ingredient } from './types';

export interface BuySuggestion {
  ingredient: Ingredient;
  /** 이 재료만 더 있으면 재료가 다 갖춰지는 메뉴. 냉장고 재료를 많이 쓰는 것부터 */
  dishes: Dish[];
}

/**
 * 재료가 딱 하나 모자란 메뉴를 모자란 재료별로 묶어, 메뉴가 많이 열리는 재료부터 돌려준다.
 * 냉장고 재료를 하나도 쓰지 않는 메뉴(감자만 있으면 되는 감자튀김 등)만 열리는 재료는 뺀다. 냉장고와 상관없는 추천이라서다.
 * categoryIds 를 주면 그 음식 구분의 메뉴만 센다(찾은 메뉴 화면에서 고른 구분에 맞춘다).
 */
export function suggestNextBuy(c: Catalog, ingredientIds: string[], limit = 3, categoryIds?: CategoryId[]): BuySuggestion[] {
  if (ingredientIds.length === 0) return [];
  const have = new Set(ingredientIds);
  const cats = categoryIds ? new Set(categoryIds) : null;
  const active = activeIngredients(c);
  const byIngredient = new Map<string, { dish: Dish; hits: number }[]>();
  for (const dish of c.dishes) {
    if (!dish.isActive || (cats && !cats.has(dish.categoryId))) continue;
    const r = ratioOf(c, dish, have);
    if (r.missIds.length !== 1 || !active.has(r.missIds[0])) continue;
    const list = byIngredient.get(r.missIds[0]) ?? [];
    list.push({ dish, hits: r.hitIds.length });
    byIngredient.set(r.missIds[0], list);
  }
  return [...byIngredient.entries()]
    .filter(([, list]) => list.some((x) => x.hits > 0))
    .map(([id, list]) => ({
      ingredient: active.get(id)!,
      dishes: list.sort((a, b) => b.hits - a.hits || (a.dish.name < b.dish.name ? -1 : 1)).map((x) => x.dish),
    }))
    .sort((a, b) => b.dishes.length - a.dishes.length || a.ingredient.sort - b.ingredient.sort)
    .slice(0, limit);
}
