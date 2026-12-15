// 이번 주 장보기 목록: 이번 주 식단(오늘부터 일요일까지)에 필요한데 냉장고에 없는 재료를 모은다.
// 기본 양념은 식단의 '없는 재료' 에 이미 빠져 있다.
import type { Catalog, Dish, Ingredient } from './types';
import type { DayPlan } from './weekly';

export interface ShoppingItem {
  ingredient: Ingredient;
  /** 이 재료가 들어가는 이번 주 메뉴(요일 순) */
  uses: { day: DayPlan; dish: Dish }[];
}

/** days 는 월→일 순서. fromIndex 부터(지난 요일은 빼고) 모은다. 많이 쓰이는 재료부터 */
export function shoppingList(c: Catalog, days: DayPlan[], fromIndex = 0): ShoppingItem[] {
  const ing = new Map(c.ingredients.map((i) => [i.id, i]));
  const items = new Map<string, ShoppingItem>();
  for (const day of days.slice(Math.max(0, fromIndex))) {
    if (!day.dish) continue;
    for (const id of day.missIds) {
      const ingredient = ing.get(id);
      if (!ingredient) continue;
      const item = items.get(id) ?? { ingredient, uses: [] };
      item.uses.push({ day, dish: day.dish });
      items.set(id, item);
    }
  }
  return [...items.values()].sort((a, b) => b.uses.length - a.uses.length || a.ingredient.sort - b.ingredient.sort);
}

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
export const dayName = (weekday: number) => DAY_NAMES[weekday] ?? '';

/** 카톡 등에 붙여 넣을 글 */
export function shoppingText(items: ShoppingItem[], url: string): string {
  const lines = items.map((x) => `- ${x.ingredient.name} (${x.uses.map((u) => `${dayName(u.day.weekday)} ${u.dish.name}`).join(', ')})`);
  return ['이번 주 장보기 목록', ...lines, '', `먹픽에서 만든 목록이에요 ${url}`].join('\n');
}
