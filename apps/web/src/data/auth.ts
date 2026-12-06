import { clearGuestData } from './localRepos';
import { supabase } from './supabase';

export type Provider = 'kakao' | 'google';
const AGE_FLAG = 'mukpick.ageConfirmed';

/** 같은 사이트 안의 경로만 허용(외부 주소로 보내는 것을 막는다) */
export function safeNext(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
}

export async function signInWithProvider(provider: Provider, next: string): Promise<void> {
  sessionStorage.setItem(AGE_FLAG, '1');
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    // 카카오는 닉네임만 요청한다(이메일 요청 안 함 — 설계 11장)
    options: { redirectTo, scopes: provider === 'kakao' ? 'profile_nickname' : undefined },
  });
  if (error) throw error;
}

/** 로그인 직후 한 번: 14세 확인을 저장 */
export async function recordAgeConfirmation(userId: string): Promise<void> {
  if (sessionStorage.getItem(AGE_FLAG) !== '1') return;
  const { error } = await supabase.from('profiles').update({ age_confirmed_at: new Date().toISOString() })
    .eq('id', userId).is('age_confirmed_at', null);
  if (!error) sessionStorage.removeItem(AGE_FLAG);
}

/** 로그아웃: 같은 기기를 다른 사람이 쓸 수 있으므로 기기 데이터도 비운다 */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  await clearGuestData();
}

export async function renameProfile(userId: string, nickname: string): Promise<void> {
  const { error } = await supabase.from('profiles').update({ nickname }).eq('id', userId);
  if (error) throw error;
}

/** 계정 삭제(서버 함수) → 기기 데이터 비우기 → 로그아웃 */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  await clearGuestData();
  await supabase.auth.signOut({ scope: 'local' });
}
