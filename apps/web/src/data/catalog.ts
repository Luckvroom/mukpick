import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { get, set } from 'idb-keyval';
import bundled from '../catalog.bundled.json';
import type { Catalog } from '../domain/types';
import { supabase } from './supabase';

export interface CatalogDeps {
  fetchVersion: () => Promise<number>;
  fetchCatalog: () => Promise<Catalog>;
  cache: { get(): Promise<Catalog | undefined>; set(c: Catalog): Promise<void> };
}

const CACHE_KEY = 'catalog.v1';
export const bundledCatalog = bundled as unknown as Catalog;

export const defaultCatalogDeps: CatalogDeps = {
  async fetchVersion() {
    const { data, error } = await supabase.from('catalog_meta').select('version').eq('id', 1).single();
    if (error) throw error;
    return data.version;
  },
  async fetchCatalog() {
    const { data, error } = await supabase.rpc('get_catalog');
    if (error) throw error;
    return data as unknown as Catalog;
  },
  cache: { get: () => get<Catalog>(CACHE_KEY), set: (c) => set(CACHE_KEY, c) },
};

async function safeCacheGet(deps: CatalogDeps) {
  try { return await deps.cache.get(); } catch { return undefined; }
}

/** 기기에 바로 있는 카탈로그: 캐시, 없으면 앱에 묶인 것 (네트워크 안 씀) */
export async function readLocalCatalog(deps: CatalogDeps = defaultCatalogDeps): Promise<Catalog> {
  return (await safeCacheGet(deps)) ?? bundledCatalog;
}

/** 버전을 확인해 바뀌었으면 받아서 캐시. 네트워크가 안 되면 캐시 → 번들. */
export async function loadCatalog(deps: CatalogDeps = defaultCatalogDeps): Promise<Catalog> {
  const cached = await safeCacheGet(deps);
  try {
    const version = await deps.fetchVersion();
    if (cached && cached.version === version) return cached;
    const fresh = await deps.fetchCatalog();
    await deps.cache.set(fresh).catch(() => undefined);
    return fresh;
  } catch {
    return cached ?? bundledCatalog;
  }
}

/** 첫 화면은 기기 데이터로 바로 그리고, 뒤에서 서버와 맞춘다 */
export function useCatalog(): { catalog: Catalog; isRefreshing: boolean } {
  const local = useSuspenseQuery({ queryKey: ['catalog', 'local'], queryFn: () => readLocalCatalog(), staleTime: Infinity });
  const remote = useQuery({ queryKey: ['catalog', 'remote'], queryFn: () => loadCatalog(), staleTime: 5 * 60 * 1000 });
  return { catalog: remote.data ?? local.data, isRefreshing: remote.isFetching };
}
