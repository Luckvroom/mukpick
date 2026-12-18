import { cat, cloneCat, dishByName, ids } from '../test/catalog';
import { nextCandidate, planWeek } from './weekly';

const fridge = ids('양파', '대파', '당근', '돼지고기', '달걀', '두부', '김치');

test('plan has 7 days Mon..Sun without duplicates', () => {
  const p = planWeek(cat, fridge, '2026-11-30', 's', {});
  expect(p.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  expect(p.map((d) => d.date)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
  const names = p.map((d) => d.dish!.name);
  expect(new Set(names).size).toBe(7);
});

test('days follow theme categories', () => {
  const p = planWeek(cat, fridge, '2026-11-30', 's', {});
  expect(p[0].dish!.categoryId).toBe('diet');
  expect(p[1].dish!.categoryId).toBe('korean');
  expect(p[2].dish!.categoryId).toBe('japanese');
  expect(p[4].dish!.categoryId).toBe('western');
  expect(p[5].dish!.categoryId).toBe('snack');
});

test('best ratio wins over hash order', () => {
  // 한식 중 비율 1인 메뉴는 아래 여덟 → 그중 하나(동률은 해시 순)
  for (const seed of ['a', 'b', 'c', 'd']) {
    const tue = planWeek(cat, fridge, '2026-11-30', seed, {})[1];
    expect(['김치찌개', '동그랑땡', '김치찜', '계란말이', '두부김치', '두부조림', '계란찜', '달걀국']).toContain(tue.dish!.name);
    expect(tue.missIds).toEqual([]);
  }
});

test('sunday respects max kcal', () => {
  const sun = planWeek(cat, [], '2026-11-30', 's', {}).find((d) => d.weekday === 0)!;
  expect(sun.dish!.kcalPerServing).toBeLessThanOrEqual(400);
});

test('same seed same plan', () => {
  expect(planWeek(cat, [], '2026-11-30', 'x', {})).toEqual(planWeek(cat, [], '2026-11-30', 'x', {}));
});

test('different seeds can differ when nothing matches', () => {
  const names = new Set(['a', 'b', 'c', 'd', 'e'].map((s) => planWeek(cat, [], '2026-11-30', s, {})[0].dish!.name));
  expect(names.size).toBeGreaterThan(1);
});

test('saved pick wins', () => {
  const p = planWeek(cat, fridge, '2026-11-30', 's', { 1: dishByName('그릭요거트 볼').id });
  expect(p[0].dish!.name).toBe('그릭요거트 볼');
  expect(p[0].missIds.length).toBeGreaterThan(0);
});

test('saved pick no longer a candidate falls back', () => {
  const c = cloneCat();
  c.dishes.find((d) => d.name === '그릭요거트 볼')!.isActive = false;
  const p = planWeek(c, fridge, '2026-11-30', 's', { 1: dishByName('그릭요거트 볼').id });
  expect(p[0].dish!.name).not.toBe('그릭요거트 볼');
  expect(p[0].dish).not.toBeNull();
});

test('nextCandidate cycles', () => {
  const mon = planWeek(cat, fridge, '2026-11-30', 's', {})[0];
  const i = mon.candidateIds.indexOf(mon.dish!.id);
  expect(nextCandidate(mon)).toBe(mon.candidateIds[(i + 1) % mon.candidateIds.length]);
  const last = { ...mon, dish: cat.dishes.find((d) => d.id === mon.candidateIds.at(-1))! };
  expect(nextCandidate(last)).toBe(mon.candidateIds[0]);
});

test('no candidates gives null dish', () => {
  const c = cloneCat();
  c.dishes.forEach((d) => { if (d.categoryId === 'diet') d.isActive = false; });
  const mon = planWeek(c, fridge, '2026-11-30', 's', {})[0];
  expect(mon.dish).toBeNull();
  expect(mon.candidateIds).toEqual([]);
  expect(nextCandidate(mon)).toBeNull();
});
