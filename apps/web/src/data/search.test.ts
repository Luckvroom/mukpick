import { cat, dishByName, ids } from '../test/catalog';
import { PAGE_SIZE, searchDishes, type RpcFn } from './search';

const fridge = ids('김치', '돼지고기', '두부', '대파', '양파', '달걀', '당근');

test('falls back to device on network error', async () => {
  const rpc: RpcFn = async () => { throw new TypeError('Failed to fetch'); };
  const r = await searchDishes(cat, fridge, ['korean'], 0, rpc);
  expect(r.source).toBe('device');
  expect(r.items.map((m) => m.dish.name).slice(0, 2)).toEqual(['김치찌개', '계란말이']);
  expect(r.items).toHaveLength(PAGE_SIZE);
  expect(r.total).toBeGreaterThan(PAGE_SIZE);
});

test('falls back when supabase reports a fetch failure as error object', async () => {
  const rpc: RpcFn = async () => ({ data: null, error: { message: 'TypeError: Failed to fetch' } });
  expect((await searchDishes(cat, fridge, ['korean'], 0, rpc)).source).toBe('device');
});

test('server error other than network is shown, not hidden', async () => {
  const rpc: RpcFn = async () => ({ data: null, error: { message: 'permission denied for function match_dishes', code: '42501' } });
  await expect(searchDishes(cat, fridge, ['korean'], 0, rpc)).rejects.toThrow('permission denied');
});

test('maps server rows to catalog dishes with paging', async () => {
  const kimchi = dishByName('김치찌개');
  const calls: unknown[] = [];
  const rpc: RpcFn = async (args) => {
    calls.push(args);
    return { data: [{ dish_id: kimchi.id, hit_ids: kimchi.keyIngredientIds, miss_ids: [], ratio: 1, total: 9 }], error: null };
  };
  const r = await searchDishes(cat, fridge, ['korean'], 1, rpc);
  expect(calls[0]).toEqual({ ingredient_ids: fridge, category_ids: ['korean'], lim: PAGE_SIZE, off: PAGE_SIZE });
  expect(r).toMatchObject({ source: 'server', total: 9 });
  expect(r.items[0]).toMatchObject({ dish: kimchi, ratio: 1, missIds: [] });
});

test('device paging returns second page', async () => {
  const rpc: RpcFn = async () => { throw new TypeError('Failed to fetch'); };
  const p0 = await searchDishes(cat, fridge, ['korean', 'western', 'japanese', 'diet', 'snack'], 0, rpc);
  const p1 = await searchDishes(cat, fridge, ['korean', 'western', 'japanese', 'diet', 'snack'], 1, rpc);
  expect(p1.items[0].dish.id).not.toBe(p0.items[0].dish.id);
});
