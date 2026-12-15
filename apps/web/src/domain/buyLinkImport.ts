// 관리자: 쿠팡 파트너스 링크를 여러 개 한 번에 넣는다.
// 메뉴 밀키트 링크도 같은 방식("김치찌개, https://link.coupang.com/a/…").
// 받는 글: "양파, https://link.coupang.com/a/…" 같은 줄, 또는 링크 정리용 CSV(순위,재료,…,파트너스 링크) 를 통째로.
// 줄마다 재료 이름 칸과 파트너스 링크 칸을 찾아 짝짓는다. 제목 줄이나 링크를 아직 안 채운 줄은 건너뛴다.
import { normalizeBuyUrl } from './buyLink';
import type { Catalog, Dish, Ingredient } from './types';

/** 링크를 붙일 수 있는 것(재료 또는 메뉴) */
export interface Linkable { id: string; name: string }

export interface LinkPlan<T extends Linkable> {
  /** 저장할 것(새 링크, 또는 다른 링크로 바꿈) */
  updates: { item: T; url: string; replaces: string | null }[];
  /** 이미 같은 링크라 그대로 둘 이름 */
  same: string[];
  /** 찾았지만 줄에 파트너스 링크가 비어 있는 이름 */
  empty: string[];
  /** 링크는 있는데 무엇인지 못 찾은 줄의 이름 칸 */
  unknown: string[];
  /** 파트너스 링크 모양이 아닌 링크가 붙은 이름 */
  invalid: string[];
}

const PARTNERS = /^https?:\/\/link\.coupang\.com\//i;
const clean = (s: string) => s.replace(/^\uFEFF/, '').trim().replace(/^"(.*)"$/, '$1').trim();
// 쉼표·탭으로 나누고, "양파 https://…" 처럼 띄어 쓴 링크도 따로 뗀다
const cellsOf = (line: string) => line.split(/[,\t]|\s+(?=https?:\/\/)/).map(clean).filter(Boolean);

/** 줄마다 이름 칸(find 로 찾음)과 파트너스 링크 칸을 짝짓는다. 같은 것이 여러 줄이면 마지막 줄을 쓴다 */
export function planLinks<T extends Linkable>(text: string, find: (cell: string) => T | undefined, current: (item: T) => string | null | undefined): LinkPlan<T> {
  const picked = new Map<string, { item: T; url: string }>();
  const empty = new Set<string>();
  const unknown: string[] = [];
  const invalid = new Set<string>();

  for (const line of text.split(/\r?\n/)) {
    const cells = cellsOf(line);
    if (cells.length === 0) continue;
    const item = cells.map(find).find((i) => !!i);
    const linkCell = cells.find((x) => PARTNERS.test(x));
    if (!linkCell) {
      // 다른 주소(쿠팡 검색 주소 등)만 있거나 링크 칸이 빈 줄: 찾은 줄이면 '비어 있음', 아니면(제목 줄) 무시
      if (item) empty.add(item.name);
      continue;
    }
    if (!item) {
      const guess = cells.find((x) => !/^https?:/i.test(x) && !/^\d+$/.test(x));
      unknown.push(guess ?? linkCell);
      continue;
    }
    const url = normalizeBuyUrl(linkCell);
    if (url === null || url === 'invalid') { invalid.add(item.name); continue; }
    picked.set(item.id, { item, url });
    empty.delete(item.name);
    invalid.delete(item.name);
  }

  const updates: LinkPlan<T>['updates'] = [];
  const same: string[] = [];
  for (const { item, url } of picked.values()) {
    if (current(item) === url) same.push(item.name);
    else updates.push({ item, url, replaces: current(item) ?? null });
  }
  return { updates, same, empty: [...empty].filter((n) => !same.includes(n)), unknown, invalid: [...invalid] };
}

/** 재료 쿠팡 링크: 재료 이름이나 별칭으로 찾는다 */
export function planBuyLinks(c: Catalog, text: string): LinkPlan<Ingredient> {
  const byName = new Map(c.ingredients.map((i) => [i.name, i]));
  const byId = new Map(c.ingredients.map((i) => [i.id, i]));
  return planLinks(text, (cell) => byName.get(cell) ?? byId.get(c.aliases[cell] ?? ''), (i) => i.buyUrl);
}

/** 메뉴 밀키트 링크: 메뉴 이름이나 주소 이름으로 찾는다("김치찌개 밀키트" 처럼 뒤에 붙은 '밀키트' 는 떼고 본다) */
export function planKitLinks(c: Catalog, text: string): LinkPlan<Dish> {
  const byName = new Map<string, Dish>();
  for (const d of c.dishes) { byName.set(d.slug, d); byName.set(d.name, d); byName.set(d.name.replace(/\s+/g, ''), d); }
  const find = (cell: string) => {
    const base = cell.replace(/\s*밀키트$/, '');
    return byName.get(base) ?? byName.get(base.replace(/\s+/g, ''));
  };
  return planLinks(text, find, (d) => d.kitUrl);
}

/** 재료 이름으로 쿠팡 검색 결과를 여는 주소(링크를 만들 상품을 찾는 용도. 수수료 링크가 아니다) */
export const coupangSearchUrl = (name: string) => `https://www.coupang.com/np/search?q=${encodeURIComponent(name)}`;
