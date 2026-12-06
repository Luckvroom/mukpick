import { get, set, update, type UseStore } from 'idb-keyval';
import type { FridgeItem } from '../domain/fridge';
import { keyOf, sameItem, type Repos } from './repos';

export const GUEST_KEYS = { fridge: 'guest.fridge', favorites: 'guest.favorites', weekly: 'guest.weekly', deviceId: 'guest.deviceId' } as const;

/** 비회원 데이터: 이 기기(IndexedDB)에만 저장 */
export function localRepos(store?: UseStore): Repos {
  return {
    fridge: {
      list: async () => (await get<FridgeItem[]>(GUEST_KEYS.fridge, store)) ?? [],
      add: (item) => update<FridgeItem[]>(GUEST_KEYS.fridge, (xs = []) => (xs.some((x) => sameItem(x, keyOf(item))) ? xs : [...xs, item]), store),
      remove: (key) => update<FridgeItem[]>(GUEST_KEYS.fridge, (xs = []) => xs.filter((x) => !sameItem(x, key)), store),
      clear: () => set(GUEST_KEYS.fridge, [], store),
    },
    favorites: {
      list: async () => (await get<string[]>(GUEST_KEYS.favorites, store)) ?? [],
      add: (id) => update<string[]>(GUEST_KEYS.favorites, (xs = []) => (xs.includes(id) ? xs : [...xs, id]), store),
      remove: (id) => update<string[]>(GUEST_KEYS.favorites, (xs = []) => xs.filter((x) => x !== id), store),
    },
    weeklyPicks: {
      get: async (week) => (await get<Record<string, Record<number, string>>>(GUEST_KEYS.weekly, store))?.[week] ?? {},
      set: (week, weekday, dishId) => update<Record<string, Record<number, string>>>(GUEST_KEYS.weekly,
        (all = {}) => ({ ...all, [week]: { ...all[week], [weekday]: dishId } }), store),
    },
  };
}

/** 비회원 추천 섞기용 기기 id (개인정보 아님, 이 기기에만 있음) */
export async function guestDeviceId(store?: UseStore): Promise<string> {
  const existing = await get<string>(GUEST_KEYS.deviceId, store);
  if (existing) return existing;
  const id = crypto.randomUUID();
  await set(GUEST_KEYS.deviceId, id, store);
  return id;
}

export async function clearGuestData(store?: UseStore): Promise<void> {
  await Promise.all([set(GUEST_KEYS.fridge, [], store), set(GUEST_KEYS.favorites, [], store), set(GUEST_KEYS.weekly, {}, store)]);
}
