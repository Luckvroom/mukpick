import { cloneCat } from '../test/catalog';
import { collections, situationCollections } from './collections';
import { SITUATIONS, situationPage, situationStart } from './situations';

test('every picked dish exists in the catalog and is not listed twice', () => {
  const names = new Set(cloneCat().dishes.filter((d) => d.isActive).map((d) => d.name));
  for (const s of SITUATIONS) {
    expect(s.dishes.filter((n) => !names.has(n))).toEqual([]);
    expect(new Set(s.dishes).size).toBe(s.dishes.length);
    expect(s.dishes.length).toBeGreaterThanOrEqual(12);
  }
  expect(new Set(SITUATIONS.map((s) => s.slug)).size).toBe(SITUATIONS.length);
});

test('situations become collections in the picked order, with search titles', () => {
  const c = cloneCat();
  const rain = collections(c).find((x) => x.slug === '비-오는-날-음식')!;
  expect(rain.title).toBe(`비 오는 날 음식 추천 ${rain.dishes.length}가지`);
  expect(rain.situation).toBe('비 오는 날');
  expect(rain.dishes.slice(0, 2).map((d) => d.name)).toEqual(['김치전', '부추전']);
  expect(situationCollections(c).map((x) => x.situation)).toEqual(SITUATIONS.map((s) => s.label));
});

test('a turned off dish drops out', () => {
  const c = cloneCat();
  c.dishes = c.dishes.map((d) => (d.name === '김치전' ? { ...d, isActive: false } : d));
  const rain = collections(c).find((x) => x.slug === '비-오는-날-음식')!;
  expect(rain.dishes.map((d) => d.name)).not.toContain('김치전');
});

test('start moves by three each day and pages wrap around', () => {
  expect(situationStart('2026-12-18', 14)).not.toBe(situationStart('2026-12-19', 14));
  expect((situationStart('2026-12-19', 14) - situationStart('2026-12-18', 14) + 14) % 14).toBe(3);
  expect(situationStart('2026-12-18', 0)).toBe(0);
  expect(situationPage([1, 2, 3, 4], 3)).toEqual([4, 1, 2]);
  expect(situationPage([1, 2], 0)).toEqual([1, 2]);
  expect(situationPage([], 0)).toEqual([]);
});
