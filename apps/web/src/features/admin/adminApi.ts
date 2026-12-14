import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../data/database.types';
import { supabase } from '../../data/supabase';
import type { Catalog, CategoryId, DayTheme, ShapeKind } from '../../domain/types';

export interface DishInput {
  id: string | null; name: string; slug: string; categoryId: CategoryId; kcalPerServing: number; kcalNote: string | null;
  isActive: boolean; keyIngredientIds: string[]; optionalIngredientIds: string[];
}
export interface IngredientInput {
  id: string | null; name: string; groupId: string; shape: ShapeKind; color: string; kcalPer100g: number | null;
  isStaple: boolean; isActive: boolean;
  /** 쿠팡 파트너스 링크. 없으면 null */
  buyUrl: string | null;
}
export interface Usage { dbBytes: number; monthlyActiveUsers: number }

/** 관리자 화면이 서버와 주고받는 것. 권한은 서버(RLS·is_admin)가 막고, 화면은 그 결과만 보여 준다. */
export interface AdminApi {
  load(): Promise<Catalog>;
  usage(): Promise<Usage>;
  saveDish(d: DishInput): Promise<string>;
  saveIngredient(i: IngredientInput): Promise<string>;
  saveAlias(alias: string, ingredientId: string): Promise<void>;
  deleteAlias(alias: string): Promise<void>;
  saveDayTheme(t: DayTheme): Promise<void>;
  customStats(): Promise<{ name: string; count: number }[]>;
}

const must = <T>(r: { data: T; error: unknown }): NonNullable<T> => {
  if (r.error) throw r.error;
  if (r.data === null || r.data === undefined) throw new Error('서버가 빈 응답을 보냈어요');
  return r.data;
};
const ok = (r: { error: unknown }): void => {
  if (r.error) throw r.error;
};

export function supabaseAdminApi(client: SupabaseClient<Database> = supabase): AdminApi {
  return {
    load: async () => must(await client.rpc('get_catalog')) as unknown as Catalog,
    async usage() {
      const row = must(await client.rpc('admin_usage'))[0];
      if (!row) throw new Error('no usage row');
      return { dbBytes: Number(row.db_bytes), monthlyActiveUsers: Number(row.monthly_active_users) };
    },
    saveDish: async (d) => must(await client.rpc('admin_save_dish', {
      p_name: d.name, p_slug: d.slug, p_category: d.categoryId, p_kcal: d.kcalPerServing, p_active: d.isActive,
      p_key: d.keyIngredientIds, p_optional: d.optionalIngredientIds,
      ...(d.id ? { p_id: d.id } : {}), ...(d.kcalNote ? { p_kcal_note: d.kcalNote } : {}),
    })),
    async saveIngredient(i) {
      const row: Database['public']['Tables']['ingredients']['Insert'] = {
        ...(i.id ? { id: i.id } : {}), name: i.name, group_id: i.groupId, shape: i.shape, color: i.color,
        kcal_per_100g: i.kcalPer100g, is_staple: i.isStaple, is_active: i.isActive, buy_url: i.buyUrl, updated_at: new Date().toISOString(),
      };
      return must(await client.from('ingredients').upsert(row).select('id').single()).id;
    },
    async saveAlias(alias, ingredientId) {
      ok(await client.from('ingredient_aliases').upsert({ alias, ingredient_id: ingredientId }));
    },
    async deleteAlias(alias) {
      ok(await client.from('ingredient_aliases').delete().eq('alias', alias));
    },
    async saveDayTheme(t) {
      ok(await client.from('day_themes').update({ name: t.name, theme: t.theme, category_ids: t.categoryIds, max_kcal: t.maxKcal })
        .eq('weekday', t.weekday));
    },
    customStats: async () => must(await client.from('custom_ingredient_stats').select('name, count')
      .order('count', { ascending: false }).limit(200)),
  };
}
