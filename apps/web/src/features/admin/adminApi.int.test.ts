import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../data/database.types';
import { ids } from '../../test/catalog';
import { LOCAL_ANON_KEY, LOCAL_URL, serviceClient } from '../../test/localSupabase';
import { supabaseAdminApi } from './adminApi';

const admin = serviceClient();
const users: string[] = [];
let created: string | null = null;

async function signedIn(role: 'admin' | 'user') {
  const email = `admin-${role}-${Date.now()}@test.local`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: 'pw-123456', email_confirm: true });
  if (error) throw error;
  users.push(data.user.id);
  if (role === 'admin') await admin.from('profiles').update({ role: 'admin' }).eq('id', data.user.id);
  const c = createClient<Database>(LOCAL_URL, LOCAL_ANON_KEY, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: 'pw-123456' });
  if (s.error) throw s.error;
  return c;
}

afterAll(async () => {
  if (created) await admin.from('dishes').delete().eq('id', created);
  for (const u of users) await admin.auth.admin.deleteUser(u);
});

const NEW = () => ({
  id: null, name: `테스트 달걀파국 ${Date.now()}`, slug: `test-egg-${Date.now()}`, categoryId: 'korean' as const,
  kcalPerServing: 120, kcalNote: null, isActive: true, keyIngredientIds: ids('달걀', '대파'), optionalIngredientIds: [],
});

test('admin adds a dish and search finds it at once', async () => {
  const api = supabaseAdminApi(await signedIn('admin'));
  const before = (await api.load()).version;
  created = await api.saveDish(NEW());
  expect((await api.load()).version).toBeGreaterThan(before);
  const { data, error } = await admin.rpc('match_dishes', { ingredient_ids: ids('달걀', '대파'), category_ids: ['korean'], lim: 200, off: 0 });
  expect(error).toBeNull();
  expect(data!.some((r) => r.dish_id === created)).toBe(true);
  expect((await api.usage()).dbBytes).toBeGreaterThan(0);
});

test('normal user cannot save', async () => {
  const api = supabaseAdminApi(await signedIn('user'));
  await expect(api.saveDish(NEW())).rejects.toThrow();
  await expect(api.usage()).rejects.toThrow();
});

test('admin saves a coupang link and the catalog exports it', async () => {
  const api = supabaseAdminApi(await signedIn('admin'));
  const pa = (await api.load()).ingredients.find((i) => i.name === '대파')!;
  const input = { id: pa.id, name: pa.name, groupId: pa.groupId, shape: pa.shape, color: pa.color, kcalPer100g: pa.kcalPer100g, isStaple: pa.isStaple, isActive: pa.isActive };
  try {
    await api.saveIngredient({ ...input, buyUrl: 'https://link.coupang.com/a/abc' });
    expect((await api.load()).ingredients.find((i) => i.id === pa.id)!.buyUrl).toBe('https://link.coupang.com/a/abc');
    await expect(api.saveIngredient({ ...input, buyUrl: 'https://www.coupang.com/vp/products/1' })).rejects.toBeTruthy();
  } finally {
    await api.saveIngredient({ ...input, buyUrl: null });
  }
  expect((await api.load()).ingredients.find((i) => i.id === pa.id)).not.toHaveProperty('buyUrl');
});

test('admin saves a meal kit link, the catalog exports it, and the click report starts', async () => {
  const api = supabaseAdminApi(await signedIn('admin'));
  const dish = (await api.load()).dishes.find((d) => d.name === '김치찌개')!;
  try {
    await api.saveKitLinks([{ id: dish.id, kitUrl: 'https://link.coupang.com/a/kimchikit' }]);
    expect((await api.load()).dishes.find((d) => d.id === dish.id)!.kitUrl).toBe('https://link.coupang.com/a/kimchikit');
    await expect(api.saveKitLinks([{ id: dish.id, kitUrl: 'https://www.coupang.com/vp/products/1' }])).rejects.toBeTruthy();
    expect(Array.isArray(await api.kitClicks(30))).toBe(true);
    const since = await api.clicksSince();
    expect(since === null || /^\d{4}-\d{2}-\d{2}$/.test(since)).toBe(true);
  } finally {
    await api.saveKitLinks([{ id: dish.id, kitUrl: null }]);
  }
  expect((await api.load()).dishes.find((d) => d.id === dish.id)).not.toHaveProperty('kitUrl');
});
