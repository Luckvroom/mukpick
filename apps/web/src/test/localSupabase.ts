import { createClient } from '@supabase/supabase-js';
import type { Database } from '../data/database.types';

// `npx supabase start` 의 기본 로컬 주소와 공개 데모 키 (로컬 전용, 비밀 아님)
export const LOCAL_URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
export const LOCAL_ANON_KEY = process.env.SUPABASE_ANON_KEY
  ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
export const LOCAL_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
  ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

export const anonClient = () => createClient<Database>(LOCAL_URL, LOCAL_ANON_KEY, { auth: { persistSession: false } });
export const serviceClient = () => createClient<Database>(LOCAL_URL, LOCAL_SERVICE_KEY, { auth: { persistSession: false } });
