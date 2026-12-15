export type CategoryId = 'western' | 'japanese' | 'korean' | 'diet' | 'snack';
export type ShapeKind = 'circle' | 'oval' | 'ovalw' | 'rect' | 'square' | 'roundsq' | 'triangle' | 'bar' | 'leaf' | 'drop'
  | 'crescent' | 'semicircle' | 'mushroom' | 'cloud' | 'heart' | 'chili' | 'sprout' | 'wave' | 'can' | 'carton' | 'cup' | 'jar' | 'bread' | 'box';
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface IngredientGroup { id: string; name: string; sort: number }
export interface Ingredient {
  id: string; name: string; groupId: string; shape: ShapeKind; color: string;
  kcalPer100g: number | null; nutritionSource: string; isStaple: boolean; isActive: boolean; sort: number;
  /** 쿠팡 파트너스 링크. 관리자가 넣은 재료만 있다(앱 내장 카탈로그에는 없다) */
  buyUrl?: string | null;
}
export interface Category { id: CategoryId; name: string; sort: number }
export interface Dish {
  id: string; slug: string; name: string; categoryId: CategoryId; kcalPerServing: number;
  kcalNote: string | null; keyIngredientIds: string[]; optionalIngredientIds: string[]; steps: string[] | null; isActive: boolean;
  /** 밀키트 쿠팡 파트너스 링크(있을 때만) */
  kitUrl?: string | null;
}
export interface DayTheme { weekday: Weekday; name: string; theme: string; categoryIds: CategoryId[]; maxKcal: number | null }
export interface Catalog {
  version: number; groups: IngredientGroup[]; ingredients: Ingredient[];
  aliases: Record<string, string>; categories: Category[]; dishes: Dish[]; dayThemes: DayTheme[];
}
