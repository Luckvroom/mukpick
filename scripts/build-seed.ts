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
  '양배추 참치덮밥', '참치마요 오니기리', '연어 오니기리',
  '콩나물밥', '짜장밥', '달걀볶음밥', '새우볶음밥', '깻잎 참치 주먹밥', '오므라이스', '유부초밥', '가지 덮밥', '캘리포니아롤',
  '굴국밥', '닭죽', '버섯 굴소스덮밥']);
const NOT_SIDE_KOREAN = new Set(['김밥', '비빔밥', '김치볶음밥', '김치전', '애호박전',
  '바지락칼국수', '잔치국수', '비빔국수', '만둣국', '떡국', '부추전',
  '미나리전', '굴전', '비빔 막국수', '수제비']);
const EXTRA_SIDES = new Set(['미소시루', '니쿠자가']);

function kcalNote(name: string, cat: CategoryId): string | null {
  if (WITH_RICE.has(name)) return '밥 포함';
  if ((cat === 'korean' && !NOT_SIDE_KOREAN.has(name)) || EXTRA_SIDES.has(name)) return '밥 제외';
  return null;
}

/** 직접 쓴 조리 순서(음식 이름 → 순서). 목록에 없는 음식 이름이 있으면 오타로 보고 멈춘다 */
export function loadSteps(path: string, dishNames: string[]): Map<string, string[]> {
  const raw = JSON.parse(readFileSync(path, 'utf8')) as Record<string, string[]>;
  const known = new Set(dishNames);
  for (const [name, steps] of Object.entries(raw)) {
    if (!known.has(name)) throw new Error(`steps for unknown dish: ${name}`);
    if (!Array.isArray(steps) || steps.length === 0 || steps.some((t) => typeof t !== 'string' || !t.trim()))
      throw new Error(`bad steps for dish: ${name}`);
  }
  return new Map(Object.entries(raw));
}

/** 직접 쓴 2인분 재료 분량(음식 이름 → "돼지고기 200g" 같은 줄). 검사는 조리 순서와 같다 */
export const loadAmounts = loadSteps;

export function buildCatalog(p: PrototypeData, aliasPath = 'scripts/aliases.json', stepsPath = 'scripts/dish-steps.json',
  amountsPath = 'scripts/dish-amounts.json'): Catalog {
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

  const steps = loadSteps(stepsPath, p.DISHES.map((d) => d.name));
  const amounts = loadAmounts(amountsPath, p.DISHES.map((d) => d.name));
  const dishes: Dish[] = p.DISHES.map((d) => ({
    id: dishId(d.name), slug: d.name.replace(/\s+/g, '-'), name: d.name, categoryId: d.cat,
    kcalPerServing: d.kcal, kcalNote: kcalNote(d.name, d.cat),
    keyIngredientIds: d.main.map(need), optionalIngredientIds: [], steps: steps.get(d.name) ?? null, isActive: true,
    // 분량이 있는 음식만 키를 둔다(서버 get_catalog 도 같다)
    ...(amounts.has(d.name) ? { amounts: amounts.get(d.name) } : {}),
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

const ingredientsSql = (xs: Ingredient[]) => upsert('ingredients',
  ['id', 'name', 'group_id', 'shape', 'color', 'kcal_per_100g', 'nutrition_source', 'is_staple', 'is_active', 'sort'],
  xs.map((i) => [q(i.id), q(i.name), q(i.groupId), q(i.shape), q(i.color), q(i.kcalPer100g),
    q(i.nutritionSource), q(i.isStaple), q(i.isActive), i.sort]), ['id']);
const aliasesSql = (xs: [string, string][]) => upsert('ingredient_aliases', ['alias', 'ingredient_id'],
  xs.map(([a, id]) => [q(a), q(id)]), ['alias']);
const jsonb = (v: string[] | null | undefined) => (v ? `${q(JSON.stringify(v))}::jsonb` : 'null');
const dishesSql = (xs: Dish[]) => upsert('dishes',
  ['id', 'slug', 'name', 'category_id', 'kcal_per_serving', 'kcal_note', 'steps', 'amounts', 'is_active'],
  xs.map((d) => [q(d.id), q(d.slug), q(d.name), q(d.categoryId), d.kcalPerServing, q(d.kcalNote),
    jsonb(d.steps), jsonb(d.amounts), q(d.isActive)]), ['id']);
const dishIngredientsSql = (xs: Dish[]) => upsert('dish_ingredients', ['dish_id', 'ingredient_id', 'is_key', 'sort'],
  xs.flatMap((d) => [
    ...d.keyIngredientIds.map((id, i) => [q(d.id), q(id), 'true', i]),
    ...d.optionalIngredientIds.map((id, i) => [q(d.id), q(id), 'false', d.keyIngredientIds.length + i]),
  ]), ['dish_id', 'ingredient_id']);

export function toSeedSql(c: Catalog): string {
  let sql = '-- 생성 파일: scripts/build-seed.ts (직접 고치지 마세요)\n\n';
  sql += upsert('ingredient_groups', ['id', 'name', 'sort'], c.groups.map((g) => [q(g.id), q(g.name), g.sort]), ['id']);
  sql += upsert('categories', ['id', 'name', 'sort'], c.categories.map((x) => [q(x.id), q(x.name), x.sort]), ['id']);
  sql += ingredientsSql(c.ingredients);
  sql += aliasesSql(Object.entries(c.aliases));
  sql += dishesSql(c.dishes);
  sql += dishIngredientsSql(c.dishes);
  sql += upsert('day_themes', ['weekday', 'name', 'theme', 'category_ids', 'max_kcal'],
    c.dayThemes.map((t) => [t.weekday, q(t.name), q(t.theme), arr(t.categoryIds), q(t.maxKcal)]), ['weekday']);
  return sql;
}

/**
 * 이미 음식이 들어 있는 DB(운영)에 조리 순서만 넣는 마이그레이션.
 * 빈 DB 에서는 고칠 행이 없어 아무 일도 하지 않고, 그 뒤 seed.sql 이 순서까지 넣는다.
 * 실행: tsx scripts/build-seed.ts --steps-migration supabase/migrations/<이름>.sql
 */
export function toStepsMigrationSql(c: Catalog): string {
  const rows = c.dishes.filter((d) => d.steps?.length)
    .map((d) => `  (${q(d.id)}::uuid, ${q(JSON.stringify(d.steps))}::jsonb)`);
  return [
    '-- 생성 파일: scripts/build-seed.ts --steps-migration (직접 고치지 마세요)',
    '-- 음식별 조리 순서. 관리자 화면에서 이미 순서를 적어 둔 음식은 건드리지 않는다.',
    'update public.dishes d set steps = v.steps',
    'from (values',
    rows.join(',\n'),
    ') as v(id, steps)',
    'where d.id = v.id and d.steps is null;',
    '',
  ].join('\n');
}

/**
 * 이미 운영 중인 DB 를, 이전 카탈로그(prev)에서 지금 카탈로그(next)로 옮기는 마이그레이션.
 * 새로 생기거나 내용이 바뀐 재료·별칭·음식만 넣고 고친다. 지우는 일은 하지 않는다(지워진 것이 있으면 멈춘다).
 * 빈 DB(로컬·CI)에서는 건너뛴다: 바뀐 행이 가리키는 재료 분류·음식 구분·기존 재료가 아직 없어 외래 키에 걸리고,
 * 어차피 그 뒤 seed.sql 이 카탈로그 전체를 넣는다.
 * 실행: tsx scripts/build-seed.ts --catalog-migration <이전 catalog.json> supabase/migrations/<이름>.sql
 */
const SKIP_TAG = '$catalog$';
export function toCatalogDiffSql(prev: Catalog, next: Catalog): string {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  for (const part of ['groups', 'categories', 'dayThemes'] as const)
    if (!same(prev[part], next[part])) throw new Error(`${part} 가 바뀌었습니다. 이 스크립트는 재료·별칭·음식만 옮깁니다`);
  const gone = [
    ...prev.ingredients.filter((i) => !next.ingredients.some((x) => x.id === i.id)).map((i) => i.name),
    ...prev.dishes.filter((d) => !next.dishes.some((x) => x.id === d.id)).map((d) => d.name),
    ...Object.keys(prev.aliases).filter((a) => !(a in next.aliases)),
  ];
  if (gone.length) throw new Error(`지워진 항목은 옮기지 못합니다: ${gone.join(', ')}`);

  const oldIng = new Map(prev.ingredients.map((i) => [i.id, i]));
  const oldDish = new Map(prev.dishes.map((d) => [d.id, d]));
  const ingredients = next.ingredients.filter((i) => !same(oldIng.get(i.id), i));
  const aliases = Object.entries(next.aliases).filter(([a, id]) => prev.aliases[a] !== id);
  const dishes = next.dishes.filter((d) => !same(oldDish.get(d.id), d));
  // 재료 구성이 바뀐 기존 음식은 연결을 지우고 다시 넣는다(빠진 재료가 남지 않게)
  const relinked = dishes.filter((d) => oldDish.has(d.id));

  let sql = '-- 생성 파일: scripts/build-seed.ts --catalog-migration (직접 고치지 마세요)\n';
  sql += `-- 재료 ${ingredients.length}개, 별칭 ${aliases.length}개, 음식 ${dishes.length}개(그중 고친 것 ${relinked.length}개)를 넣거나 고친다.\n\n`;
  let body = ingredientsSql(ingredients) + aliasesSql(aliases) + dishesSql(dishes);
  if (relinked.length) body += `delete from dish_ingredients where dish_id in (${relinked.map((d) => q(d.id)).join(', ')});\n\n`;
  body += dishIngredientsSql(dishes);
  if (!body) return sql;
  if (body.includes(SKIP_TAG)) throw new Error(`카탈로그에 ${SKIP_TAG} 가 들어 있어 마이그레이션으로 감쌀 수 없습니다`);
  sql += `do ${SKIP_TAG}\nbegin\n`;
  sql += '-- 카탈로그가 아직 없는 빈 DB 에서는 건너뛴다(마이그레이션 뒤에 seed.sql 이 전체를 넣는다)\n';
  sql += 'if not exists (select 1 from ingredient_groups) then return; end if;\n\n';
  sql += `${body}end\n${SKIP_TAG};\n`;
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
  const flag = process.argv.indexOf('--steps-migration');
  const diff = process.argv.indexOf('--catalog-migration');
  if (diff > -1) {
    const [prevPath, out] = process.argv.slice(diff + 1);
    if (!prevPath || !out) throw new Error('usage: --catalog-migration <prev catalog.json> <file>');
    writeFileSync(out, toCatalogDiffSql(JSON.parse(readFileSync(prevPath, 'utf8')) as Catalog, c));
    console.log(`catalog migration → ${out}`);
  } else if (flag > -1) {
    const out = process.argv[flag + 1];
    if (!out) throw new Error('usage: --steps-migration <file>');
    writeFileSync(out, toStepsMigrationSql(c));
    console.log(`steps migration: ${c.dishes.filter((d) => d.steps?.length).length} dishes → ${out}`);
  } else {
    writeOutputs(c);
    console.log(`catalog: ${c.ingredients.length} ingredients, ${c.dishes.length} dishes, ${Object.keys(c.aliases).length} aliases`);
  }
}
