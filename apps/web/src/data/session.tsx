import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { localRepos } from './localRepos';
import { remoteRepos } from './remoteRepos';
import type { Repos } from './repos';
import { supabase } from './supabase';

export interface Profile { id: string; nickname: string; role: 'user' | 'admin'; ageConfirmedAt: string | null }

/** 테스트에서 바꿔 끼울 수 있게 필요한 부분만 */
export interface AuthClient {
  auth: {
    getSession(): Promise<{ data: { session: unknown } }>;
    onAuthStateChange(cb: (event: string, session: unknown) => void): { data: { subscription: { unsubscribe(): void } } };
  };
  loadProfile(userId: string): Promise<Profile | null>;
}

export const supabaseAuthClient: AuthClient = {
  auth: {
    getSession: () => supabase.auth.getSession(),
    onAuthStateChange: (cb) => supabase.auth.onAuthStateChange((e, s) => cb(e, s)),
  },
  async loadProfile(userId) {
    const { data } = await supabase.from('profiles').select('id, nickname, role, age_confirmed_at').eq('id', userId).maybeSingle();
    return data && { id: data.id, nickname: data.nickname, role: data.role as Profile['role'], ageConfirmedAt: data.age_confirmed_at };
  },
};

interface SessionState { session: Session | null; profile: Profile | null; loading: boolean; reloadProfile(): Promise<void>; remote: (userId: string) => Repos }
const Ctx = createContext<SessionState | null>(null);

export function SessionProvider({ children, client = supabaseAuthClient, remote = remoteRepos }: { children: ReactNode; client?: AuthClient; remote?: (userId: string) => Repos }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const apply = async (s: unknown) => {
      const next = (s as Session | null) ?? null;
      const p = next ? await client.loadProfile(next.user.id) : null;
      if (!alive) return;
      setSession(next); setProfile(p); setLoading(false);
    };
    client.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = client.auth.onAuthStateChange((_e, s) => { void apply(s); });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, [client]);

  const value = useMemo<SessionState>(() => ({
    session, profile, loading,
    reloadProfile: async () => { if (session) setProfile(await client.loadProfile(session.user.id)); },
    remote,
  }), [session, profile, loading, client, remote]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error('SessionProvider 가 필요합니다');
  return v;
}

export function useRepos(): Repos {
  const { session, remote } = useSession();
  const userId = session?.user.id ?? null;
  return useMemo(() => (userId ? remote(userId) : localRepos()), [userId, remote]);
}
