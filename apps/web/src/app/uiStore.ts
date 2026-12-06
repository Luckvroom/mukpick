import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CategoryId } from '../domain/types';

export const ALL_CATEGORIES: CategoryId[] = ['western', 'japanese', 'korean', 'diet', 'snack'];

interface UiState { cats: CategoryId[]; toggleCat(id: CategoryId): void }

export const useUiStore = create<UiState>()(persist(
  (set) => ({
    cats: ALL_CATEGORIES,
    toggleCat: (id) => set((s) => ({ cats: s.cats.includes(id) ? s.cats.filter((c) => c !== id) : ALL_CATEGORIES.filter((c) => c === id || s.cats.includes(c)) })),
  }),
  { name: 'ui.cats' },
));

export function parseCats(raw: string | null): CategoryId[] {
  const set = new Set((raw ?? '').split(','));
  return ALL_CATEGORIES.filter((c) => set.has(c));
}
