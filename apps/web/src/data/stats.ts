import { supabase } from './supabase';

/** 목록에 없는 재료 이름을 익명으로 센다. 실패해도 사용자에게는 아무것도 보이지 않는다. */
export function bumpCustomIngredient(name: string): void {
  void Promise.resolve()
    .then(() => supabase.rpc('bump_custom_ingredient', { name }))
    .catch(() => undefined);
}
