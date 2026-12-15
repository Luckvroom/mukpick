// 관리자: 쿠팡 파트너스 링크를 여러 개 한 번에 넣는다.
// 받는 글: "양파, https://link.coupang.com/a/…" 같은 줄, 또는 링크 정리용 CSV(순위,재료,…,파트너스 링크) 를 통째로.
// 줄마다 재료 이름 칸과 파트너스 링크 칸을 찾아 짝짓는다. 제목 줄이나 링크를 아직 안 채운 줄은 건너뛴다.
import { normalizeBuyUrl } from './buyLink';
import type { Catalog, Ingredient } from './types';

export interface BuyLinkPlan {
  /** 저장할 것(새 링크, 또는 다른 링크로 바꿈) */
  updates: { ingredient: Ingredient; url: string; replaces: string | null }[];
  /** 이미 같은 링크라 그대로 둘 재료 이름 */
  same: string[];
  /** 재료는 찾았지만 줄에 파트너스 링크가 비어 있는 재료 이름 */
  empty: string[];
  /** 링크는 있는데 재료를 못 찾은 줄의 이름 칸 */
  unknown: string[];
  /** 파트너스 링크 모양이 아닌 링크가 붙은 재료 이름 */
  invalid: string[];
}

const PARTNERS = /^https?:\/\/link\.coupang\.com\//i;
const clean = (s: string) => s.replace(/^﻿/, '').trim().replace(/^"(.*)"$/, '$1').trim();
// 쉼표·탭으로 나누고, "양파 https://…" 처럼 띄어 쓴 링크도 따로 뗀다
const cellsOf = (line: string) => line.split(/[,\t]|\s+(?=https?:\/\/)/).map(clean).filter(Boolean);

export function planBuyLinks(c: Catalog, text: string): BuyLinkPlan {
  const byName = new Map(c.ingredients.map((i) => [i.name, i]));
  const byId = new Map(c.ingredients.map((i) => [i.id, i]));
  const find = (cell: string): Ingredient | undefined => byName.get(cell) ?? byId.get(c.aliases[cell] ?? '');

  // 같은 재료가 여러 줄이면 마지막 줄을 쓴다
  const picked = new Map<string, { ingredient: Ingredient; url: string }>();
  const empty = new Set<string>();
  const unknown: string[] = [];
  const invalid = new Set<string>();

  for (const line of text.split(/\r?\n/)) {
    const cells = cellsOf(line);
    if (cells.length === 0) continue;
    const ingredient = cells.map(find).find((i) => !!i);
    const linkCell = cells.find((x) => PARTNERS.test(x));
    if (!linkCell) {
      // 다른 주소(쿠팡 검색 주소 등)만 있거나 링크 칸이 빈 줄: 재료 줄이면 '비어 있음', 아니면(제목 줄) 무시
      if (ingredient) empty.add(ingredient.name);
      continue;
    }
    if (!ingredient) {
      const guess = cells.find((x) => !/^https?:/i.test(x) && !/^\d+$/.test(x));
      unknown.push(guess ?? linkCell);
      continue;
    }
    const url = normalizeBuyUrl(linkCell);
    if (url === null || url === 'invalid') { invalid.add(ingredient.name); continue; }
    picked.set(ingredient.id, { ingredient, url });
    empty.delete(ingredient.name);
    invalid.delete(ingredient.name);
  }

  const updates: BuyLinkPlan['updates'] = [];
  const same: string[] = [];
  for (const { ingredient, url } of picked.values()) {
    if (ingredient.buyUrl === url) same.push(ingredient.name);
    else updates.push({ ingredient, url, replaces: ingredient.buyUrl ?? null });
  }
  return { updates, same, empty: [...empty].filter((n) => !same.includes(n)), unknown, invalid: [...invalid] };
}

/** 재료 이름으로 쿠팡 검색 결과를 여는 주소(링크를 만들 상품을 찾는 용도. 수수료 링크가 아니다) */
export const coupangSearchUrl = (name: string) => `https://www.coupang.com/np/search?q=${encodeURIComponent(name)}`;
