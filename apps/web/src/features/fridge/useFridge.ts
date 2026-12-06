import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useCatalog } from '../../data/catalog';
import { keyOf, sameItem, type FridgeKey } from '../../data/repos';
import { useRepos, useSession } from '../../data/session';
import { bumpCustomIngredient } from '../../data/stats';
import { resolveIngredient, type Resolved } from '../../domain/aliases';
import { itemKey, searchableIds, toDisplayItems, type FridgeItem } from '../../domain/fridge';

type Op = { type: 'add'; item: FridgeItem } | { type: 'remove'; key: FridgeKey } | { type: 'clear' };

const apply = (xs: FridgeItem[], op: Op): FridgeItem[] => {
  if (op.type === 'clear') return [];
  if (op.type === 'remove') return xs.filter((x) => !sameItem(x, op.key));
  return xs.some((x) => sameItem(x, keyOf(op.item))) ? xs : [...xs, op.item];
};

export type AddResult = Resolved | { kind: 'duplicate'; name: string };

export function useFridgeKey() {
  const { session } = useSession();
  return ['fridge', session?.user.id ?? 'guest'] as const;
}

export function useFridge() {
  const { catalog } = useCatalog();
  const repos = useRepos();
  const qc = useQueryClient();
  const key = useFridgeKey();
  const { data: items } = useSuspenseQuery({ queryKey: key, queryFn: () => repos.fridge.list() });
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (op: Op) => (op.type === 'add' ? repos.fridge.add(op.item) : op.type === 'remove' ? repos.fridge.remove(op.key) : repos.fridge.clear()),
    onMutate: async (op) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<FridgeItem[]>(key) ?? [];
      qc.setQueryData(key, apply(prev, op));
      return { prev };
    },
    onError: (_e, _op, ctx) => { if (ctx) qc.setQueryData(key, ctx.prev); },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  const add = (item: FridgeItem) => { setLastAdded(itemKey(item)); mutation.mutate({ type: 'add', item }); };
  const now = () => new Date().toISOString();

  return {
    items,
    display: useMemo(() => toDisplayItems(catalog, items), [catalog, items]),
    ingredientIds: useMemo(() => searchableIds(catalog, items), [catalog, items]),
    lastAdded,
    has: (ingredientId: string) => items.some((i) => i.kind === 'known' && i.ingredientId === ingredientId),
    toggle(ingredientId: string, name: string) {
      if (items.some((i) => sameItem(i, { ingredientId }))) mutation.mutate({ type: 'remove', key: { ingredientId } });
      else add({ kind: 'known', ingredientId, name, addedAt: now() });
    },
    removeByDisplayKey(displayKey: string) {
      const item = items.find((i) => itemKey(i) === displayKey || (i.kind === 'known' && i.ingredientId === displayKey));
      if (item) mutation.mutate({ type: 'remove', key: keyOf(item) });
    },
    addByName(raw: string): AddResult {
      const r = resolveIngredient(catalog, raw);
      if (r.kind === 'invalid') return r;
      const exists = items.some((i) => (r.kind === 'known' ? sameItem(i, { ingredientId: r.ingredientId }) : sameItem(i, { customName: r.name })));
      if (exists) return { kind: 'duplicate', name: r.name };
      add(r.kind === 'known' ? { kind: 'known', ingredientId: r.ingredientId, name: r.name, addedAt: now() } : { kind: 'custom', name: r.name, addedAt: now() });
      if (r.kind === 'custom') bumpCustomIngredient(r.name);
      return r;
    },
    clear: () => mutation.mutate({ type: 'clear' }),
  };
}
export type FridgeApi = ReturnType<typeof useFridge>;
