import type { Catalog } from '../domain/types';
import { cat } from '../test/catalog';
import { loadCatalog, type CatalogDeps } from './catalog';

const v = (version: number): Catalog => ({ ...cat, version });

function deps(o: { cached?: Catalog; version?: number | Error; remote?: Catalog | Error }) {
  let stored = o.cached;
  const d = {
    fetchVersion: vi.fn(async () => { if (o.version instanceof Error) throw o.version; return o.version ?? 1; }),
    fetchCatalog: vi.fn(async () => { if (o.remote instanceof Error) throw o.remote; return o.remote ?? v(1); }),
    cache: { get: vi.fn(async () => stored), set: vi.fn(async (c: Catalog) => { stored = c; }) },
  } satisfies CatalogDeps;
  return d;
}
const offline = () => new TypeError('Failed to fetch');

test('uses cache when version unchanged', async () => {
  const d = deps({ cached: v(3), version: 3 });
  expect((await loadCatalog(d)).version).toBe(3);
  expect(d.fetchCatalog).not.toHaveBeenCalled();
});

test('refreshes when version changed', async () => {
  const d = deps({ cached: v(3), version: 4, remote: v(4) });
  expect((await loadCatalog(d)).version).toBe(4);
  expect(d.cache.set).toHaveBeenCalledWith(expect.objectContaining({ version: 4 }));
});

test('falls back to bundled catalog', async () => {
  const d = deps({ version: offline(), remote: offline() });
  const c = await loadCatalog(d);
  expect(c.dishes).toHaveLength(138);
  expect(d.cache.set).not.toHaveBeenCalled();
});

test('keeps cache when refresh fails', async () => {
  const d = deps({ cached: v(3), version: 4, remote: offline() });
  expect((await loadCatalog(d)).version).toBe(3);
});

test('keeps cache when version check fails', async () => {
  const d = deps({ cached: v(3), version: offline() });
  expect((await loadCatalog(d)).version).toBe(3);
});

test('first online visit fetches and caches', async () => {
  const d = deps({ version: 2, remote: v(2) });
  expect((await loadCatalog(d)).version).toBe(2);
  expect(d.cache.set).toHaveBeenCalledTimes(1);
});
