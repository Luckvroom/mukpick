import { createClient } from '@supabase/supabase-js';
import { handleDeleteAccount, type DeleteDeps } from '../../../../supabase/functions/delete-account/handler';
import { byName } from '../test/catalog';
import { LOCAL_ANON_KEY, LOCAL_URL, serviceClient } from '../test/localSupabase';

const admin = serviceClient();
// 실제 함수(index.ts)와 같은 연결: 서비스 키로 토큰 확인 후 그 사용자만 삭제
const deps: DeleteDeps = {
  getUserId: async (token) => (await admin.auth.getUser(token)).data.user?.id ?? null,
  deleteUser: async (id) => { const { error } = await admin.auth.admin.deleteUser(id); if (error) throw error; },
};

async function makeUser(tag: string) {
  const email = `del-${tag}-${Date.now()}@test.local`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: 'pw-123456', email_confirm: true });
  if (error) throw error;
  const c = createClient(LOCAL_URL, LOCAL_ANON_KEY, { auth: { persistSession: false } });
  const s = await c.auth.signInWithPassword({ email, password: 'pw-123456' });
  if (s.error) throw s.error;
  await c.from('fridge_items').insert({ user_id: data.user.id, ingredient_id: byName('달걀').id, name_snapshot: '달걀' });
  return { id: data.user.id, token: s.data.session!.access_token };
}
const post = (headers: Record<string, string> = {}, body = '{}') =>
  new Request('http://x/functions/v1/delete-account', { method: 'POST', headers, body });

test('no token is 401', async () => {
  expect((await handleDeleteAccount(post(), deps)).status).toBe(401);
  expect((await handleDeleteAccount(post({ Authorization: 'Bearer nope' }), deps)).status).toBe(401);
});

test('deletes only the caller and cascades their rows', async () => {
  const a = await makeUser('a');
  const b = await makeUser('b');
  try {
    const res = await handleDeleteAccount(post({ Authorization: `Bearer ${a.token}` }, JSON.stringify({ id: b.id })), deps);
    expect(res.status).toBe(204);
    expect((await admin.auth.admin.getUserById(a.id)).data.user).toBeNull();
    expect((await admin.auth.admin.getUserById(b.id)).data.user?.id).toBe(b.id);
    const rows = await admin.from('fridge_items').select('id').eq('user_id', a.id);
    expect(rows.data).toEqual([]);
    expect((await admin.from('fridge_items').select('id').eq('user_id', b.id)).data).toHaveLength(1);
  } finally {
    await admin.auth.admin.deleteUser(b.id);
    await admin.auth.admin.deleteUser(a.id).catch(() => undefined);
  }
});
