import { matchDishes } from './match';
import { champion, choose, cupEntrants, currentPair, matchNo, roundName, startCup, CUP_SIZE } from './cup';
import { cat, ids } from '../test/catalog';

/** 늘 같은 수열을 내는 난수(테스트용) */
function fixed(seed = 1) {
  let a = seed;
  return () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
}

test('eight different active dishes', () => {
  const xs = cupEntrants(cat, [], fixed());
  expect(xs).toHaveLength(CUP_SIZE);
  expect(new Set(xs.map((d) => d.id)).size).toBe(CUP_SIZE);
  expect(xs.every((d) => d.isActive)).toBe(true);
});

test('dishes that fit the fridge come first', () => {
  const fridge = ids('두부', '김치', '달걀', '양파');
  const fits = new Set(matchDishes(cat, fridge, cat.categories.map((c) => c.id)).slice(0, 16).map((m) => m.dish.id));
  expect(fits.size).toBeGreaterThanOrEqual(CUP_SIZE);
  expect(cupEntrants(cat, fridge, fixed(7)).every((d) => fits.has(d.id))).toBe(true);
});

test('fills up with other dishes when the fridge fits only a few', () => {
  const xs = cupEntrants(cat, ids('레몬'), fixed(3));
  expect(xs).toHaveLength(CUP_SIZE);
  expect(xs.some((d) => d.keyIngredientIds.includes(ids('레몬')[0]))).toBe(true);
});

test('a small catalog plays the largest bracket it can, or none', () => {
  const few = { ...cat, dishes: cat.dishes.filter((d) => d.isActive).slice(0, 5) };
  expect(cupEntrants(few, [], fixed())).toHaveLength(4);
  const one = { ...cat, dishes: cat.dishes.filter((d) => d.isActive).slice(0, 1) };
  expect(cupEntrants(one, [], fixed())).toEqual([]);
});

test('eight dishes play quarter, semi and final, seven picks in all', () => {
  let cup = startCup(cupEntrants(cat, [], fixed()));
  const names: string[] = [];
  let picks = 0;
  while (!champion(cup)) {
    names.push(`${roundName(cup)} ${matchNo(cup)}`);
    const pair = currentPair(cup)!;
    cup = choose(cup, pair[0]);
    picks++;
  }
  expect(picks).toBe(7);
  expect(names).toEqual(['8강 1/4', '8강 2/4', '8강 3/4', '8강 4/4', '4강 1/2', '4강 2/2', '결승 1/1']);
});

test('the picked dish moves on and the other is out', () => {
  const entrants = cupEntrants(cat, [], fixed());
  let cup = startCup(entrants);
  for (let i = 0; i < 4; i++) cup = choose(cup, currentPair(cup)![1]);
  expect(cup.round).toEqual([entrants[1], entrants[3], entrants[5], entrants[7]]);
  cup = choose(cup, currentPair(cup)![0]);
  cup = choose(cup, currentPair(cup)![1]);
  cup = choose(cup, currentPair(cup)![0]);
  expect(champion(cup)).toBe(entrants[1]);
});

test('a dish that is not in the current pair changes nothing', () => {
  const entrants = cupEntrants(cat, [], fixed());
  const cup = startCup(entrants);
  expect(choose(cup, entrants[5])).toBe(cup);
});
