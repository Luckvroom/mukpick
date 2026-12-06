import type { SupabaseClient } from '@supabase/supabase-js';
import type { FridgeItem } from '../domain/fridge';
import type { Database } from './database.types';
import type { Repos } from './repos';
import { supabase } from './supabase';

const check = <T extends { error: unknown }>(r: T) => { if (r.error) throw r.error; return r; };

/** 회원 데이터: Supabase 표 (RLS 로 본인 행만) */
export function remoteRepos(userId: string, client: SupabaseClient<Database> = supabase): Repos {
  return {
    fridge: {
      async list() {
        const { data } = check(await client.from('fridge_items')
          .select('ingredient_id, custom_name, name_snapshot, added_at').order('added_at').order('id'));
        return (data ?? []).map((r): FridgeItem => (r.ingredient_id
          ? { kind: 'known', ingredientId: r.ingredient_id, name: r.name_snapshot, addedAt: r.added_at }
          : { kind: 'custom', name: r.custom_name!, addedAt: r.added_at }));
      },
      async add(item) {
        const row: Database['public']['Tables']['fridge_items']['Insert'] = item.kind === 'known'
          ? { user_id: userId, ingredient_id: item.ingredientId, name_snapshot: item.name, added_at: item.addedAt }
          : { user_id: userId, custom_name: item.name, name_snapshot: item.name, added_at: item.addedAt };
        check(await client.from('fridge_items').upsert(row, {
          onConflict: item.kind === 'known' ? 'user_id,ingredient_id' : 'user_id,custom_name', ignoreDuplicates: true }));
      },
      async remove(key) {
        const q = client.from('fridge_items').delete().eq('user_id', userId);
        check(await ('ingredientId' in key ? q.eq('ingredient_id', key.ingredientId) : q.eq('custom_name', key.customName)));
      },
      async clear() { check(await client.from('fridge_items').delete().eq('user_id', userId)); },
    },
    favorites: {
      async list() {
        const { data } = check(await client.from('favorites').select('dish_id').order('created_at'));
        return (data ?? []).map((r) => r.dish_id);
      },
      async add(dishId) {
        check(await client.from('favorites').upsert({ user_id: userId, dish_id: dishId }, { onConflict: 'user_id,dish_id', ignoreDuplicates: true }));
      },
      async remove(dishId) { check(await client.from('favorites').delete().eq('user_id', userId).eq('dish_id', dishId)); },
    },
    weeklyPicks: {
      async get(week) {
        const { data } = check(await client.from('weekly_picks').select('weekday, dish_id').eq('week_start', week));
        return Object.fromEntries((data ?? []).map((r) => [r.weekday, r.dish_id]));
      },
      async set(week, weekday, dishId) {
        check(await client.from('weekly_picks').upsert({ user_id: userId, week_start: week, weekday, dish_id: dishId },
          { onConflict: 'user_id,week_start,weekday' }));
      },
    },
  };
}
