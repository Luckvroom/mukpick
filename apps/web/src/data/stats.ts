import { supabase } from './supabase';

/** 목록에 없는 재료 이름을 익명으로 센다. 실패해도 사용자에게는 아무것도 보이지 않는다. */
export function bumpCustomIngredient(name: string): void {
  void Promise.resolve()
    .then(() => supabase.rpc('bump_custom_ingredient', { name }))
    .catch(() => undefined);
}

/** 쿠팡 링크가 어느 화면에서 눌렸는지(관리자 '쿠팡 클릭' 에서 본다). 서버 함수가 정해 둔 이름만 받는다 */
export type BuyPlace = 'results' | 'dish' | 'with' | 'nextbuy' | 'shopping' | 'cup' | 'today' | 'cook' | 'plan' | 'quiz' | 'vote' | 'swap' | 'errand';

/** 밀키트 링크가 보이는 화면(서버 함수가 정해 둔 이름만 받는다) */
export type KitPlace = 'dish' | 'cook' | 'cup' | 'today' | 'plan' | 'home' | 'situation' | 'list' | 'quiz' | 'vote';

/** 밀키트 링크 클릭을 익명으로 센다(메뉴·화면·날짜별 횟수만) */
export function bumpKitClick(dishId: string, place: KitPlace): void {
  void Promise.resolve()
    .then(() => supabase.rpc('bump_kit_click', { p_dish_id: dishId, p_place: place }))
    .catch(() => undefined);
}

/** 쿠팡 링크 클릭을 익명으로 센다(재료·화면·날짜별 횟수만). 실패해도 사용자에게는 아무것도 보이지 않는다 */
export function bumpBuyClick(ingredientId: string, place: BuyPlace): void {
  void Promise.resolve()
    .then(() => supabase.rpc('bump_buy_click', { p_ingredient_id: ingredientId, p_place: place }))
    .catch(() => undefined);
}
