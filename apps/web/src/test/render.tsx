import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { Suspense, type ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import type { Repos } from '../data/repos';
import { SessionProvider, type AuthClient, type Profile } from '../data/session';

export const guestAuth: AuthClient = {
  auth: {
    getSession: async () => ({ data: { session: null } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
  },
  loadProfile: async () => null,
};

export const userAuth = (profile: Partial<Profile> = {}): AuthClient => ({
  auth: {
    getSession: async () => ({ data: { session: { user: { id: profile.id ?? 'u1' } } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
  },
  loadProfile: async (id) => ({ id, nickname: '먹픽러', role: 'user', ageConfirmedAt: null, ...profile }),
});

export function renderApp(ui: ReactElement, { route = '/', auth = guestAuth, remote }: { route?: string; auth?: AuthClient; remote?: (userId: string) => Repos } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <SessionProvider client={auth} remote={remote}>
        <MemoryRouter initialEntries={[route]}>
          <Suspense fallback={<p>불러오는 중</p>}>{ui}</Suspense>
        </MemoryRouter>
      </SessionProvider>
    </QueryClientProvider>,
  );
}
