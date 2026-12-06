import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useCatalog } from '../../data/catalog';
import { PAGE_SIZE, searchDishes } from '../../data/search';
import type { CategoryId } from '../../domain/types';

export function useSearch(ingredientIds: string[], cats: CategoryId[]) {
  const { catalog } = useCatalog();
  return useSuspenseInfiniteQuery({
    queryKey: ['search', catalog.version, [...ingredientIds].sort(), cats],
    queryFn: ({ pageParam }) => searchDishes(catalog, ingredientIds, cats, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (pages.length * PAGE_SIZE < last.total ? pages.length : undefined),
  });
}
