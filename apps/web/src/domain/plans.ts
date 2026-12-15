// 일주일 식단 페이지(/plan/다이어트-일주일-식단 …): 월~일 저녁 메뉴 7개, 칼로리 합계, 장보기 목록, 밀키트.
// 화면(features/plan)과 빌드 때 미리 만드는 HTML(scripts/prerender.ts)이 같은 규칙을 쓴다.
// 메뉴 목록이 같으면 늘 같은 식단이 나온다(검색용 페이지가 배포마다 크게 바뀌지 않게).
import type { Catalog, CategoryId, Dish, Ingredient } from './types';

export const DAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'] as const;

/** 끼니가 되는 구분(군것질은 뺀다) */
const MEAL_CATEGORIES: CategoryId[] = ['korean', 'western', 'japanese', 'diet'];
/** 저녁 한 끼로 모자라지 않은 1인분 칼로리(반찬·국 하나만인 메뉴는 뺀다) */
const MIN_MEAL_KCAL = 250;
/** 한 재료를 일주일에 이만큼 넘게 쓰면 질리므로 피한다 */
const MAX_USES = 3;

export interface PlanDay { dayName: string; dish: Dish }
export interface ShoppingItem { ingredient: Ingredient; uses: number }

export interface WeekPlan {
  slug: string;
  /** 다른 페이지에서 가리킬 때 쓰는 짧은 이름 */
  name: string;
  title: string;
  lead: string;
  days: PlanDay[];
  totalKcal: number;
  avgKcal: number;
  /** 사야 할 재료(기본 양념 제외). 여러 날 쓰는 재료부터 */
  shopping: ShoppingItem[];
  /** 밀키트 링크가 있는 메뉴 */
  kits: Dish[];
}

const byName = (a: Dish, b: Dish) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

interface Rule {
  slug: string;
  name: string;
  keep: (d: Dish) => boolean;
  /** 지금까지 고른 메뉴에 d 를 더할 때의 비용(작을수록 먼저 고른다) */
  cost: (d: Dish, picked: Dish[], used: Set<string>) => number;
  title: (p: Omit<WeekPlan, 'title' | 'lead'>) => string;
  lead: (p: Omit<WeekPlan, 'title' | 'lead'>) => string;
}

const added = (d: Dish, used: Set<string>) => d.keyIngredientIds.filter((id) => !used.has(id)).length;
const overused = (d: Dish, picked: Dish[]) => d.keyIngredientIds.filter((id) => picked.filter((p) => p.keyIngredientIds.includes(id)).length >= MAX_USES).length;
const sameCatAsLast = (d: Dish, picked: Dish[]) => (picked.length > 0 && picked[picked.length - 1].categoryId === d.categoryId ? 1 : 0);

const RULES: Rule[] = [
  {
    slug: '다이어트-일주일-식단',
    name: '다이어트 일주일 식단',
    // 1인분 500kcal 이하 끼니. 다이어트식을 먼저, 350kcal 안팎으로. 산 재료를 조금씩 다시 쓰되 한 재료가 질리지 않게
    keep: (d) => d.kcalPerServing <= 500,
    cost: (d, picked, used) => added(d, used) * 30 + overused(d, picked) * 400 + sameCatAsLast(d, picked) * 40 + (d.categoryId === 'diet' ? 0 : 30) + Math.abs(d.kcalPerServing - 350) / 5,
    title: (p) => `다이어트 일주일 식단: 저녁 평균 ${p.avgKcal}kcal, 7일 메뉴와 장보기 목록`,
    lead: (p) => `1인분 250~500kcal 메뉴로 월요일부터 일요일까지 저녁 일곱 끼를 짰어요. 일주일 합계 약 ${p.totalKcal.toLocaleString('ko-KR')}kcal, 하루 평균 약 ${p.avgKcal}kcal예요. 산 재료를 여러 번 쓰되 같은 재료가 질리지 않게 골랐어요.`,
  },
  {
    slug: '자취-일주일-식단',
    name: '자취 일주일 식단',
    // 주재료 4개 이하. 이미 산 재료를 다시 쓰는 메뉴를 먼저 골라 장보기 재료 수를 줄인다
    keep: (d) => d.keyIngredientIds.length <= 4,
    cost: (d, picked, used) => added(d, used) * 100 + overused(d, picked) * 400 + sameCatAsLast(d, picked) * 30 + d.keyIngredientIds.length,
    title: (p) => `자취 일주일 식단: 재료 ${p.shopping.length}가지로 7일 저녁 해결`,
    lead: (p) => `혼자 사는 사람을 위해 산 재료를 여러 번 쓰는 메뉴로 일주일 저녁을 짰어요. 장보기 재료는 ${p.shopping.length}가지면 되고, 하루 평균 약 ${p.avgKcal}kcal예요.`,
  },
];

export const planPath = (slug: string) => `/plan/${encodeURIComponent(slug)}`;

function build(c: Catalog, r: Rule): WeekPlan | null {
  const pool = c.dishes
    .filter((d) => d.isActive && MEAL_CATEGORIES.includes(d.categoryId) && d.kcalPerServing >= MIN_MEAL_KCAL && (d.steps?.length ?? 0) > 0 && r.keep(d))
    .sort(byName);
  if (pool.length < DAY_NAMES.length) return null;

  const picked: Dish[] = [];
  const used = new Set<string>();
  while (picked.length < DAY_NAMES.length) {
    let best: Dish | null = null;
    let bestCost = Infinity;
    for (const d of pool) {
      if (picked.includes(d)) continue;
      const cost = r.cost(d, picked, used);
      if (cost < bestCost) { best = d; bestCost = cost; }
    }
    if (!best) break;
    picked.push(best);
    for (const id of best.keyIngredientIds) used.add(id);
  }

  const ing = new Map(c.ingredients.map((i) => [i.id, i]));
  const uses = new Map<string, number>();
  for (const d of picked) for (const id of d.keyIngredientIds) uses.set(id, (uses.get(id) ?? 0) + 1);
  const shopping = [...uses.entries()]
    .map(([id, n]) => ({ ingredient: ing.get(id), uses: n }))
    .filter((x): x is ShoppingItem => !!x.ingredient && !x.ingredient.isStaple)
    .sort((a, b) => b.uses - a.uses || a.ingredient.sort - b.ingredient.sort || (a.ingredient.name < b.ingredient.name ? -1 : 1));

  const totalKcal = picked.reduce((s, d) => s + d.kcalPerServing, 0);
  const base = {
    slug: r.slug,
    name: r.name,
    days: picked.map((dish, i) => ({ dayName: DAY_NAMES[i], dish })),
    totalKcal,
    avgKcal: Math.round(totalKcal / picked.length),
    shopping,
    kits: picked.filter((d) => !!d.kitUrl),
  };
  return { ...base, title: r.title(base), lead: r.lead(base) };
}

/** 메뉴가 일곱 개 이상 모이는 식단 전부 */
export function weekPlans(c: Catalog): WeekPlan[] {
  return RULES.map((r) => build(c, r)).filter((p): p is WeekPlan => !!p);
}

export function findPlan(c: Catalog, slug: string): WeekPlan | null {
  return weekPlans(c).find((p) => p.slug === slug) ?? null;
}
