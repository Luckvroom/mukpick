import type { Catalog, CategoryId, Dish } from './types';

export interface DishMatch { dish: Dish; hitIds: string[]; missIds: string[]; ratio: number }

const staplesOf = (c: Catalog) => new Set(c.ingredients.filter((i) => i.isStaple).map((i) => i.id));
const stapleCache = new WeakMap<Catalog, Set<string>>();
function staples(c: Catalog) {
  let s = stapleCache.get(c);
  if (!s) { s = staplesOf(c); stapleCache.set(c, s); }
  return s;
}

/** 핵심 재료(기본 양념 제외) 중 냉장고에 있는 것과 없는 것, 맞는 비율 */
export function ratioOf(c: Catalog, dish: Dish, have: Set<string>) {
  const st = staples(c);
  const hitIds: string[] = [];
  const missIds: string[] = [];
  for (const id of dish.keyIngredientIds) {
    if (st.has(id)) continue;
    (have.has(id) ? hitIds : missIds).push(id);
  }
  const total = hitIds.length + missIds.length;
  return { hitIds, missIds, ratio: total ? hitIds.length / total : 0 };
}

export const koCollator = new Intl.Collator('ko');

// 이름 순서를 카탈로그마다 한 번만 계산해 두고 정렬에서는 정수만 비교
const rankCache = new WeakMap<Catalog, Map<string, number>>();
function nameRank(c: Catalog): Map<string, number> {
  let m = rankCache.get(c);
  if (!m) {
    const sorted = [...c.dishes].sort((a, b) => koCollator.compare(a.name, b.name));
    m = new Map(sorted.map((d, i) => [d.id, i]));
    rankCache.set(c, m);
  }
  return m;
}

/** 설계 9장: 비율 내림 → 없는 수 오름 → 맞은 수 내림 → 이름 오름 */
export function compareMatches(rank: Map<string, number>) {
  return (a: DishMatch, b: DishMatch): number =>
    b.ratio - a.ratio
    || a.missIds.length - b.missIds.length
    || b.hitIds.length - a.hitIds.length
    || rank.get(a.dish.id)! - rank.get(b.dish.id)!;
}

export function matchDishes(c: Catalog, ingredientIds: string[], categoryIds: CategoryId[]): DishMatch[] {
  const have = new Set(ingredientIds);
  const cats = new Set(categoryIds);
  const out: DishMatch[] = [];
  for (const dish of c.dishes) {
    if (!dish.isActive || !cats.has(dish.categoryId)) continue;
    const r = ratioOf(c, dish, have);
    if (r.hitIds.length > 0) out.push({ dish, ...r });
  }
  return out.sort(compareMatches(nameRank(c)));
}
