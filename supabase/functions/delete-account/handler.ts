// 계정 삭제 처리. Deno(index.ts)와 Node 테스트가 함께 쓰도록 외부 import 없이 웹 표준만 쓴다.
export interface DeleteDeps {
  /** 토큰이 유효하면 그 사용자 id, 아니면 null */
  getUserId(token: string): Promise<string | null>;
  deleteUser(userId: string): Promise<void>;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, msg?: string) =>
  new Response(msg ? JSON.stringify({ error: msg }) : null, { status, headers: msg ? { ...CORS, 'Content-Type': 'application/json' } : CORS });

/** 호출한 사람(토큰의 주인)만 삭제한다. 본문은 읽지 않는다. 사용자 데이터는 FK cascade 로 함께 지워진다. */
export async function handleDeleteAccount(req: Request, deps: DeleteDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return reply(204);
  if (req.method !== 'POST') return reply(405, 'method not allowed');
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get('Authorization') ?? '');
  if (!m) return reply(401, 'unauthorized');
  const userId = await deps.getUserId(m[1].trim()).catch(() => null);
  if (!userId) return reply(401, 'unauthorized');
  try {
    await deps.deleteUser(userId);
  } catch {
    return reply(500, 'delete failed');
  }
  return reply(204);
}
