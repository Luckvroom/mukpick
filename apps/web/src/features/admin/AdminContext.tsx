import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Catalog } from '../../domain/types';
import type { AdminApi } from './adminApi';

const Ctx = createContext<AdminApi | null>(null);

export function AdminProvider({ api, children }: { api: AdminApi; children: ReactNode }) {
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useAdminApi(): AdminApi {
  const api = useContext(Ctx);
  if (!api) throw new Error('AdminProvider 가 필요합니다');
  return api;
}

export const ADMIN_CATALOG_KEY = ['admin', 'catalog'] as const;

/** 관리자는 숨긴 항목까지 포함한 서버의 최신 카탈로그를 본다 */
export function useAdminCatalog(): Catalog {
  const api = useAdminApi();
  return useSuspenseQuery({ queryKey: ADMIN_CATALOG_KEY, queryFn: () => api.load(), staleTime: 0 }).data;
}

export type SaveMsg = { ok: boolean; text: string } | null;

/** 저장 → 카탈로그 다시 읽기 → 올라간 버전을 알려 준다(버전은 서버 트리거가 올린다) */
export function useSaver() {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<SaveMsg>(null);
  const run = async (fn: () => Promise<unknown>): Promise<boolean> => {
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ ok: false, text: `저장하지 못했어요. ${e instanceof Error ? e.message : ''}`.trim() });
      return false;
    }
    await qc.invalidateQueries({ queryKey: ADMIN_CATALOG_KEY });
    void qc.invalidateQueries({ queryKey: ['catalog'] });
    const v = qc.getQueryData<Catalog>(ADMIN_CATALOG_KEY)?.version;
    setMsg({ ok: true, text: v ? `저장했어요. 카탈로그 버전 ${v}` : '저장했어요.' });
    return true;
  };
  return { msg, setMsg, run };
}

export function SaveMessage({ msg, className }: { msg: SaveMsg; className?: string }) {
  if (!msg) return <p role="status" className={className} />;
  return msg.ok ? <p role="status" className={className}>{msg.text}</p> : <p role="alert" className={className}>{msg.text}</p>;
}
