// 재료별 페이지(/with/두부, /with/달걀-양파): 그 재료가 모두 들어가는 메뉴 모음.
// 화면(features/with)과 빌드 때 미리 만드는 HTML(scripts/prerender.ts)이 같은 규칙을 쓴다.
import type { Catalog, Dish, Ingredient, IngredientGroup } from './types';

export interface WithPage {
  /** 주소에 쓰는 이름. 재료 이름을 카탈로그 순서대로 '-' 로 잇는다 */
  slug: string;
  ingredients: Ingredient[];
  /** 재료가 모두 핵심 재료로 들어가는 메뉴. 재료 수가 적은 것부터 */
  dishes: Dish[];
}

/** 두 재료 조합은 메뉴가 이만큼 나올 때만 페이지를 만든다(메뉴 하나짜리 조합은 내용이 빈약하다) */
export const MIN_PAIR_DISHES = 2;

const SEP = '-';
// 주소에서 재료를 '-' 로 나누므로, 이름에 '-' 나 공백, '/' 가 있는 재료는 페이지를 만들지 않는다
const usable = (i: Ingredient) => i.isActive && !/[-\s/]/.test(i.name);
const bySort = (a: Ingredient, b: Ingredient) => a.sort - b.sort || (a.name < b.name ? -1 : 1);

export const withSlug = (ingredients: Ingredient[]) => [...ingredients].sort(bySort).map((i) => i.name).join(SEP);
export const withPath = (slug: string) => `/with/${encodeURIComponent(slug)}`;

/** 받침이 없거나 ㄹ 받침이면 '로', 그 밖에는 '으로' (한글이 아니면 '로') */
export function withParticle(word: string): '로' | '으로' {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return '로';
  const jong = code % 28;
  return jong === 0 || jong === 8 ? '로' : '으로';
}

/** "두부로 만드는 요리 6가지", "달걀, 양파로 만드는 요리 4가지" */
export function withTitle(p: WithPage): string {
  const names = p.ingredients.map((i) => i.name);
  return `${names.join(', ')}${withParticle(names[names.length - 1])} 만드는 요리 ${p.dishes.length}가지`;
}

export function dishesWith(c: Catalog, ingredientIds: string[]): Dish[] {
  return c.dishes
    .filter((d) => d.isActive && ingredientIds.every((id) => d.keyIngredientIds.includes(id)))
    .sort((a, b) => a.keyIngredientIds.length - b.keyIngredientIds.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

function page(c: Catalog, ingredients: Ingredient[]): WithPage {
  const sorted = [...ingredients].sort(bySort);
  return { slug: withSlug(sorted), ingredients: sorted, dishes: dishesWith(c, sorted.map((i) => i.id)) };
}

/** 미리 만들 페이지 전부: 메뉴가 있는 재료 하나씩 + 메뉴가 MIN_PAIR_DISHES 개 이상인 두 재료 조합 */
export function withPages(c: Catalog): WithPage[] {
  const list = c.ingredients.filter(usable).sort(bySort);
  const singles = list.map((i) => page(c, [i])).filter((p) => p.dishes.length > 0);
  const pairs: WithPage[] = [];
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      const p = page(c, [list[a], list[b]]);
      if (p.dishes.length >= MIN_PAIR_DISHES) pairs.push(p);
    }
  }
  return [...singles, ...pairs];
}

/** 주소의 이름으로 페이지를 찾는다. 재료 순서가 달라도 찾고, 메뉴가 하나도 없으면 null */
export function findWithPage(c: Catalog, slug: string): WithPage | null {
  const names = slug.split(SEP);
  if (names.length < 1 || names.length > 2 || new Set(names).size !== names.length) return null;
  const found = names.map((n) => c.ingredients.find((i) => usable(i) && i.name === n));
  if (found.some((i) => !i)) return null;
  const p = page(c, found as Ingredient[]);
  return p.dishes.length > 0 ? p : null;
}

/** 이어서 볼 페이지: 재료 하나면 그 재료가 들어간 조합들, 조합이면 각 재료 페이지 */
export function relatedWithPages(c: Catalog, p: WithPage): WithPage[] {
  const all = withPages(c);
  if (p.ingredients.length === 1) {
    const id = p.ingredients[0].id;
    return all.filter((o) => o.ingredients.length === 2 && o.ingredients.some((i) => i.id === id))
      .sort((a, b) => b.dishes.length - a.dishes.length);
  }
  const ids = new Set(p.ingredients.map((i) => i.id));
  return all.filter((o) => o.ingredients.length === 1 && ids.has(o.ingredients[0].id));
}

/** 이 메뉴에 들어가는 재료 가운데, 재료 페이지가 있는 것 */
export function withPagesForDish(c: Catalog, d: Dish): WithPage[] {
  return d.keyIngredientIds
    .map((id) => c.ingredients.find((i) => i.id === id))
    .filter((i): i is Ingredient => !!i && usable(i))
    .map((i) => page(c, [i]))
    .filter((p) => p.dishes.length > 1); // 이 메뉴 하나뿐인 재료는 갈 곳이 없다
}

export const WITH_INDEX_PATH = '/with';

/** 재료 모아보기(/with): 메뉴가 있는 재료 하나짜리 페이지를 재료 묶음(채소, 고기·해산물 …)별로 */
export function withIndex(c: Catalog): { group: IngredientGroup; pages: WithPage[] }[] {
  const singles = withPages(c).filter((p) => p.ingredients.length === 1);
  return [...c.groups].sort((a, b) => a.sort - b.sort)
    .map((group) => ({ group, pages: singles.filter((p) => p.ingredients[0].groupId === group.id) }))
    .filter((x) => x.pages.length > 0);
}
