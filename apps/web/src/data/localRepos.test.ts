import { clear, createStore } from 'idb-keyval';
import type { FridgeItem } from '../domain/fridge';
import { localRepos } from './localRepos';

const store = createStore('test-db', 'kv');
beforeEach(() => clear(store));

const egg: FridgeItem = { kind: 'known', ingredientId: 'egg', name: '달걀', addedAt: '2026-12-06T00:00:00Z' };
const tofu: FridgeItem = { kind: 'known', ingredientId: 'tofu', name: '두부', addedAt: '2026-12-06T00:00:01Z' };
const noodle: FridgeItem = { kind: 'custom', name: '당면', addedAt: '2026-12-06T00:00:02Z' };

test('local add then list keeps order', async () => {
  const r = localRepos(store);
  await r.fridge.add(egg); await r.fridge.add(noodle); await r.fridge.add(tofu);
  expect(await r.fridge.list()).toEqual([egg, noodle, tofu]);
});

test('local add duplicate keeps one', async () => {
  const r = localRepos(store);
  await r.fridge.add(egg); await r.fridge.add({ ...egg, addedAt: 'later' });
  expect(await r.fridge.list()).toEqual([egg]);
});

test('local remove by id and by custom name', async () => {
  const r = localRepos(store);
  await r.fridge.add(egg); await r.fridge.add(noodle);
  await r.fridge.remove({ ingredientId: 'egg' });
  await r.fridge.remove({ customName: '당면' });
  expect(await r.fridge.list()).toEqual([]);
});

test('local clear empties fridge', async () => {
  const r = localRepos(store);
  await r.fridge.add(egg); await r.fridge.clear();
  expect(await r.fridge.list()).toEqual([]);
});

test('local favorites add, dedupe, remove', async () => {
  const r = localRepos(store);
  await r.favorites.add('d1'); await r.favorites.add('d1'); await r.favorites.add('d2');
  await r.favorites.remove('d1');
  expect(await r.favorites.list()).toEqual(['d2']);
});

test('local weekly picks are per week and overwrite', async () => {
  const r = localRepos(store);
  await r.weeklyPicks.set('2026-11-30', 1, 'a');
  await r.weeklyPicks.set('2026-11-30', 1, 'b');
  await r.weeklyPicks.set('2026-12-07', 2, 'c');
  expect(await r.weeklyPicks.get('2026-11-30')).toEqual({ 1: 'b' });
  expect(await r.weeklyPicks.get('2026-12-07')).toEqual({ 2: 'c' });
});
