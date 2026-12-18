import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { v5 as uuidv5 } from 'uuid';
import { buildCatalog, loadPrototype, loadSteps, MUKPICK_NS, toCatalogDiffSql, toSeedSql, toStepsMigrationSql } from './build-seed';

const cat = buildCatalog(loadPrototype('prototype/data.js'));
const byName = (n: string) => cat.ingredients.find((i) => i.name === n)!;

test('carries all prototype rows', () => {
  expect(cat.ingredients).toHaveLength(95);
  expect(cat.dishes).toHaveLength(162);
  expect(cat.dayThemes).toHaveLength(7);
  expect(cat.categories.map((c) => c.id)).toEqual(['western', 'japanese', 'korean', 'diet', 'snack']);
});

test('every dish ingredient exists', () => {
  const ids = new Set(cat.ingredients.map((i) => i.id));
  cat.dishes.forEach((d) => d.keyIngredientIds.forEach((id) => expect(ids.has(id)).toBe(true)));
});

test('ids are stable', () => {
  expect(byName('달걀').id).toBe(uuidv5('ingredient:달걀', MUKPICK_NS));
  expect(cat.dishes.find((d) => d.name === '김치찌개')!.id).toBe(uuidv5('dish:김치찌개', MUKPICK_NS));
});

test('prototype calories carried with source flag', () => {
  expect(byName('양파').kcalPer100g).toBe(40);
  expect(byName('양파').nutritionSource).toBe('prototype-estimate');
  expect(cat.dishes.find((d) => d.name === '김치찌개')!.kcalPerServing).toBe(350);
});

test('kcal notes by dish type', () => {
  const note = (n: string) => cat.dishes.find((d) => d.name === n)!.kcalNote;
  expect(note('김치찌개')).toBe('밥 제외');
  expect(note('규동')).toBe('밥 포함');
  expect(note('감자튀김')).toBeNull();
});

test('slug keeps hangul and dashes spaces', () => {
  expect(cat.dishes.find((d) => d.name === '토마토 파스타')!.slug).toBe('토마토-파스타');
});

test('seed aliases', () => {
  expect(cat.aliases['계란']).toBe(byName('달걀').id);
  expect(cat.aliases['쪽파']).toBe(byName('대파').id);
});

test('sunday theme carries max kcal', () => {
  expect(cat.dayThemes.find((t) => t.weekday === 0)).toMatchObject({ maxKcal: 400, categoryIds: ['korean', 'diet'] });
});

test('seed sql upserts every table', () => {
  const sql = toSeedSql(cat);
  for (const t of ['ingredient_groups', 'ingredients', 'ingredient_aliases', 'categories', 'dishes', 'dish_ingredients', 'day_themes'])
    expect(sql).toContain(`insert into ${t}`);
  expect(sql).toContain("'김치찌개'");
  expect(sql).toContain('insert into dish_ingredients (dish_id, ingredient_id, is_key, sort)');
});

test('every dish has cooking steps written for it', () => {
  for (const d of cat.dishes) {
    expect(d.steps, d.name).not.toBeNull();
    expect(d.steps!.length, d.name).toBeGreaterThanOrEqual(2);
    d.steps!.forEach((s) => expect(s.trim().length, d.name).toBeGreaterThan(5));
  }
  expect(toSeedSql(cat)).toContain('::jsonb');
});

// 2인분 분량은 모든 메뉴에 있고, 순서에도 그램이나 숟가락 같은 양이 적혀 있다
test('every dish has 2-serving amounts and measured steps', () => {
  for (const d of cat.dishes) {
    expect(d.amounts?.length ?? 0, d.name).toBeGreaterThanOrEqual(1);
    expect(d.steps!.some((s) => /\d/.test(s)), d.name).toBe(true);
  }
  expect(cat.dishes.find((d) => d.name === '김치찌개')!.amounts).toContain('김치 300g (2컵)');
  expect(toSeedSql(cat)).toMatch(/'\["김치 300g \(2컵\)",[^']*'::jsonb/);
});

test('new ingredients come last so existing sort order does not move', () => {
  expect(cat.ingredients.slice(85).map((i) => i.name))
    .toEqual(['미나리', '연근', '우엉', '아스파라거스', '홍합', '굴', '주꾸미', '황태채', '메밀면', '굴소스']);
  expect(cat.aliases['북어']).toBe(byName('황태채').id);
  expect(cat.aliases['숙주']).toBe(byName('콩나물').id); // 숙주·소시지는 그대로 다른 이름
  expect(cat.dishes.find((d) => d.name === '굴국밥')!.kcalNote).toBe('밥 포함');
  expect(cat.dishes.find((d) => d.name === '수제비')!.kcalNote).toBeNull();
  expect(cat.dishes.find((d) => d.name === '연근조림')!.kcalNote).toBe('밥 제외');
});

test('steps for a dish that does not exist stop the build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mukpick-'));
  const path = join(dir, 'steps.json');
  writeFileSync(path, JSON.stringify({ 없는메뉴: ['볶아요'] }));
  expect(() => loadSteps(path, ['김치찌개'])).toThrow(/unknown dish/);
  writeFileSync(path, JSON.stringify({ 김치찌개: [] }));
  expect(() => loadSteps(path, ['김치찌개'])).toThrow(/bad steps/);
});

test('steps migration only fills dishes that have none yet', () => {
  const sql = toStepsMigrationSql(cat);
  expect(sql).toContain('update public.dishes d set steps = v.steps');
  expect(sql).toContain('where d.id = v.id and d.steps is null;');
  expect(sql.match(/::jsonb\)/g)).toHaveLength(cat.dishes.length);
  expect(sql).toContain(`'${cat.dishes.find((d) => d.name === '김치찌개')!.id}'::uuid`);
});

// 생성 파일은 스크립트 결과와 같아야 한다(조리 순서를 고치고 다시 만들지 않으면 여기서 걸린다)
test('generated files match the current catalog', () => {
  expect(JSON.parse(readFileSync('apps/web/src/catalog.bundled.json', 'utf8'))).toEqual(cat);
  expect(JSON.parse(readFileSync('shared/fixtures/catalog.json', 'utf8'))).toEqual(cat);
});

test('new kcal notes: rice bowls say rice included, noodle soups say nothing', () => {
  const note = (n: string) => cat.dishes.find((d) => d.name === n)!.kcalNote;
  expect(note('짜장밥')).toBe('밥 포함');
  expect(note('오므라이스')).toBe('밥 포함');
  expect(note('잔치국수')).toBeNull();
  expect(note('순두부찌개')).toBe('밥 제외');
});

test('catalog migration carries only what changed', () => {
  const prev = structuredClone(cat);
  const next = structuredClone(cat);
  expect(toCatalogDiffSql(prev, next)).not.toContain('insert into');
  expect(toCatalogDiffSql(prev, next)).not.toContain('do $catalog$');

  // 새 재료, 새 별칭, 새 음식, 재료가 바뀐 기존 음식
  const fresh = { ...next.ingredients[0], id: '00000000-0000-5000-8000-000000000001', name: '새재료', sort: 999 };
  next.ingredients.push(fresh);
  next.aliases['새별칭'] = fresh.id;
  next.dishes.push({ ...next.dishes[0], id: '00000000-0000-5000-8000-000000000002', slug: '새메뉴', name: '새메뉴', keyIngredientIds: [fresh.id] });
  const changed = next.dishes.find((d) => d.name === '김치찌개')!;
  changed.keyIngredientIds = changed.keyIngredientIds.slice(1);

  const sql = toCatalogDiffSql(prev, next);
  expect(sql).toContain('재료 1개, 별칭 1개, 음식 2개(그중 고친 것 1개)');
  expect(sql).toContain("'새재료'");
  expect(sql).toContain("('새별칭', '00000000-0000-5000-8000-000000000001')");
  expect(sql).toContain(`delete from dish_ingredients where dish_id in ('${changed.id}');`);
  expect(sql).not.toContain("'된장찌개'");
  // 다시 넣는 연결은 바뀐 두 음식 것뿐이다
  const links = sql.slice(sql.indexOf('insert into dish_ingredients'));
  expect(links.match(/^  \(/gm)).toHaveLength(changed.keyIngredientIds.length + 1);
});

test('catalog migration skips a database that has no catalog yet', () => {
  const next = structuredClone(cat);
  next.ingredients.push({ ...next.ingredients[0], id: '00000000-0000-5000-8000-000000000001', name: '새재료', sort: 999 });
  const sql = toCatalogDiffSql(cat, next);
  // 빈 DB 에서는 재료 분류가 없어 외래 키에 걸린다. 넣기 전에 확인하고 빠져나온다
  const guard = sql.indexOf('if not exists (select 1 from ingredient_groups) then return; end if;');
  expect(guard).toBeGreaterThan(sql.indexOf('do $catalog$\nbegin'));
  expect(sql.indexOf('insert into ingredients')).toBeGreaterThan(guard);
  expect(sql.trimEnd().endsWith('end\n$catalog$;')).toBe(true);
});

test('catalog migration refuses to drop rows', () => {
  const next = structuredClone(cat);
  next.dishes = next.dishes.filter((d) => d.name !== '김치찌개');
  expect(() => toCatalogDiffSql(cat, next)).toThrow(/김치찌개/);
});
