import { cloneCat } from './catalog';
import type { AdminApi } from '../features/admin/adminApi';

/** 테스트용 관리자 API 대역 */
export function fakeAdminApi(over: Partial<AdminApi> = {}) {
  const calls: { name: string; args: unknown[] }[] = [];
  const catalog = cloneCat();
  const rec = <A extends unknown[], R>(name: string, r: R) => async (...args: A) => { calls.push({ name, args }); return r; };
  const api: AdminApi = {
    load: async () => catalog,
    usage: async () => ({ dbBytes: 30 * 1024 * 1024, monthlyActiveUsers: 12 }),
    saveDish: async (d) => { calls.push({ name: 'saveDish', args: [d] }); catalog.version += 1; return d.id ?? 'new-id'; },
    saveIngredient: async (i) => { calls.push({ name: 'saveIngredient', args: [i] }); catalog.version += 1; return i.id ?? 'new-ing'; },
    saveAlias: rec('saveAlias', undefined),
    deleteAlias: rec('deleteAlias', undefined),
    saveDayTheme: rec('saveDayTheme', undefined),
    customStats: async () => [{ name: '당면', count: 3 }],
    ...over,
  };
  return { api, calls, catalog };
}
