import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRepos, useSession } from '../../data/session';
import type { FavoriteProps } from '../search/DishRow';

/** 즐겨찾기는 회원만. 비회원이 하트를 누르면 로그인 화면으로 보내고, 로그인 뒤 지금 화면으로 돌아온다. */
export function useFavorites() {
  const { session } = useSession();
  const repos = useRepos();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const userId = session?.user.id ?? null;
  const key = ['favorites', userId ?? 'guest'] as const;
  const { data } = useSuspenseQuery({ queryKey: key, queryFn: () => (userId ? repos.favorites.list() : Promise.resolve([] as string[])) });
  const ids = useMemo(() => new Set(data), [data]);

  const mutation = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => (on ? repos.favorites.add(id) : repos.favorites.remove(id)),
    onMutate: async ({ id, on }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key) ?? [];
      qc.setQueryData(key, on ? [...prev.filter((x) => x !== id), id] : prev.filter((x) => x !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx) qc.setQueryData(key, ctx.prev); },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  const toggle = (dishId: string) => {
    if (!userId) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    mutation.mutate({ id: dishId, on: !ids.has(dishId) });
  };
  const favoriteFor = (dishId: string): FavoriteProps => ({ isFavorite: ids.has(dishId), onToggleFavorite: () => toggle(dishId) });

  return { ids, order: data, toggle, favoriteFor, signedIn: !!userId };
}
