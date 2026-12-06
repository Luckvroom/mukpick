import { fnv1a32 } from './hash';
import { ratioOf } from './match';
import type { Catalog, DayTheme, Dish, Weekday } from './types';
import { weekDays } from './week';

export interface DayPlan {
  weekday: Weekday; date: string; theme: DayTheme; dish: Dish | null;
  candidateIds: string[]; hitIds: string[]; missIds: string[];
}

/** 설계 10장: 월→일, 요일 주제의 후보를 비율 내림 → 해시 오름으로 정렬, 앞 요일에서 고른 음식 제외 */
export function planWeek(c: Catalog, ingredientIds: string[], weekStart: string, seed: string,
  picks: Partial<Record<number, string>>): DayPlan[] {
  const have = new Set(ingredientIds);
  const used = new Set<string>();
  const themes = new Map(c.dayThemes.map((t) => [t.weekday, t]));

  return weekDays(weekStart).map(({ weekday, date }) => {
    const theme = themes.get(weekday)!;
    const cats = new Set(theme.categoryIds);
    const ranked = c.dishes
      .filter((d) => d.isActive && cats.has(d.categoryId) && (theme.maxKcal == null || d.kcalPerServing <= theme.maxKcal) && !used.has(d.id))
      .map((d) => ({ d, ratio: ratioOf(c, d, have).ratio, h: fnv1a32(`${seed}:${weekday}:${d.id}`) }))
      .sort((a, b) => b.ratio - a.ratio || a.h - b.h);
    const candidateIds = ranked.map((r) => r.d.id);
    const picked = ranked.find((r) => r.d.id === picks[weekday]) ?? ranked[0];
    if (!picked) return { weekday, date, theme, dish: null, candidateIds, hitIds: [], missIds: [] };
    used.add(picked.d.id);
    const { hitIds, missIds } = ratioOf(c, picked.d, have);
    return { weekday, date, theme, dish: picked.d, candidateIds, hitIds, missIds };
  });
}

export function nextCandidate(plan: DayPlan): string | null {
  if (!plan.dish || plan.candidateIds.length === 0) return null;
  const i = plan.candidateIds.indexOf(plan.dish.id);
  return plan.candidateIds[(i + 1) % plan.candidateIds.length];
}
