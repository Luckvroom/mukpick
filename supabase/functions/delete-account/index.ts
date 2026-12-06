// POST /functions/v1/delete-account — 호출자 본인 계정 삭제 (Supabase Edge Function, Deno)
import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleDeleteAccount } from './handler.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve((req) => handleDeleteAccount(req, {
  getUserId: async (token) => (await admin.auth.getUser(token)).data.user?.id ?? null,
  deleteUser: async (id) => {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw error;
  },
}));
