import type { FridgeItem } from '../domain/fridge';
import { keyOf, sameItem, type Repos } from '../data/repos';

/** 테스트용 서버 대역: 메모리에 저장 */
export function memoryRepos() {
  const state = { fridge: [] as FridgeItem[], favorites: [] as string[], weekly: {} as Record<string, Record<number, string>> };
  const repos: Repos = {
    fridge: {
      list: async () => [...state.fridge],
      add: async (i) => { if (!state.fridge.some((x) => sameItem(x, keyOf(i)))) state.fridge.push(i); },
      remove: async (k) => { state.fridge = state.fridge.filter((x) => !sameItem(x, k)); },
      clear: async () => { state.fridge = []; },
    },
    favorites: {
      list: async () => [...state.favorites],
      add: async (id) => { if (!state.favorites.includes(id)) state.favorites.push(id); },
      remove: async (id) => { state.favorites = state.favorites.filter((x) => x !== id); },
    },
    weeklyPicks: {
      get: async (w) => ({ ...state.weekly[w] }),
      set: async (w, d, id) => { state.weekly[w] = { ...state.weekly[w], [d]: id }; },
    },
  };
  return { repos, state };
}
