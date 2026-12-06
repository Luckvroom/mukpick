import cases from '../../../../shared/fixtures/parity-cases.json';
import { matchDishes } from '../domain/match';
import type { Catalog, CategoryId } from '../domain/types';
import { planWeek } from '../domain/weekly';
import { cat, ids } from '../test/catalog';
import { anonClient } from '../test/localSupabase';

const sb = anonClient();
type Case = { ingredients: string[]; categories: CategoryId[]; seed: string };

for (const tc of cases as Case[]) {
  test(`match parity [${tc.seed}]`, async () => {
    const { data, error } = await sb.rpc('match_dishes', { ingredient_ids: ids(...tc.ingredients), category_ids: tc.categories, lim: 1000 });
    expect(error).toBeNull();
    const ts = matchDishes(cat, ids(...tc.ingredients), tc.categories);
    expect(data!.map((r) => r.dish_id)).toEqual(ts.map((m) => m.dish.id));
    expect(data!.map((r) => r.miss_ids)).toEqual(ts.map((m) => m.missIds));
  });

  test(`weekly parity [${tc.seed}]`, async () => {
    const { data, error } = await sb.rpc('weekly_plan', { ingredient_ids: ids(...tc.ingredients), week_start: '2026-11-30', seed: tc.seed });
    expect(error).toBeNull();
    const ts = planWeek(cat, ids(...tc.ingredients), '2026-11-30', tc.seed, {});
    expect(data!.map((r) => [r.weekday, r.dish_id])).toEqual(ts.map((d) => [d.weekday, d.dish?.id ?? null]));
    expect(data!.map((r) => r.candidate_ids)).toEqual(ts.map((d) => d.candidateIds));
  });
}

test('weekly parity with saved pick', async () => {
  const pick = cat.dishes.find((d) => d.name === '그릭요거트 볼')!.id;
  const { data } = await sb.rpc('weekly_plan', { ingredient_ids: [], week_start: '2026-11-30', seed: 'p', picks: { 1: pick } });
  expect(data![0].dish_id).toBe(pick);
  expect(planWeek(cat, [], '2026-11-30', 'p', { 1: pick })[0].dish!.id).toBe(pick);
});

const normalize = (c: Catalog) => ({
  ...c, version: 0,
  groups: [...c.groups].sort((a, b) => a.id.localeCompare(b.id)),
  ingredients: [...c.ingredients].sort((a, b) => a.id.localeCompare(b.id)),
  categories: [...c.categories].sort((a, b) => a.id.localeCompare(b.id)),
  dishes: [...c.dishes].sort((a, b) => a.id.localeCompare(b.id)),
  dayThemes: [...c.dayThemes].sort((a, b) => a.weekday - b.weekday),
});

test('get_catalog equals fixture', async () => {
  const { data, error } = await sb.rpc('get_catalog');
  expect(error).toBeNull();
  expect(normalize(data as unknown as Catalog)).toEqual(normalize(cat));
});
