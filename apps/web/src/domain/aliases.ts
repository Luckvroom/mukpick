import { activeIngredients } from './fridge';
import type { Catalog } from './types';

export const MAX_CUSTOM_NAME = 12;

export function normalizeName(raw: string): string {
  return raw.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export type Resolved =
  | { kind: 'known'; ingredientId: string; name: string }
  | { kind: 'custom'; name: string }
  | { kind: 'invalid'; reason: 'empty' | 'too_long' };

export function resolveIngredient(c: Catalog, raw: string): Resolved {
  const name = normalizeName(raw);
  if (!name) return { kind: 'invalid', reason: 'empty' };
  const active = activeIngredients(c);
  const direct = [...active.values()].find((i) => i.name === name);
  const viaAlias = direct ?? active.get(c.aliases[name] ?? '');
  if (viaAlias) return { kind: 'known', ingredientId: viaAlias.id, name: viaAlias.name };
  if ([...name].length > MAX_CUSTOM_NAME) return { kind: 'invalid', reason: 'too_long' };
  return { kind: 'custom', name };
}
