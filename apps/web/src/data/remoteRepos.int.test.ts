import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { cat, dishByName, byName } from '../test/catalog';
import { LOCAL_ANON_KEY, LOCAL_URL, serviceClient } from '../test/localSupabase';
import { remoteRepos } from './remoteRepos';
import type { FridgeItem } from '../domain/fridge';

const admin = serviceClient();
let userId = '';
const client = createClient<Database>(LOCAL_URL, LOCAL_ANON_KEY, { auth: { persistSession: false } });

beforeAll(async () => {
  const email = `repo-${Date.now()}@test.local`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: 'pw-123456', email_confirm: true });
  if (error) throw error;
  userId = data.user.id;
  const s = await client.auth.signInWithPassword({ email, password: 'pw-123456' });
  if (s.error) throw s.error;
});
afterAll(async () => { await admin.auth.admin.deleteUser(userId); });

const egg = (): FridgeItem => ({ kind: 'known', ingredientId: byName('달걀').id, name: '달걀', addedAt: new Date().toISOString() });

test('remote add is idempotent', async () => {
  const r = remoteRepos(userId, client);
  await Promise.all([r.fridge.add(egg()), r.fridge.add(egg())]);
  const list = await r.fridge.list();
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ kind: 'known', ingredientId: byName('달걀').id, name: '달걀' });
});

test('remote custom item round trip and remove', async () => {
  const r = remoteRepos(userId, client);
  await r.fridge.add({ kind: 'custom', name: '당면', addedAt: new Date().toISOString() });
  expect((await r.fridge.list()).some((i) => i.kind === 'custom' && i.name === '당면')).toBe(true);
  await r.fridge.remove({ customName: '당면' });
  await r.fridge.remove({ ingredientId: byName('달걀').id });
  expect(await r.fridge.list()).toEqual([]);
});

test('remote favorites dedupe', async () => {
  const r = remoteRepos(userId, client);
  const id = dishByName('김치찌개').id;
  await r.favorites.add(id); await r.favorites.add(id);
  expect(await r.favorites.list()).toEqual([id]);
  await r.favorites.remove(id);
  expect(await r.favorites.list()).toEqual([]);
});

test('remote picks overwrite same day', async () => {
  const r = remoteRepos(userId, client);
  await r.weeklyPicks.set('2026-11-30', 1, cat.dishes[0].id);
  await r.weeklyPicks.set('2026-11-30', 1, cat.dishes[1].id);
  expect(await r.weeklyPicks.get('2026-11-30')).toEqual({ 1: cat.dishes[1].id });
});
