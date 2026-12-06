import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useCatalog } from '../../data/catalog';
import { guestDeviceId } from '../../data/localRepos';
import { useRepos, useSession } from '../../data/session';
import { fetchWeekPlan } from '../../data/weekPlan';
import { kstWeekday, kstWeekStart } from '../../domain/week';
import { nextCandidate, type DayPlan } from '../../domain/weekly';
import { useFridge } from '../fridge/useFridge';

export function useWeek(now: Date = new Date()) {
  const { catalog } = useCatalog();
  const { session } = useSession();
  const repos = useRepos();
  const fridge = useFridge();
  const qc = useQueryClient();
  const who = session?.user.id ?? 'guest';
  const weekStart = kstWeekStart(now);

  const { data: deviceId } = useSuspenseQuery({ queryKey: ['deviceId'], queryFn: () => guestDeviceId(), staleTime: Infinity });
  const seed = `${session?.user.id ?? deviceId}:${weekStart}`;
  const picksKey = ['weekPicks', who, weekStart];
  const { data: picks } = useSuspenseQuery({ queryKey: picksKey, queryFn: () => repos.weeklyPicks.get(weekStart) });
  const { data: days } = useSuspenseQuery({
    queryKey: ['weekPlan', catalog.version, weekStart, seed, [...fridge.ingredientIds].sort(), picks],
    queryFn: () => fetchWeekPlan(catalog, fridge.ingredientIds, weekStart, seed, picks),
  });

  const save = useMutation({
    mutationFn: ({ weekday, dishId }: { weekday: number; dishId: string }) => repos.weeklyPicks.set(weekStart, weekday, dishId),
    onMutate: ({ weekday, dishId }) => {
      const prev = qc.getQueryData<Partial<Record<number, string>>>(picksKey) ?? {};
      qc.setQueryData(picksKey, { ...prev, [weekday]: dishId });
      return { prev };
    },
    onError: (_e, _v, ctx) => { if (ctx) qc.setQueryData(picksKey, ctx.prev); },
  });

  return {
    days,
    todayWeekday: kstWeekday(now),
    reroll(day: DayPlan) {
      const next = nextCandidate(day);
      if (next) save.mutate({ weekday: day.weekday, dishId: next });
    },
  };
}
