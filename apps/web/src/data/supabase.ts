import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// 개발·테스트에서 값이 없으면 `npx supabase start` 의 로컬 주소와 공개 데모 키를 쓴다(비밀 아님).
const LOCAL_URL = 'http://127.0.0.1:54321';
const LOCAL_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const env = import.meta.env;
const url = env.VITE_SUPABASE_URL || (env.PROD ? '' : LOCAL_URL);
const key = env.VITE_SUPABASE_ANON_KEY || (env.PROD ? '' : LOCAL_ANON_KEY);
if (!url || !key) throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 가 설정되지 않았습니다.');

export const supabase: SupabaseClient<Database> = createClient<Database>(url, key, {
  // 로그인 후 주소에 토큰 대신 한 번만 쓰는 code 가 붙는다(주소가 기록·오류 보고에 남아도 토큰이 새지 않음)
  auth: { flowType: 'pkce' },
});
