// 조건별 메뉴 모음(/list/한식, /list/300kcal-이하 …)과 "오늘 뭐 먹지" 뽑기.
// 화면(features/list, features/today)과 빌드 때 미리 만드는 HTML(scripts/prerender.ts)이 같은 규칙을 쓴다.
import { inSeason, SITUATIONS, type Season } from './situations';
import type { Catalog, CategoryId, Dish } from './types';

export interface Collection {
  /** 주소에 쓰는 이름 */
  slug: string;
  /** 다른 페이지에서 이 모음을 가리킬 때 쓰는 짧은 이름 */
  name: string;
  /** 페이지 제목. 메뉴 수가 들어간다 */
  title: string;
  lead: string;
  dishes: Dish[];
  /** 상황별 모음이면 첫 화면 버튼 글자 */
  situation?: string;
  /** 시즌 모음이면 첫 화면에 나오는 기간 */
  season?: Season;
}

const byName = (a: Dish, b: Dish) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
const byKcal = (a: Dish, b: Dish) => a.kcalPerServing - b.kcalPerServing || byName(a, b);
const byFewest = (a: Dish, b: Dish) => a.keyIngredientIds.length - b.keyIngredientIds.length || byName(a, b);

const NOODLES = ['파스타면', '라면', '우동면', '소면', '칼국수면'];
const SOUP_NAME = /(국|찌개|탕|수프|시루)$/;

interface Rule { slug: string; name: string; lead: string; keep: (d: Dish, has: (names: string[]) => boolean) => boolean; sort: (a: Dish, b: Dish) => number }

const RULES: Rule[] = [
  { slug: '300kcal-이하', name: '300kcal 이하 요리', lead: '1인분 칼로리가 300kcal를 넘지 않는 메뉴예요. 칼로리가 낮은 것부터 보여 드려요.', keep: (d) => d.kcalPerServing <= 300, sort: byKcal },
  { slug: '500kcal-이하', name: '500kcal 이하 요리', lead: '1인분 칼로리가 500kcal를 넘지 않는 메뉴예요. 칼로리가 낮은 것부터 보여 드려요.', keep: (d) => d.kcalPerServing <= 500, sort: byKcal },
  { slug: '재료-3개-이하', name: '재료 3개 이하로 만드는 요리', lead: '주재료가 세 가지를 넘지 않는 간단한 메뉴예요. 소금, 간장, 기름 같은 기본 양념은 세지 않았어요.', keep: (d) => d.keyIngredientIds.length <= 3, sort: byFewest },
  { slug: '밥-요리', name: '밥 요리', lead: '덮밥, 볶음밥, 주먹밥처럼 밥이 들어가는 한 그릇 메뉴예요.', keep: (_d, has) => has(['밥']), sort: byName },
  { slug: '면-요리', name: '면 요리', lead: '파스타, 우동, 국수, 라면으로 만드는 메뉴예요.', keep: (_d, has) => has(NOODLES), sort: byName },
  { slug: '국-찌개', name: '국·찌개', lead: '국, 찌개, 탕, 수프처럼 떠먹는 메뉴예요.', keep: (d) => SOUP_NAME.test(d.name), sort: byKcal },
];

export const collectionPath = (slug: string) => `/list/${encodeURIComponent(slug)}`;

/** 메뉴가 하나라도 있는 모음 전부: 음식 구분별, 상황별, 조건별 순서 */
export function collections(c: Catalog): Collection[] {
  const active = c.dishes.filter((d) => d.isActive);
  const idOf = new Map(c.ingredients.map((i) => [i.name, i.id]));
  const out: Collection[] = [...c.categories].sort((a, b) => a.sort - b.sort).map((cat) => {
    const dishes = active.filter((d) => d.categoryId === cat.id).sort(byName);
    return { slug: cat.name, name: cat.name, title: `${cat.name} 메뉴 ${dishes.length}가지`, lead: `${cat.name} 메뉴를 재료, 1인분 칼로리와 함께 모았어요.`, dishes };
  });
  const dishByName = new Map(active.map((d) => [d.name, d]));
  for (const x of SITUATIONS) {
    const dishes = x.dishes.map((n) => dishByName.get(n)).filter((d): d is Dish => !!d);
    out.push({ slug: x.slug, name: x.name, title: `${x.name} 추천 ${dishes.length}가지`, lead: x.lead, dishes, situation: x.label, ...(x.season ? { season: x.season } : {}) });
  }
  for (const r of RULES) {
    const dishes = active.filter((d) => r.keep(d, (names) => names.some((n) => d.keyIngredientIds.includes(idOf.get(n) ?? '')))).sort(r.sort);
    out.push({ slug: r.slug, name: r.name, title: `${r.name} ${dishes.length}가지`, lead: r.lead, dishes });
  }
  return out.filter((x) => x.dishes.length > 0 && !/[\s/]/.test(x.slug));
}

/**
 * 첫 화면 버튼에 쓰는 상황별 모음(메뉴가 있는 것만). day(YYYY-MM-DD)를 주면 그 날 시즌인 모음을 맨 앞에 넣고,
 * 주지 않거나 시즌이 아니면 시즌 모음은 뺀다
 */
export function situationCollections(c: Catalog, day?: string): Collection[] {
  const all = collections(c).filter((x) => x.situation);
  const seasonal = day ? all.filter((x) => x.season && inSeason(day, x.season)) : [];
  return [...seasonal, ...all.filter((x) => !x.season)];
}

export function findCollection(c: Catalog, slug: string): Collection | null {
  return collections(c).find((x) => x.slug === slug) ?? null;
}

/** 음식 구분의 모음 페이지 주소(그 구분에 메뉴가 없으면 null) */
export function categoryCollection(c: Catalog, categoryId: CategoryId): Collection | null {
  const name = c.categories.find((x) => x.id === categoryId)?.name;
  return name ? findCollection(c, name) : null;
}

/**
 * "오늘 뭐 먹지": 고른 구분(비어 있으면 전체)의 메뉴 가운데 하나를 뽑는다.
 * exclude 는 다시 뽑을 때 지금 메뉴를 빼는 데 쓴다. 뽑을 메뉴가 그것뿐이면 그대로 돌려준다.
 */
export function pickDish(c: Catalog, categoryIds: CategoryId[], exclude?: string, rnd: () => number = Math.random): Dish | null {
  const base = c.dishes.filter((d) => d.isActive && (categoryIds.length === 0 || categoryIds.includes(d.categoryId)));
  if (base.length === 0) return null;
  const others = base.filter((d) => d.id !== exclude);
  const pool = others.length > 0 ? others : base;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
}
