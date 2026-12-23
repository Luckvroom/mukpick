// 결과 공유 카드(/share?i=김치,두부,달걀): 냉장고 재료를 주소에 담아 보내면, 받은 사람이 같은 결과를 바로 본다.
// 로그인도 서버 저장도 없다. 주소에는 재료 이름만 들어가고, 메뉴는 받은 기기가 카탈로그로 다시 계산한다.
import { matchDishes } from './match';
import type { Catalog, Ingredient } from './types';

/** 주소가 너무 길어지지 않게, 담는 재료 수의 상한 */
export const SHARE_MAX = 20;
const SEP = ',';

const bySort = (a: Ingredient, b: Ingredient) => a.sort - b.sort || (a.name < b.name ? -1 : 1);
// 기본 양념(소금·간장 등)은 메뉴 계산에 쓰지 않으니 담지 않는다. 이름에 ',' 가 있는 재료도 뺀다(나눌 수 없다)
const shareable = (i: Ingredient) => i.isActive && !i.isStaple && !i.name.includes(SEP);

/** 냉장고 재료 id → 공유할 재료(카탈로그 순서, 최대 SHARE_MAX 개) */
export function shareIngredients(c: Catalog, ingredientIds: string[]): Ingredient[] {
  const want = new Set(ingredientIds);
  return c.ingredients.filter((i) => want.has(i.id) && shareable(i)).sort(bySort).slice(0, SHARE_MAX);
}

export const sharePath = (ingredients: Ingredient[]) =>
  `/share?i=${encodeURIComponent(ingredients.map((i) => i.name).join(SEP))}`;

/** 주소의 i 값 → 재료. 모르는 이름·중복은 버린다 */
export function parseShare(c: Catalog, raw: string | null): Ingredient[] {
  if (!raw) return [];
  const byName = new Map(c.ingredients.filter(shareable).map((i) => [i.name, i]));
  const out = new Map<string, Ingredient>();
  for (const name of raw.split(SEP).map((s) => s.trim())) {
    const i = byName.get(name);
    if (i) out.set(i.id, i);
  }
  return [...out.values()].sort(bySort).slice(0, SHARE_MAX);
}

/** 모든 음식 구분에서 지금 바로 만들 수 있는 메뉴(공유 카드에 보여 줄 것) */
export function readyDishes(c: Catalog, ingredientIds: string[]) {
  return matchDishes(c, ingredientIds, c.categories.map((x) => x.id)).filter((m) => m.missIds.length === 0).map((m) => m.dish);
}

/** "김치, 두부, 달걀" (많으면 "김치, 두부, 달걀 외 4가지") */
export function shareNames(ingredients: Ingredient[], shown = 3): string {
  const names = ingredients.map((i) => i.name);
  return names.length > shown ? `${names.slice(0, shown).join(', ')} 외 ${names.length - shown}가지` : names.join(', ');
}

/** 공유 창·카톡에 함께 가는 글 */
export function shareText(ingredients: Ingredient[], ready: number): string {
  return ready > 0
    ? `내 냉장고(${shareNames(ingredients)})로 지금 바로 만들 수 있는 메뉴 ${ready}개`
    : `내 냉장고(${shareNames(ingredients)})로 뭐 해 먹지?`;
}
