import { renderHook, waitFor } from '@testing-library/react';
import { get } from 'idb-keyval';
import type { ReactNode } from 'react';
import { GUEST_KEYS } from './localRepos';
import { SessionProvider, useRepos, useSession, type AuthClient } from './session';

const listeners: ((e: string, s: unknown) => void)[] = [];
const fakeAuth = (session: unknown): AuthClient => ({
  auth: {
    getSession: async () => ({ data: { session } }),
    onAuthStateChange: (cb) => { listeners.push(cb); return { data: { subscription: { unsubscribe: () => undefined } } }; },
  },
  loadProfile: async (id) => ({ id, nickname: '먹픽러', role: 'user', ageConfirmedAt: null }),
});

const wrap = (client: AuthClient) => ({ children }: { children: ReactNode }) => <SessionProvider client={client}>{children}</SessionProvider>;

test('guest gets local repos', async () => {
  const { result } = renderHook(() => ({ s: useSession(), r: useRepos() }), { wrapper: wrap(fakeAuth(null)) });
  await waitFor(() => expect(result.current.s.loading).toBe(false));
  expect(result.current.s.session).toBeNull();
  await result.current.r.favorites.add('d1');
  expect(await get(GUEST_KEYS.favorites)).toContain('d1');
});

test('signed in user gets profile', async () => {
  const { result } = renderHook(() => useSession(), { wrapper: wrap(fakeAuth({ user: { id: 'u1' } })) });
  await waitFor(() => expect(result.current.profile?.id).toBe('u1'));
  expect(result.current.profile?.role).toBe('user');
});
