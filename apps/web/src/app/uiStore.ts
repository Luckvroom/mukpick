import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CategoryId } from '../domain/types';

export const ALL_CATEGORIES: CategoryId[] = ['western', 'japanese', 'korean', 'diet', 'snack'];

interface UiState {
  cats: CategoryId[];
  /** '랜덤'을 골랐는지(구분 없이 전체 메뉴에서 뽑는다). 켜져 있는 동안 cats 는 쓰지 않고 그대로 둔다(끄면 돌아온다) */
  random: boolean;
  toggleCat(id: CategoryId): void;
  toggleRandom(): void;
}

export const useUiStore = create<UiState>()(persist(
  (set) => ({
    cats: ALL_CATEGORIES,
    random: false,
    toggleCat: (id) => set((s) => (s.random
      // 랜덤 중에는 구분이 모두 꺼져 보인다. 하나를 누르면 그것만 고른 것으로 한다
      ? { random: false, cats: [id] }
      : { cats: s.cats.includes(id) ? s.cats.filter((c) => c !== id) : ALL_CATEGORIES.filter((c) => c === id || s.cats.includes(c)) })),
    toggleRandom: () => set((s) => ({ random: !s.random })),
  }),
  { name: 'ui.cats' },
));

export function parseCats(raw: string | null): CategoryId[] {
  const set = new Set((raw ?? '').split(','));
  return ALL_CATEGORIES.filter((c) => set.has(c));
}
