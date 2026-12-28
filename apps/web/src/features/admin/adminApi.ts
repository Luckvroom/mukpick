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
/** 쿠팡 링크 클릭 합계(재료·화면별) */
export interface BuyClickRow { ingredientId: string; place: string; clicks: number }
/** 밀키트 링크 클릭 합계(메뉴·화면별) */
export interface KitClickRow { dishId: string; place: string; clicks: number }
export interface Usage { dbBytes: number; monthlyActiveUsers: number }
/** 플랫폼 하나에 붙일 글 */
export interface ShortCaption { title: string; description: string; hashtags: string }
export type ShortPlatform = 'youtube' | 'naver' | 'instagram';
/** 숏츠 주제: 메뉴 레시피, 월 활용도 TOP 5, 화 ○○ 남았다면, 목 냉장고 유형 퀴즈 */
export type ShortKind = 'recipe' | 'topbuy' | 'leftover' | 'type';
/** 매일 숏츠 한 편(관리자 컴퓨터의 mukpick_shorts/scripts/daily.mjs 가 올린다) */
export interface DailyShort {
  day: string; videoPath: string; kind: ShortKind;
  /** 레시피면 메뉴 이름, 주제 숏츠면 주제 한 줄(예: "냉장고 유형: 계란 장인형") */
  label: string;
  /** 레시피 숏츠의 메뉴 주소 조각. 주제 숏츠는 null */
  dishSlug: string | null;
  /** 플랫폼별 글. 유튜브 글은 언제나 있다 */
  captions: Partial<Record<ShortPlatform, ShortCaption>> & { youtube: ShortCaption };
  /** 고정 댓글에 올릴 글(쿠팡 링크 + 고지). 없으면 null */
  pinned: string | null;
  createdAt: string;
}
/** 예전 매주 숏츠 한 편(mukpick_shorts/scripts/weekly.mjs, 지금은 손으로만 돌린다) */
export interface WeeklyShort {
  weekStart: string; videoPath: string; title: string; description: string; hashtags: string;
  dishes: { dayName: string; name: string; slug: string; kcal: number }[]; createdAt: string;
}

/** 관리자 화면이 서버와 주고받는 것. 권한은 서버(RLS·is_admin)가 막고, 화면은 그 결과만 보여 준다. */
export interface AdminApi {
  load(): Promise<Catalog>;
  usage(): Promise<Usage>;
  saveDish(d: DishInput): Promise<string>;
  saveIngredient(i: IngredientInput): Promise<string>;
  /** 재료 여러 개의 쿠팡 링크만 바꾼다(한 번에 붙여 넣기) */
  saveBuyLinks(links: { id: string; buyUrl: string }[]): Promise<void>;
  /** 메뉴 여러 개의 밀키트 링크만 바꾼다(null 이면 지움) */
  saveKitLinks(links: { id: string; kitUrl: string | null }[]): Promise<void>;
  saveAlias(alias: string, ingredientId: string): Promise<void>;
  deleteAlias(alias: string): Promise<void>;
  saveDayTheme(t: DayTheme): Promise<void>;
  customStats(): Promise<{ name: string; count: number }[]>;
  /** 최근 days 일(1~180) 쿠팡 링크 클릭 합계 */
  buyClicks(days: number): Promise<BuyClickRow[]>;
  /** 최근 days 일 밀키트 링크 클릭 합계 */
  kitClicks(days: number): Promise<KitClickRow[]>;
  /** 클릭이 처음 쌓인 날(YYYY-MM-DD). 아직 없으면 null */
  clicksSince(): Promise<string | null>;
  /** 최근 것부터 */
  dailyShorts(): Promise<DailyShort[]>;
  weeklyShorts(): Promise<WeeklyShort[]>;
  /** 비공개 저장소의 영상을 잠깐(1시간) 열 수 있는 주소. download 를 주면 그 이름으로 내려받는다 */
  shortUrl(videoPath: string, download?: string): Promise<string>;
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
    async saveBuyLinks(links) {
      // 링크 칸만 바꾸므로 재료마다 update 한 번씩(재료는 많아야 100개 남짓). 하나라도 실패하면 거기서 멈추고 알린다
      for (const l of links) {
        ok(await client.from('ingredients').update({ buy_url: l.buyUrl, updated_at: new Date().toISOString() }).eq('id', l.id));
      }
    },
    async saveKitLinks(links) {
      for (const l of links) ok(await client.from('dishes').update({ kit_url: l.kitUrl, updated_at: new Date().toISOString() }).eq('id', l.id));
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
    buyClicks: async (days) => must(await client.rpc('admin_buy_clicks', { p_days: days }))
      .map((r) => ({ ingredientId: r.ingredient_id, place: r.place, clicks: Number(r.clicks) })),
    kitClicks: async (days) => must(await client.rpc('admin_kit_clicks', { p_days: days }))
      .map((r) => ({ dishId: r.dish_id, place: r.place, clicks: Number(r.clicks) })),
    async clicksSince() {
      const r = await client.rpc('admin_clicks_since');
      if (r.error) throw r.error;
      return r.data ?? null;
    },
    customStats: async () => must(await client.from('custom_ingredient_stats').select('name, count')
      .order('count', { ascending: false }).limit(200)),
    async dailyShorts() {
      const rows = must(await client.from('daily_shorts').select('*').order('day', { ascending: false }).limit(31));
      return rows.map((r) => {
        const x = (r.extras && typeof r.extras === 'object' && !Array.isArray(r.extras) ? r.extras : {}) as Record<string, unknown>;
        const cap = (k: string): ShortCaption | undefined => {
          const v = x[k] as Partial<ShortCaption> | undefined;
          return v && typeof v.title === 'string' && typeof v.description === 'string' && typeof v.hashtags === 'string' ? { title: v.title, description: v.description, hashtags: v.hashtags } : undefined;
        };
        const youtube = { title: r.title, description: r.description, hashtags: r.hashtags };
        const naver = cap('naver');
        const instagram = cap('instagram');
        return {
          day: r.day, videoPath: r.video_path, kind: (['recipe', 'topbuy', 'leftover', 'type'].includes(r.kind) ? r.kind : 'recipe') as ShortKind,
          label: r.dish_name, dishSlug: r.dish_slug,
          captions: { youtube, ...(naver ? { naver } : {}), ...(instagram ? { instagram } : {}) },
          pinned: typeof x.pinned === 'string' && x.pinned ? x.pinned : null,
          createdAt: r.created_at,
        };
      });
    },
    async weeklyShorts() {
      const rows = must(await client.from('weekly_shorts').select('*').order('week_start', { ascending: false }).limit(20));
      return rows.map((r) => ({
        weekStart: r.week_start, videoPath: r.video_path, title: r.title, description: r.description, hashtags: r.hashtags,
        dishes: (Array.isArray(r.dishes) ? r.dishes : []) as unknown as WeeklyShort['dishes'], createdAt: r.created_at,
      }));
    },
    async shortUrl(videoPath, download) {
      const r = await client.storage.from('shorts').createSignedUrl(videoPath, 3600, download ? { download } : undefined);
      if (r.error) throw r.error;
      return r.data.signedUrl;
    },
  };
}
