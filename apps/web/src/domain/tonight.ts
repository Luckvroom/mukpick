// 첫 화면 '오늘 저녁 바로 해결': 아무것도 고르지 않아도 한국 날짜마다 정해지는 저녁 메뉴 차례.
import { fnv1a32 } from './hash';
import { MEAL_CATEGORIES, MIN_MEAL_KCAL } from './plans';
import { seeded } from './randomDishes';
import type { Catalog, Dish } from './types';

/**
 * 저녁 한 끼가 되는 메뉴를 그날의 순서로 돌려준다(같은 날이면 같은 순서).
 * 냉장고에 재료가 있으면 1가지 이하만 모자란 메뉴를 앞에 둔다(그 안의 순서는 날마다 바뀐다).
 */
export function tonightDishes(c: Catalog, day: string, ingredientIds: string[]): Dish[] {
  const out = c.dishes
    .filter((d) => d.isActive && MEAL_CATEGORIES.includes(d.categoryId) && d.kcalPerServing >= MIN_MEAL_KCAL && (d.steps?.length ?? 0) > 0)
    .sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const rnd = seeded(fnv1a32(`tonight:${day}`));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (ingredientIds.length === 0) return out;
  const have = new Set(ingredientIds);
  const near = (d: Dish) => {
    const missing = d.keyIngredientIds.filter((id) => !have.has(id)).length;
    return missing <= 1 && missing < d.keyIngredientIds.length;
  };
  return [...out.filter(near), ...out.filter((d) => !near(d))];
}
