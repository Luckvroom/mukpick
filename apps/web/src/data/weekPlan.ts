import type { Catalog, Weekday } from '../domain/types';
import { weekDays } from '../domain/week';
import { planWeek, type DayPlan } from '../domain/weekly';
import { isNetworkError, ServerError } from './network';
import { supabase } from './supabase';

type Row = { weekday: number; dish_id: string | null; candidate_ids: string[]; hit_ids: string[]; miss_ids: string[] };
export type WeekRpc = (args: { ingredient_ids: string[]; week_start: string; seed: string; picks: Record<string, string> }) =>
  Promise<{ data: Row[] | null; error: { message: string; code?: string } | null }>;

const defaultRpc: WeekRpc = async (args) => {
  const { data, error } = await supabase.rpc('weekly_plan', args);
  return { data: data as Row[] | null, error };
};

/** 서버 weekly_plan 이 기준, 네트워크가 안 되면 같은 규칙의 기기 계산 */
export async function fetchWeekPlan(c: Catalog, ingredientIds: string[], weekStart: string, seed: string,
  picks: Partial<Record<number, string>>, rpc: WeekRpc = defaultRpc): Promise<DayPlan[]> {
  try {
    const { data, error } = await rpc({ ingredient_ids: ingredientIds, week_start: weekStart, seed, picks: picks as Record<string, string> });
    if (error) {
      if (isNetworkError(error)) throw new TypeError(error.message);
      throw new ServerError(error.message, error.code);
    }
    const dishes = new Map(c.dishes.map((d) => [d.id, d]));
    const themes = new Map(c.dayThemes.map((t) => [t.weekday, t]));
    const dates = new Map(weekDays(weekStart).map((d) => [d.weekday, d.date]));
    return (data ?? []).map((r) => {
      const weekday = r.weekday as Weekday;
      return {
        weekday, date: dates.get(weekday)!, theme: themes.get(weekday)!, dish: (r.dish_id && dishes.get(r.dish_id)) || null,
        candidateIds: r.candidate_ids, hitIds: r.hit_ids, missIds: r.miss_ids,
      };
    });
  } catch (e) {
    if (!isNetworkError(e)) throw e;
    return planWeek(c, ingredientIds, weekStart, seed, picks);
  }
}
