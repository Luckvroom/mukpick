import raw from '../../../../shared/fixtures/catalog.json';
import type { Catalog } from '../domain/types';

export const cat = raw as unknown as Catalog;
export const byName = (n: string) => {
  const i = cat.ingredients.find((x) => x.name === n);
  if (!i) throw new Error(`no ingredient ${n}`);
  return i;
};
export const ids = (...names: string[]) => names.map((n) => byName(n).id);
export const dishByName = (n: string) => cat.dishes.find((d) => d.name === n)!;
export const cloneCat = (): Catalog => structuredClone(cat);
