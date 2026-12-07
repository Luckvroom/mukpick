import { matchDishes } from './match';
import type { Catalog, CategoryId } from './types';

/**
 * '랜덤'을 골랐을 때 찾아볼 음식 구분 하나.
 * 냉장고 재료로 메뉴가 하나라도 나오는 구분 중에서 뽑는다(없으면 전체에서).
 * exclude 는 다시 뽑을 때 지금 구분을 빼는 데 쓴다. 뽑을 구분이 그것뿐이면 그대로 돌려준다.
 */
export function pickRandomCategory(c: Catalog, ingredientIds: string[], exclude?: CategoryId, rnd: () => number = Math.random): CategoryId {
  const all = [...c.categories].sort((a, b) => a.sort - b.sort).map((x) => x.id);
  const withMenu = all.filter((id) => matchDishes(c, ingredientIds, [id]).length > 0);
  const base = withMenu.length > 0 ? withMenu : all;
  const others = base.filter((id) => id !== exclude);
  const pool = others.length > 0 ? others : base;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
}
