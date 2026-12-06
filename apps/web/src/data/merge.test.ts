import type { FridgeItem } from '../domain/fridge';
import { memoryRepos } from '../test/memoryRepos';
import { localRepos } from './localRepos';
import { mergeGuestIntoAccount } from './merge';

const WEEK = '2026-11-30';
const item = (id: string, name: string): FridgeItem => ({ kind: 'known', ingredientId: id, name, addedAt: '' });

test('merges and clears guest data', async () => {
  const local = localRepos();
  await local.fridge.add(item('egg', '달걀'));
  await local.fridge.add({ kind: 'custom', name: '당면', addedAt: '' });
  await local.favorites.add('d1');
  await local.weeklyPicks.set(WEEK, 1, 'dx');
  const { repos: remote, state } = memoryRepos();
  expect(await mergeGuestIntoAccount(local, remote, WEEK)).toBe('merged');
  expect(state.fridge.map((i) => i.name)).toEqual(['달걀', '당면']);
  expect(state.favorites).toEqual(['d1']);
  expect(state.weekly[WEEK]).toEqual({ 1: 'dx' });
  expect(await local.fridge.list()).toEqual([]);
  expect(await local.favorites.list()).toEqual([]);
  expect(await local.weeklyPicks.get(WEEK)).toEqual({});
});

test('duplicate fridge item ends up once', async () => {
  const local = localRepos();
  await local.fridge.add(item('egg', '달걀'));
  const { repos: remote, state } = memoryRepos();
  await remote.fridge.add(item('egg', '달걀'));
  await mergeGuestIntoAccount(local, remote, WEEK);
  expect(state.fridge).toHaveLength(1);
});

test('account pick for the same day wins', async () => {
  const local = localRepos();
  await local.weeklyPicks.set(WEEK, 1, 'guest');
  await local.weeklyPicks.set(WEEK, 2, 'guest2');
  const { repos: remote, state } = memoryRepos();
  await remote.weeklyPicks.set(WEEK, 1, 'account');
  await mergeGuestIntoAccount(local, remote, WEEK);
  expect(state.weekly[WEEK]).toEqual({ 1: 'account', 2: 'guest2' });
});

test('nothing to merge', async () => {
  const { repos: remote } = memoryRepos();
  expect(await mergeGuestIntoAccount(localRepos(), remote, WEEK)).toBe('nothing');
});

test('keeps guest data when merge fails', async () => {
  const local = localRepos();
  await local.fridge.add(item('egg', '달걀'));
  await local.fridge.add(item('tofu', '두부'));
  const { repos: remote } = memoryRepos();
  remote.fridge.add = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(mergeGuestIntoAccount(local, remote, WEEK)).rejects.toThrow();
  expect(await local.fridge.list()).toHaveLength(2);
});
