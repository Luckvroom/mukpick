// 시제품 prototype/data.js → shared/fixtures/catalog.json + supabase/seed.sql
// 실행: npm run seed:build
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { v5 as uuidv5 } from 'uuid';
import type { Catalog, CategoryId, DayTheme, Dish, Ingredient, ShapeKind, Weekday } from '../apps/web/src/domain/types';

export const MUKPICK_NS = '6f1c2b0e-3d4a-5b6c-8d7e-9f0a1b2c3d4e';

interface PrototypeData {
  GROUPS: { id: string; name: string }[];
  INGREDIENTS: { name: string; group: string; shape: string; color: string; kcal: number }[];
  CATEGORIES: { id: CategoryId; name: string }[];
  DISHES: { name: string; cat: CategoryId; main: string[]; kcal: number }[];
  DAY_PLAN: { day: number; name: string; theme: string; cats: CategoryId[]; maxKcal?: number }[];
}

export function loadPrototype(path: string): PrototypeData {
  const src = readFileSync(path, 'utf8').replace(/^const /gm, 'var ');
  const ctx: Record<string, unknown> = {};
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx as unknown as PrototypeData;
}

export const ingredientId = (name: string) => uuidv5(`ingredient:${name}`, MUKPICK_NS);
export const dishId = (name: string) => uuidv5(`dish:${name}`, MUKPICK_NS);

// 밥을 함께 먹는 국·찌개·반찬은 '밥 제외', 밥이 들어간 한 그릇 음식은 '밥 포함'
const WITH_RICE = new Set(['오야코동', '규동', '가츠동', '사케동', '에비동', '김치볶음밥', '일본식 카레',
  '양배추 참치덮밥', '참치마요 오니기리', '연어 오니기리']);
const NOT_SIDE_KOREAN = new Set(['김밥', '비빔밥', '김치볶음밥', '김치전', '애호박전']);
const EXTRA_SIDES = new Set(['미소시루', '니쿠자가']);

function kcalNote(name: string, cat: CategoryId): string | null {
  if (WITH_RICE.has(name)) return '밥 포함';
  if ((cat === 'korean' && !NOT_SIDE_KOREAN.has(name)) || EXTRA_SIDES.has(name)) return '밥 제외';
  return null;
}

export function buildCatalog(p: PrototypeData, aliasPath = 'scripts/aliases.json'): Catalog {
  const ingredients: Ingredient[] = p.INGREDIENTS.map((i, idx) => ({
    id: ingredientId(i.name), name: i.name, groupId: i.group, shape: i.shape as ShapeKind, color: i.color,
    kcalPer100g: i.kcal ?? null, nutritionSource: 'prototype-estimate', isStaple: false, isActive: true, sort: idx,
  }));
  const ids = new Map(ingredients.map((i) => [i.name, i.id]));
  const need = (name: string) => {
    const id = ids.get(name);
    if (!id) throw new Error(`unknown ingredient: ${name}`);
    return id;
  };

  const aliasMap = JSON.parse(readFileSync(aliasPath, 'utf8')) as Record<string, string>;
  const aliases = Object.fromEntries(Object.entries(aliasMap).map(([a, n]) => [a, need(n)]));

  const dishes: Dish[] = p.DISHES.map((d) => ({
    id: dishId(d.name), slug: d.name.replace(/\s+/g, '-'), name: d.name, categoryId: d.cat,
    kcalPerServing: d.kcal, kcalNote: kcalNote(d.name, d.cat),
    keyIngredientIds: d.main.map(need), optionalIngredientIds: [], steps: null, isActive: true,
  }));

  const dayThemes: DayTheme[] = p.DAY_PLAN.map((t) => ({
    weekday: t.day as Weekday, name: t.name, theme: t.theme, categoryIds: [...t.cats], maxKcal: t.maxKcal ?? null,
  }));

  return {
    version: 1,
    groups: p.GROUPS.map((g, idx) => ({ id: g.id, name: g.name, sort: idx })),
    ingredients, aliases,
    categories: p.CATEGORIES.map((c, idx) => ({ id: c.id, name: c.name, sort: idx })),
    dishes, dayThemes,
  };
}

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return `'${String(v).replace(/'/g, "''")}'`;
};
const arr = (xs: string[]) => `array[${xs.map(q).join(',')}]::text[]`;

function upsert(table: string, cols: string[], rows: unknown[][], key: string[]): string {
  if (!rows.length) return '';
  const updates = cols.filter((c) => !key.includes(c)).map((c) => `${c} = excluded.${c}`);
  return `insert into ${table} (${cols.join(', ')}) values\n${rows.map((r) => `  (${r.join(', ')})`).join(',\n')}\n`
    + `on conflict (${key.join(', ')}) do ${updates.length ? `update set ${updates.join(', ')}` : 'nothing'};\n\n`;
}

export function toSeedSql(c: Catalog): string {
  let sql = '-- 생성 파일: scripts/build-seed.ts (직접 고치지 마세요)\n\n';
  sql += upsert('ingredient_groups', ['id', 'name', 'sort'], c.groups.map((g) => [q(g.id), q(g.name), g.sort]), ['id']);
  sql += upsert('categories', ['id', 'name', 'sort'], c.categories.map((x) => [q(x.id), q(x.name), x.sort]), ['id']);
  sql += upsert('ingredients',
    ['id', 'name', 'group_id', 'shape', 'color', 'kcal_per_100g', 'nutrition_source', 'is_staple', 'is_active', 'sort'],
    c.ingredients.map((i) => [q(i.id), q(i.name), q(i.groupId), q(i.shape), q(i.color), q(i.kcalPer100g),
      q(i.nutritionSource), q(i.isStaple), q(i.isActive), i.sort]), ['id']);
  sql += upsert('ingredient_aliases', ['alias', 'ingredient_id'],
    Object.entries(c.aliases).map(([a, id]) => [q(a), q(id)]), ['alias']);
  sql += upsert('dishes', ['id', 'slug', 'name', 'category_id', 'kcal_per_serving', 'kcal_note', 'steps', 'is_active'],
    c.dishes.map((d) => [q(d.id), q(d.slug), q(d.name), q(d.categoryId), d.kcalPerServing, q(d.kcalNote),
      d.steps ? `${q(JSON.stringify(d.steps))}::jsonb` : 'null', q(d.isActive)]), ['id']);
  sql += upsert('dish_ingredients', ['dish_id', 'ingredient_id', 'is_key', 'sort'],
    c.dishes.flatMap((d) => [
      ...d.keyIngredientIds.map((id, i) => [q(d.id), q(id), 'true', i]),
      ...d.optionalIngredientIds.map((id, i) => [q(d.id), q(id), 'false', d.keyIngredientIds.length + i]),
    ]), ['dish_id', 'ingredient_id']);
  sql += upsert('day_themes', ['weekday', 'name', 'theme', 'category_ids', 'max_kcal'],
    c.dayThemes.map((t) => [t.weekday, q(t.name), q(t.theme), arr(t.categoryIds), q(t.maxKcal)]), ['weekday']);
  return sql;
}

export function writeOutputs(c: Catalog) {
  const json = JSON.stringify(c, null, 2) + '\n';
  writeFileSync('shared/fixtures/catalog.json', json);
  writeFileSync('apps/web/src/catalog.bundled.json', json); // 오프라인 첫 실행용
  writeFileSync('supabase/seed.sql', toSeedSql(c));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const c = buildCatalog(loadPrototype('prototype/data.js'));
  writeOutputs(c);
  console.log(`catalog: ${c.ingredients.length} ingredients, ${c.dishes.length} dishes, ${Object.keys(c.aliases).length} aliases`);
}
