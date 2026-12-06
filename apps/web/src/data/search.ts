import { matchDishes, type DishMatch } from '../domain/match';
import type { Catalog, CategoryId } from '../domain/types';
import { isNetworkError, ServerError } from './network';
import { supabase } from './supabase';

export const PAGE_SIZE = 8;

type Row = { dish_id: string; hit_ids: string[]; miss_ids: string[]; ratio: number; total: number };
export type RpcFn = (args: { ingredient_ids: string[]; category_ids: string[]; lim: number; off: number }) =>
  Promise<{ data: Row[] | null; error: { message: string; code?: string } | null }>;

const defaultRpc: RpcFn = async (args) => {
  const { data, error } = await supabase.rpc('match_dishes', args);
  return { data: data as Row[] | null, error };
};

export interface SearchPage { items: DishMatch[]; total: number; source: 'server' | 'device' }

/** 서버 함수가 기준, 네트워크가 안 되면 같은 규칙의 기기 계산 */
export async function searchDishes(c: Catalog, ingredientIds: string[], cats: CategoryId[], page: number, rpc: RpcFn = defaultRpc): Promise<SearchPage> {
  try {
    const { data, error } = await rpc({ ingredient_ids: ingredientIds, category_ids: cats, lim: PAGE_SIZE, off: page * PAGE_SIZE });
    if (error) {
      if (isNetworkError(error)) throw new TypeError(error.message);
      throw new ServerError(error.message, error.code);
    }
    const byId = new Map(c.dishes.map((d) => [d.id, d]));
    const items = (data ?? []).flatMap((r) => {
      const dish = byId.get(r.dish_id);
      return dish ? [{ dish, hitIds: r.hit_ids, missIds: r.miss_ids, ratio: Number(r.ratio) }] : [];
    });
    return { items, total: Number(data?.[0]?.total ?? (page === 0 ? 0 : page * PAGE_SIZE)), source: 'server' };
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    const all = matchDishes(c, ingredientIds, cats);
    return { items: all.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), total: all.length, source: 'device' };
  }
}
