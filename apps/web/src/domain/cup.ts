// 메뉴 월드컵: 메뉴 둘 중 하나를 계속 골라 오늘 메뉴를 정한다.
// 냉장고 재료로 만들 수 있는 메뉴를 먼저 넣고, 모자라면 다른 메뉴로 채운다.
import { matchDishes } from './match';
import type { Catalog, Dish } from './types';

export const CUP_SIZE = 8;
/** 냉장고와 잘 맞는 메뉴 중 이만큼 안에서 뽑아, 매번 같은 메뉴만 나오지 않게 한다 */
const POOL = 16;

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 대진에 올릴 메뉴(최대 CUP_SIZE 개, 2의 거듭제곱). 메뉴가 둘도 안 되면 빈 목록 */
export function cupEntrants(c: Catalog, fridgeIds: string[], rnd: () => number = Math.random): Dish[] {
  const active = c.dishes.filter((d) => d.isActive);
  const fromFridge = shuffle(matchDishes(c, fridgeIds, c.categories.map((x) => x.id)).slice(0, POOL).map((m) => m.dish), rnd)
    .slice(0, CUP_SIZE);
  const taken = new Set(fromFridge.map((d) => d.id));
  const rest = shuffle(active.filter((d) => !taken.has(d.id)), rnd);
  const all = [...fromFridge, ...rest].slice(0, CUP_SIZE);
  let size = 1;
  while (size * 2 <= all.length) size *= 2;
  return size >= 2 ? shuffle(all.slice(0, size), rnd) : [];
}

export interface Cup {
  /** 이번 판에 남은 메뉴. 두 개씩 짝을 지어 겨룬다 */
  round: Dish[];
  /** 이번 판에서 이긴 메뉴 */
  winners: Dish[];
}

export const startCup = (entrants: Dish[]): Cup => ({ round: entrants, winners: [] });

/** 지금 겨루는 두 메뉴. 우승이 정해졌으면 null */
export function currentPair(cup: Cup): [Dish, Dish] | null {
  const i = cup.winners.length * 2;
  return i + 1 < cup.round.length ? [cup.round[i], cup.round[i + 1]] : null;
}

/** 지금 짝에서 하나를 고른다. 이번 판이 끝나면 이긴 메뉴로 다음 판을 연다 */
export function choose(cup: Cup, picked: Dish): Cup {
  const pair = currentPair(cup);
  if (!pair || !pair.some((d) => d.id === picked.id)) return cup;
  const winners = [...cup.winners, picked];
  return winners.length * 2 >= cup.round.length ? { round: winners, winners: [] } : { ...cup, winners };
}

export const champion = (cup: Cup): Dish | null => (cup.round.length === 1 ? cup.round[0] : null);

/** "8강", "4강", "결승" */
export const roundName = (cup: Cup) => (cup.round.length === 2 ? '결승' : `${cup.round.length}강`);

/** 이번 판에서 몇 번째 대결인지 "2/4" */
export const matchNo = (cup: Cup) => `${cup.winners.length + 1}/${cup.round.length / 2}`;
