import { matchDishes, type DishMatch } from './match';
import type { Catalog } from './types';

/** 씨앗이 같으면 같은 수열을 내는 난수(mulberry32) */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 주소에 넣을 새 씨앗(1 이상). exclude 는 다시 뽑을 때 지금 씨앗을 피하는 데 쓴다 */
export function newSeed(exclude?: number, rnd: () => number = Math.random): number {
  const seed = Math.floor(rnd() * 1_000_000_000) + 1;
  return seed === exclude ? seed + 1 : seed;
}

/** 주소의 random 값을 씨앗으로 읽는다. 1 이상의 정수가 아니면 null */
export function parseSeed(raw: string | null): number | null {
  const n = Number(raw);
  return raw && Number.isSafeInteger(n) && n > 0 ? n : null;
}

/**
 * '랜덤'을 골랐을 때 보여 줄 메뉴.
 * 음식 구분을 가리지 않고, 냉장고 재료가 하나라도 들어가는 메뉴 전체를 무작위 순서로 돌려준다.
 * 같은 씨앗이면 순서가 같아서 더 보기·새로고침·뒤로 가기에도 목록이 바뀌지 않는다.
 */
export function randomDishes(c: Catalog, ingredientIds: string[], seed: number): DishMatch[] {
  const out = matchDishes(c, ingredientIds, c.categories.map((x) => x.id));
  const rnd = seeded(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
