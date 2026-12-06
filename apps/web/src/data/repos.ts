import type { FridgeItem } from '../domain/fridge';

export type FridgeKey = { ingredientId: string } | { customName: string };

export interface FridgeRepo {
  list(): Promise<FridgeItem[]>;
  add(item: FridgeItem): Promise<void>;
  remove(key: FridgeKey): Promise<void>;
  clear(): Promise<void>;
}
export interface FavoritesRepo { list(): Promise<string[]>; add(dishId: string): Promise<void>; remove(dishId: string): Promise<void> }
export interface WeeklyPicksRepo {
  get(weekStart: string): Promise<Partial<Record<number, string>>>;
  set(weekStart: string, weekday: number, dishId: string): Promise<void>;
}
export interface Repos { fridge: FridgeRepo; favorites: FavoritesRepo; weeklyPicks: WeeklyPicksRepo }

export const sameItem = (a: FridgeItem, key: FridgeKey) =>
  'ingredientId' in key ? a.kind === 'known' && a.ingredientId === key.ingredientId : a.kind === 'custom' && a.name === key.customName;
export const keyOf = (i: FridgeItem): FridgeKey => (i.kind === 'known' ? { ingredientId: i.ingredientId } : { customName: i.name });
