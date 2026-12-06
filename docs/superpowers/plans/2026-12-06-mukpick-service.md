# 먹픽(MukPick) 출시 서비스 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 브라우저 시제품(`index.html`, `data.js`, `shapes.js`, `app.js`)을 회원 계정, 서버 저장, 관리자 화면을 갖춘 웹 + PWA 서비스로 다시 만들어 무료 인프라에 출시한다.

**Architecture:** React + TypeScript(Vite) 단일 페이지 앱이 Supabase(PostgreSQL, Auth, Edge Function)를 직접 호출한다. 재료 맞춤 검색과 요일별 추천은 SQL 함수가 기준이고, 오프라인용으로 같은 규칙을 순수 TypeScript(`domain/`)에도 두어 두 구현의 결과를 테스트로 맞춘다. 웹은 Cloudflare Pages 무료 주소로 배포하고, 앱스토어 출시는 보류하되 웹/앱 차이를 `platform/`에 모아 나중에 Capacitor만 추가하면 되게 한다.

**Tech Stack:** Node 22, React 19, TypeScript(strict), Vite, React Router, TanStack Query, Zustand, idb-keyval, vite-plugin-pwa, Vitest, Testing Library, Playwright, Supabase CLI(로컬은 Docker), pgTAP, @sentry/react, GitHub Actions, Cloudflare Pages.

**Spec:** `docs/superpowers/specs/2026-12-06-mukpick-service-design.md` (0장 "무료 운영 조건"이 다른 장보다 우선)

## Global Constraints

- **무료만.** 유료 플랜, 등록비, 도메인 구매, 종량 과금, 자동 충전을 켜는 설정이나 코드를 넣지 않는다. Supabase 무료(DB 500MB, 월 활성 사용자 5만), Cloudflare Pages 무료(`mukpick.pages.dev`), Sentry 무료, GitHub Actions 무료 구간만 쓴다.
- 앱스토어·플레이스토어 출시와 Capacitor 추가는 이 계획에 넣지 않는다. 웹/앱 차이는 `apps/web/src/platform/`에서만 다룬다.
- 로그인 수단은 **카카오, 구글** 두 가지뿐이다(Apple, 이메일 링크 없음).
- 레시피 본문·사진을 외부에서 가져오지 않는다. 링크는 정확히 이 세 형식만 쓴다:
  - `https://www.10000recipe.com/recipe/list.html?q={encodeURIComponent(음식명)}`
  - `https://www.youtube.com/results?search_query={encodeURIComponent(음식명 + " 레시피")}`
  - `https://search.naver.com/search.naver?query={encodeURIComponent(음식명 + " 레시피")}`
- 글꼴은 Pretendard, Black Han Sans(둘 다 OFL)를 npm 패키지(`pretendard`, `@fontsource/black-han-sans`)로 받아 직접 호스팅한다. 외부 글꼴 CDN을 부르지 않는다.
- 재료 그림은 시제품 `shapes.js`의 SVG 도형만 쓴다. 이모지를 아이콘으로 쓰지 않는다.
- 소금, 간장, 식용유 같은 기본 양념(`is_staple=true`)은 맞춤 계산에서 뺀다.
- 주의 시작과 "오늘"은 **한국 시간(Asia/Seoul) 월요일 0시** 기준이다(기기 시간대와 무관).
- 직접 입력 재료 이름은 공백 정리 후 1~12자.
- 칼로리는 화면에서 항상 "약 N kcal"로 쓰고, 영양 정보 출처 페이지(`/sources`)를 둔다.
- 화면 문구는 시제품의 말투(존댓말 "~요", 문장형, 영어 대문자 라벨 없음)를 따른다.
- 접근성: 키보드로 모든 조작 가능, 색 대비 4.5:1 이상, `prefers-reduced-motion` 존중, 도형에는 재료 이름을 접근 가능한 이름으로 준다.
- 성능 목표: 검색 응답 0.5초 이내(음식 수천 개 기준), 4G 휴대폰 첫 화면 2초 이내.
- 개인정보: 수집은 닉네임, 소셜 로그인 식별자뿐. Sentry는 `sendDefaultPii: false`. 광고 추적 도구 금지.

## Review Focus

1. **두 기기에서 같은 재료를 동시에 넣기** → 오류 없이 냉장고에 하나만 남아야 한다. (Task 9 테스트 `remote add is idempotent`)
2. **첫 방문인데 오프라인**(카탈로그 캐시 없음) → 앱에 묶어 둔 카탈로그로 냉장고와 검색이 동작해야 한다. (Task 8 테스트 `falls back to bundled catalog`)
3. **냉장고에 있던 재료가 카탈로그에서 비활성/삭제됨** → 화면이 깨지지 않고 그 재료는 "직접 넣은 재료" 칸에 이름으로 남으며 검색에서는 빠져야 한다. (Task 3 테스트 `orphaned ids become custom`)
4. **기기 시간대가 한국이 아님**(예: 미국 일요일 밤 = 한국 월요일) → 주간표의 주와 "오늘"이 한국 기준이어야 한다. (Task 5 테스트 `uses KST across device timezones`)
5. **로그인 직후 합치기 중 네트워크 실패** → 기기에 있던 비회원 데이터가 지워지지 않고 다음 실행 때 다시 합쳐져야 한다. (Task 14 테스트 `keeps guest data when merge fails`)

---

## 파일 구조

```
MukPick/
├─ prototype/                      # 기존 index.html, data.js, shapes.js, app.js, styles.css 등 (이동만, 참고용)
├─ package.json                    # npm workspaces: ["apps/web"], 루트 스크립트
├─ apps/web/
│  ├─ index.html, vite.config.ts, tsconfig.json, playwright.config.ts
│  ├─ public/  (_redirects, icons/, robots.txt)
│  ├─ src/
│  │  ├─ main.tsx
│  │  ├─ app/        AppShell.tsx, routes.tsx, BottomTabs.tsx, ErrorBoundary.tsx
│  │  ├─ domain/     types.ts, match.ts, aliases.ts, fridge.ts, week.ts, weekly.ts, links.ts, hash.ts
│  │  ├─ data/       supabase.ts, database.types.ts(생성), catalog.ts, repos.ts,
│  │  │              localRepos.ts, remoteRepos.ts, merge.ts, search.ts, session.ts
│  │  ├─ features/   fridge/, search/, dish/, week/, favorites/, account/, admin/, legal/
│  │  ├─ shapes/     Shape.tsx, shapes.ts
│  │  ├─ ui/         Button.tsx, Chip.tsx, Toast.tsx
│  │  ├─ platform/   index.ts (share, storage 선택, 앱 여부)
│  │  ├─ styles/     tokens.css, global.css, fonts.css
│  │  └─ catalog.bundled.json      # 빌드 시 생성(오프라인 첫 실행용)
│  └─ tests/ (Playwright e2e)
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/                  # 0001_catalog.sql ... (순서대로)
│  ├─ seed.sql                     # scripts/build-seed.ts 가 생성
│  ├─ functions/delete-account/index.ts
│  └─ tests/                       # pgTAP *.test.sql
├─ shared/fixtures/
│  ├─ catalog.json                 # scripts/build-seed.ts 가 생성 (TS 테스트·번들 공용)
│  └─ parity-cases.json            # 검색·추천 일치 테스트 입력 20개
├─ scripts/  build-seed.ts, import-mfds.ts, mfds-map.json, prerender.ts
└─ .github/workflows/  ci.yml, deploy.yml, keepalive.yml
```

---

### Task 1: 저장소와 앱 뼈대

**Files:**
- Create: `.gitignore`, `package.json`, `apps/web/**`(Vite React TS 템플릿), `apps/web/src/styles/{tokens.css,global.css,fonts.css}`, `apps/web/src/app/AppShell.tsx`
- Move: 루트의 `index.html, data.js, shapes.js, app.js, styles.css, manifest.webmanifest, icon.svg` → `prototype/`
- Test: `apps/web/src/app/AppShell.test.tsx`

**Interfaces:**
- Produces: 루트 스크립트 `npm run dev | build | test | test:int | test:e2e | typecheck | lint | seed:build`. `test`는 `*.int.test.ts`를 제외한 Vitest, `test:int`는 로컬 Supabase가 필요한 `*.int.test.ts`만. `AppShell` 컴포넌트(헤더 "먹픽" + `<Outlet/>`).

- [ ] **Step 1:** `git init`, `.gitignore`(node_modules, dist, .env*, supabase/.temp, playwright-report), 시제품 파일을 `git mv` 없이 `prototype/`으로 이동, `npm create vite@latest apps/web -- --template react-ts`, 루트 `package.json`에 `"workspaces": ["apps/web"]`.
- [ ] **Step 2:** 의존성 설치: `react-router-dom @tanstack/react-query zustand idb-keyval @supabase/supabase-js pretendard @fontsource/black-han-sans`, `uuid`, 개발용 `vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom @playwright/test supabase vite-plugin-pwa eslint tsx`. `tsconfig` `strict: true`.
- [ ] **Step 3:** `tokens.css`에 시제품 `styles.css`의 `:root` 변수(`--frost #E6EFED, --ink #18223A, --glass #C3D9D4, --inside #F7FBFA, --yolk #FFC23C, --yolk-deep #E9A800, --tomato #D93A30, --herb #2F7D4A, --muted #56627A`)와 글꼴 변수를 옮긴다. `fonts.css`는 npm 패키지의 woff2를 `@font-face`로 연결.
- [ ] **Step 4: 실패하는 테스트**

```tsx
test('shell shows brand and tagline', () => {
  render(<MemoryRouter><AppShell /></MemoryRouter>);
  expect(screen.getByRole('link', { name: '먹픽' })).toBeInTheDocument();
  expect(screen.getByText('냉장고에 있는 걸로 뭐 해 먹지?')).toBeInTheDocument();
});
```

- [ ] **Step 5:** `npm test -- AppShell` → FAIL(컴포넌트 없음). `AppShell` 구현 → PASS.
- [ ] **Step 6:** `npm run typecheck && npm run build` 성공 확인.
- [ ] **Step 7:** 커밋 `chore: scaffold web app and move prototype`

---

### Task 2: 카탈로그 원본 데이터와 시드 생성

**Files:**
- Create: `scripts/build-seed.ts`, `shared/fixtures/catalog.json`(생성물), `supabase/seed.sql`(생성물), `apps/web/src/domain/types.ts`
- Test: `scripts/build-seed.test.ts`

**Interfaces:**
- Produces (`domain/types.ts`):

```ts
export type CategoryId = 'western' | 'japanese' | 'korean' | 'diet' | 'snack';
export type ShapeKind = 'circle'|'oval'|'ovalw'|'rect'|'square'|'roundsq'|'triangle'|'bar'|'leaf'|'drop'
  |'crescent'|'semicircle'|'mushroom'|'cloud'|'heart'|'chili'|'sprout'|'wave'|'can'|'carton'|'cup'|'jar'|'bread'|'box';
export interface IngredientGroup { id: string; name: string; sort: number }
export interface Ingredient { id: string; name: string; groupId: string; shape: ShapeKind; color: string;
  kcalPer100g: number | null; nutritionSource: string; isStaple: boolean; isActive: boolean; sort: number }
export interface Category { id: CategoryId; name: string; sort: number }
export interface Dish { id: string; slug: string; name: string; categoryId: CategoryId; kcalPerServing: number;
  kcalNote: string | null; keyIngredientIds: string[]; optionalIngredientIds: string[]; steps: string[] | null; isActive: boolean }
export interface DayTheme { weekday: 0|1|2|3|4|5|6; name: string; theme: string; categoryIds: CategoryId[]; maxKcal: number | null }
export interface Catalog { version: number; groups: IngredientGroup[]; ingredients: Ingredient[];
  aliases: Record<string, string /* ingredientId */>; categories: Category[]; dishes: Dish[]; dayThemes: DayTheme[] }
```

- Produces: `npm run seed:build` → `shared/fixtures/catalog.json`(Catalog 형식, version 1)과 `supabase/seed.sql`.
- id 규칙: `uuidv5('ingredient:' + 이름)`, `uuidv5('dish:' + 이름)`, 네임스페이스 상수 `MUKPICK_NS = '6f1c2b0e-3d4a-5b6c-8d7e-9f0a1b2c3d4e'`. slug는 음식 이름의 공백을 `-`로 바꾼 한글 그대로.

- [ ] **Step 1: 실패하는 테스트**

```ts
const cat = buildCatalog(loadPrototype('prototype/data.js'));
test('carries all prototype rows', () => {
  expect(cat.ingredients).toHaveLength(58);
  expect(cat.dishes).toHaveLength(71);
  expect(cat.dayThemes).toHaveLength(7);
});
test('every dish ingredient exists', () => {
  const ids = new Set(cat.ingredients.map(i => i.id));
  cat.dishes.forEach(d => d.keyIngredientIds.forEach(id => expect(ids.has(id)).toBe(true)));
});
test('ids are stable', () => {
  expect(cat.ingredients.find(i => i.name === '달걀')!.id).toBe(uuidv5('ingredient:달걀', MUKPICK_NS));
});
test('prototype calories carried with source flag', () => {
  const onion = cat.ingredients.find(i => i.name === '양파')!;
  expect(onion.kcalPer100g).toBe(40);
  expect(onion.nutritionSource).toBe('prototype-estimate');
  expect(cat.dishes.find(d => d.name === '김치찌개')!.kcalPerServing).toBe(350);
});
test('seed aliases', () => {
  expect(cat.aliases['계란']).toBe(cat.ingredients.find(i => i.name === '달걀')!.id);
});
```

- [ ] **Step 2:** `npx vitest run scripts/build-seed.test.ts` → FAIL.
- [ ] **Step 3:** `loadPrototype(path): PrototypeData`(시제품 파일을 `node:vm`에서 `const`→`var` 치환 후 실행해 `GROUPS, INGREDIENTS, CATEGORIES, DISHES, DAY_PLAN, KCAL_100G, DISH_KCAL`를 꺼냄), `buildCatalog(p): Catalog`, `toSeedSql(c: Catalog): string`(Task 6 표 이름과 열에 맞춘 `insert ... on conflict (id) do update`). 별칭 초기 목록은 `scripts/aliases.json`에 50개 안팎(계란→달걀, 쪽파→대파, 돼지 목살→돼지고기 등). 모든 음식의 재료는 `keyIngredientIds`, `optionalIngredientIds`는 빈 배열, `kcalNote`는 국·찌개·반찬이면 `'밥 제외'`, 덮밥·볶음밥·카레·오니기리면 `'밥 포함'`, 그 외 `null`.
- [ ] **Step 4:** 테스트 PASS, `npm run seed:build`로 두 생성물 만들고 커밋 `feat: build catalog and seed from prototype`.

---

### Task 3: 검색 규칙과 냉장고 표시 규칙 (domain)

**Files:**
- Create: `apps/web/src/domain/{match.ts,fridge.ts,links.ts}`
- Test: `apps/web/src/domain/{match,fridge,links}.test.ts`

**Interfaces:**
- Consumes: Task 2 `Catalog`, `Dish`, `CategoryId`.
- Produces:

```ts
export interface DishMatch { dish: Dish; hitIds: string[]; missIds: string[]; ratio: number }
export function matchDishes(c: Catalog, ingredientIds: string[], categoryIds: CategoryId[]): DishMatch[];
export function ratioOf(c: Catalog, dish: Dish, have: Set<string>): { hitIds: string[]; missIds: string[]; ratio: number };

// name: 넣을 때의 재료 이름(카탈로그에서 사라져도 표시할 수 있게)
export type FridgeItem = { kind: 'known'; ingredientId: string; name: string; addedAt: string } | { kind: 'custom'; name: string; addedAt: string };
export type DisplayItem = { key: string; name: string; groupId: string /* 'etc' for custom */; shape: ShapeKind; color: string; kcalPer100g: number | null };
export function toDisplayItems(c: Catalog, items: FridgeItem[]): DisplayItem[];
export function searchableIds(c: Catalog, items: FridgeItem[]): string[];

export function recipeLinks(dishName: string): { provider: '10000recipe'|'youtube'|'naver'; label: string; url: string }[];
```

규칙(설계 9장): 활성 음식 중 고른 구분만, 핵심 재료에서 `isStaple` 제외, 맞은 수 ≥ 1, 정렬은 비율 내림 → 없는 수 오름 → 맞은 수 내림 → 이름 `localeCompare(…, 'ko')` 오름.

- [ ] **Step 1: 실패하는 테스트** (`catalog.json` 사용)

```ts
const ids = (...names: string[]) => names.map(n => byName(n).id);
test('ready dishes first, more hits breaks ties', () => {
  const r = matchDishes(cat, ids('김치','돼지고기','두부','대파','양파','달걀','당근'), ['korean']);
  expect(r.slice(0, 2).map(m => m.dish.name)).toEqual(['김치찌개', '계란말이']); // 둘 다 비율 1, 맞은 수 5 > 3
  expect(r[2].ratio).toBeLessThan(1);
});
test('ratioOf ignores staples', () => { /* ratioOf(dish, have, staples) 직접 검사 */ });
```

```ts
test('only selected categories', () => {
  expect(matchDishes(cat, ids('달걀'), ['snack']).every(m => m.dish.categoryId === 'snack')).toBe(true);
});
test('zero hits excluded', () => {
  expect(matchDishes(cat, ids('초콜릿'), ['korean'])).toEqual([]);
});
test('staples ignored', () => { /* 테스트용 카탈로그 사본에서 양파를 isStaple=true로 바꾸면 감자조림 재료 수가 2가 된다 */ });
test('inactive dishes excluded', () => { /* 김치찌개 isActive=false → 결과에 없음 */ });
test('orphaned ids become custom', () => {
  const items: FridgeItem[] = [{ kind: 'known', ingredientId: 'gone-id', name: '당면', addedAt: '' }];
  expect(toDisplayItems(cat, items)[0]).toMatchObject({ name: '당면', groupId: 'etc', shape: 'box' });
  expect(searchableIds(cat, items)).toEqual([]);
});
test('links use exact formats', () => {
  expect(recipeLinks('김치찌개')[0].url).toBe('https://www.10000recipe.com/recipe/list.html?q=%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C');
  expect(recipeLinks('김치찌개')[1].url).toContain('search_query=%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C%20%EB%A0%88%EC%8B%9C%ED%94%BC');
});
```

표시 이름은 카탈로그 이름 우선, 카탈로그에 없거나 비활성이면 저장된 `name`.

- [ ] **Step 2:** FAIL 확인 → 구현 → PASS. 검색 1회가 음식 5,000개 합성 카탈로그에서 50ms 미만인지 `bench` 대신 단순 시간 측정 테스트로 확인(`expect(ms).toBeLessThan(50)`).
- [ ] **Step 3:** 커밋 `feat(domain): dish matching, fridge display, recipe links`

---

### Task 4: 재료 이름 정규화 (domain)

**Files:**
- Create: `apps/web/src/domain/aliases.ts`
- Test: `apps/web/src/domain/aliases.test.ts`

**Interfaces:**
- Produces:

```ts
export function normalizeName(raw: string): string; // trim, 연속 공백 1개로, NFC
export type Resolved = { kind: 'known'; ingredientId: string; name: string }
  | { kind: 'custom'; name: string } | { kind: 'invalid'; reason: 'empty' | 'too_long' };
export function resolveIngredient(c: Catalog, raw: string): Resolved;
```

- [ ] **Step 1: 실패하는 테스트**

```ts
expect(resolveIngredient(cat, '  계란 ')).toEqual({ kind: 'known', ingredientId: byName('달걀').id, name: '달걀' });
expect(resolveIngredient(cat, '두부')).toMatchObject({ kind: 'known', name: '두부' });
expect(resolveIngredient(cat, '당면')).toEqual({ kind: 'custom', name: '당면' });
expect(resolveIngredient(cat, '   ')).toEqual({ kind: 'invalid', reason: 'empty' });
expect(resolveIngredient(cat, '가'.repeat(13))).toEqual({ kind: 'invalid', reason: 'too_long' });
expect(resolveIngredient(cat, '가'.repeat(12)).kind).toBe('custom');
expect(normalizeName('대  파')).toBe('대 파');
```
비활성 재료 이름을 입력하면 `custom`으로 처리한다(테스트 1개 추가).

- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(domain): ingredient name resolution`

---

### Task 5: 한국 시간 주 계산과 요일별 추천 (domain)

**Files:**
- Create: `apps/web/src/domain/{week.ts,hash.ts,weekly.ts}`
- Test: `apps/web/src/domain/{week,hash,weekly}.test.ts`

**Interfaces:**
- Consumes: Task 3 `ratioOf`(비율과 맞은/없는 재료 계산을 검색과 공유). 후보 거르기(구분, 칼로리 상한, 중복 제외)와 정렬은 여기서 따로 한다.
- Produces:

```ts
export function kstWeekStart(now: Date): string;            // 'YYYY-MM-DD' (한국 월요일)
export function kstWeekday(now: Date): 0|1|2|3|4|5|6;       // 0=일
export function weekDays(weekStart: string): { weekday: 0|1|2|3|4|5|6; date: string }[]; // 월→일 7개
export function fnv1a32(s: string): number;                  // 코드 포인트 단위, 결과는 0..2^32-1
export interface DayPlan { weekday: 0|1|2|3|4|5|6; date: string; theme: DayTheme; dish: Dish | null;
  candidateIds: string[]; hitIds: string[]; missIds: string[] }
export function planWeek(c: Catalog, ingredientIds: string[], weekStart: string, seed: string,
  picks: Partial<Record<number, string /* dishId */>>): DayPlan[];
export function nextCandidate(plan: DayPlan): string | null; // 현재 dish 다음 후보(끝이면 처음으로)
```

정렬 키(설계 10장): 비율 내림 → `fnv1a32(seed + ':' + weekday + ':' + dish.id)` 오름. 앞 요일에서 고른 음식 제외. `picks[weekday]`가 후보에 있으면 그 음식, 없으면(삭제됨 등) 자동 선택. 후보가 0개면 `dish: null`.

`fnv1a32`는 SQL과 똑같이 계산돼야 한다: 초기값 2166136261, 각 코드 포인트마다 `h = ((h XOR cp) * 16777619) mod 2^32`.

- [ ] **Step 1: 실패하는 테스트**

```ts
test('week starts Monday KST', () => {
  expect(kstWeekStart(new Date('2026-12-06T14:59:59Z'))).toBe('2026-11-30'); // 한국 12/6(일) 23:59
  expect(kstWeekStart(new Date('2026-12-06T15:00:00Z'))).toBe('2026-12-07'); // 한국 12/7(월) 00:00
});
test('uses KST across device timezones', () => {
  process.env.TZ = 'America/Los_Angeles';
  expect(kstWeekday(new Date('2026-12-06T16:00:00Z'))).toBe(1); // LA는 일요일 08:00, 한국은 월요일
});
test('fnv1a32 known vectors', () => {
  expect(fnv1a32('')).toBe(2166136261);
  expect(fnv1a32('a')).toBe(0xe40c292c);
});
test('plan has 7 days Mon..Sun without duplicates', () => {
  const p = planWeek(cat, ids('양파','대파','당근','돼지고기','달걀','두부','김치'), '2026-11-30', 's', {});
  expect(p.map(d => d.weekday)).toEqual([1,2,3,4,5,6,0]);
  const names = p.map(d => d.dish!.name);
  expect(new Set(names).size).toBe(7);
});
test('sunday respects max kcal', () => {
  const sun = planWeek(cat, [], '2026-11-30', 's', {}).find(d => d.weekday === 0)!;
  expect(sun.dish!.kcalPerServing).toBeLessThanOrEqual(400);
});
test('same seed same plan, different seed may differ', () => { /* 같은 입력 2번 → toEqual */ });
test('saved pick wins', () => { /* picks[1] = 그릭요거트 볼 id → 월요일 dish 그 음식 */ });
test('nextCandidate cycles', () => { /* 마지막 후보 다음은 첫 후보 */ });
test('no candidates gives null dish', () => { /* 다이어트식 전부 isActive=false → 월요일 dish null */ });
```

- [ ] **Step 2:** FAIL → 구현(`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' })`로 한국 날짜 계산) → PASS.
- [ ] **Step 3:** 커밋 `feat(domain): KST week and weekly plan`

---

### Task 6: 데이터베이스 표와 권한

**Files:**
- Create: `supabase/config.toml`(`npx supabase init`), `supabase/migrations/0001_catalog.sql`, `0002_user_data.sql`, `0003_rls.sql`
- Test: `supabase/tests/rls.test.sql`, `supabase/tests/schema.test.sql`

**Interfaces:**
- Produces: 설계 8장의 표 그대로(이름·열). 추가 확정 사항:
  - `profiles`: `id uuid pk references auth.users on delete cascade, nickname text not null default '먹픽러', role text not null default 'user' check (role in ('user','admin')), age_confirmed_at timestamptz, created_at timestamptz default now()`
  - `auth.users` insert 트리거 `handle_new_user()`가 `profiles` 행을 만든다.
  - 사용자 표의 `user_id`는 모두 `references auth.users on delete cascade`.
  - `fridge_items`: `ingredient_id`와 `custom_name` 중 정확히 하나만 값(check), `name_snapshot text not null`(Task 3의 저장 이름), `expires_on date`, `quantity text`(v1 미사용).
  - 카탈로그 표 변경 시 `catalog_meta.version = version + 1` 하는 문장 단위 트리거.
  - `custom_ingredient_stats(name text pk check (char_length(name) between 1 and 12), count int not null default 0)`.
  - `dish_links` 표는 설계대로 만들되 v1 화면은 Global Constraints의 검색 링크 세 개만 쓴다(직접 넣는 링크는 v1.1). **[계획 작성자 판단]**
  - `is_admin()` SQL 함수: `select coalesce((select role = 'admin' from profiles where id = auth.uid()), false)`, `security definer`, `stable`.

- [ ] **Step 1:** Docker Desktop 실행 확인 후 `npx supabase start`.
- [ ] **Step 2: 실패하는 pgTAP 테스트** (핵심만)

```sql
-- rls.test.sql
select plan(7);
-- 사용자 A, B 생성 후 A로 로그인한 상태에서
select is((select count(*) from fridge_items where user_id = :b)::int, 0, 'A cannot read B fridge');
select throws_ok($$insert into fridge_items(user_id, ...) values (:b, ...)$$, '42501', null, 'A cannot write B fridge');
select throws_ok($$update profiles set role = 'admin' where id = auth.uid()$$, null, null, 'user cannot self-promote');
select is((select count(*) from dishes)::int, 71, 'anyone reads catalog');
select throws_ok($$insert into dishes(...) values (...)$$, '42501', null, 'non-admin cannot write catalog');
-- admin으로 전환
select lives_ok($$update dishes set kcal_per_serving = 351 where name = '김치찌개'$$, 'admin writes catalog');
select ok((select version from catalog_meta) > 1, 'catalog version bumps');
```

- [ ] **Step 3:** `npx supabase test db` → FAIL → 마이그레이션 작성 → `npx supabase db reset`(seed.sql 적용) → PASS.
- [ ] **Step 4:** `npx supabase gen types typescript --local > apps/web/src/data/database.types.ts`
- [ ] **Step 5:** 커밋 `feat(db): schema, triggers and row level security`

---

### Task 7: 검색·추천 SQL 함수와 결과 일치 테스트

**Files:**
- Create: `supabase/migrations/0004_functions.sql`, `shared/fixtures/parity-cases.json`, `apps/web/src/data/parity.int.test.ts`
- Test: `supabase/tests/functions.test.sql`, 위 parity 테스트

**Interfaces:**
- Produces (모두 `stable`, anon·authenticated 실행 허용):

```sql
match_dishes(ingredient_ids uuid[], category_ids text[], lim int default 50, off int default 0)
  returns table(dish_id uuid, hit_ids uuid[], miss_ids uuid[], ratio numeric, total bigint)
weekly_plan(ingredient_ids uuid[], week_start date, seed text, picks jsonb default '{}')
  returns table(weekday smallint, dish_id uuid, candidate_ids uuid[], hit_ids uuid[], miss_ids uuid[])
fnv1a32(s text) returns bigint
get_catalog() returns jsonb   -- Task 2 Catalog 형식과 같은 키 이름(camelCase)
```
`total`은 페이지와 상관없는 전체 결과 수. 정렬의 이름 비교는 `collate "ko-KR-x-icu"`.

- [ ] **Step 1:** `parity-cases.json`: 20개 `{ ingredients: string[] (이름), categories: CategoryId[], seed: string }`. 빈 냉장고 1개, 재료 1개 3개, 10개 이상 3개, 구분 1개/전체 섞기, 별칭 아닌 정식 이름만.
- [ ] **Step 2: 실패하는 테스트**

```ts
// parity.int.test.ts (로컬 Supabase 필요, `npm run test:int`)
for (const tc of cases) test(`match parity ${tc.ingredients.join(',')}`, async () => {
  const sql = await supabase.rpc('match_dishes', { ingredient_ids: ids(tc), category_ids: tc.categories, lim: 1000 });
  const ts = matchDishes(cat, ids(tc), tc.categories);
  expect(sql.data!.map(r => r.dish_id)).toEqual(ts.map(m => m.dish.id));
});
// weekly_plan도 같은 방식으로 weekday, dish_id 비교
test('get_catalog equals fixture', async () => { expect(normalize(await rpc('get_catalog'))).toEqual(normalize(cat)); });
```
`functions.test.sql`: `fnv1a32('a') = 3826002220`, 정렬 동점 처리, `lim/off` 페이지.

- [ ] **Step 3:** FAIL → 함수 작성 → PASS. `explain analyze`로 음식 5,000개 합성 데이터(테스트 안에서 생성 후 롤백)에서 `match_dishes` 100ms 미만 확인, 필요하면 `dish_ingredients(ingredient_id)` 인덱스 추가.
- [ ] **Step 4:** 커밋 `feat(db): match and weekly plan functions with parity tests`

---

### Task 8: Supabase 연결과 카탈로그 캐시

**Files:**
- Create: `apps/web/src/data/{supabase.ts,catalog.ts}`, `apps/web/.env.example`(`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SENTRY_DSN`), 빌드 단계 `scripts/build-seed.ts`가 `apps/web/src/catalog.bundled.json`도 쓰게 수정
- Test: `apps/web/src/data/catalog.test.ts`

**Interfaces:**
- Produces:

```ts
export const supabase: SupabaseClient<Database>;
export async function loadCatalog(deps?: { fetchVersion: () => Promise<number>; fetchCatalog: () => Promise<Catalog>;
  cache: { get(): Promise<Catalog | undefined>; set(c: Catalog): Promise<void> } }): Promise<Catalog>;
export function useCatalog(): { catalog: Catalog; isRefreshing: boolean }; // Suspense 사용, 처음엔 캐시나 번들
```
순서: 캐시 있으면 즉시 사용 → 버전 확인 → 다르면 받아서 캐시. 캐시 없음 + 네트워크 실패 → 번들. 캐시는 idb-keyval 키 `catalog.v1`.

- [ ] **Step 1: 실패하는 테스트**

```ts
test('uses cache when version unchanged', ...);         // fetchCatalog 호출 0회
test('refreshes when version changed', ...);            // cache.set 호출, 새 version 반환
test('falls back to bundled catalog', async () => {     // cache 비어 있음, fetch 둘 다 reject
  expect((await loadCatalog(offlineDeps)).dishes).toHaveLength(71);
});
test('keeps cache when refresh fails', ...);
```
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(data): supabase client and catalog cache`

---

### Task 9: 저장소 계층 (비회원/회원 공통 인터페이스)

**Files:**
- Create: `apps/web/src/data/{repos.ts,localRepos.ts,remoteRepos.ts,session.ts}`
- Test: `apps/web/src/data/localRepos.test.ts`, `apps/web/src/data/remoteRepos.int.test.ts`

**Interfaces:**
- Consumes: Task 3 `FridgeItem`.
- Produces:

```ts
export interface FridgeRepo { list(): Promise<FridgeItem[]>; add(item: FridgeItem): Promise<void>;
  remove(key: { ingredientId: string } | { customName: string }): Promise<void>; clear(): Promise<void> }
export interface FavoritesRepo { list(): Promise<string[]>; add(dishId: string): Promise<void>; remove(dishId: string): Promise<void> }
export interface WeeklyPicksRepo { get(weekStart: string): Promise<Partial<Record<number, string>>>;
  set(weekStart: string, weekday: number, dishId: string): Promise<void> }
export interface Repos { fridge: FridgeRepo; favorites: FavoritesRepo; weeklyPicks: WeeklyPicksRepo }
export function localRepos(): Repos;                  // idb-keyval 키 'guest.fridge', 'guest.favorites', 'guest.weekly'
export function remoteRepos(userId: string): Repos;   // Supabase 표, add는 upsert ignoreDuplicates
export function useSession(): { session: Session | null; profile: Profile | null; loading: boolean };
export function useRepos(): Repos;                    // 세션에 따라 local/remote
export function guestDeviceId(): Promise<string>;    // idb 키 'guest.deviceId', 없으면 crypto.randomUUID()
```

- [ ] **Step 1: 실패하는 테스트**

```ts
test('local add then list keeps order', ...);
test('local add duplicate keeps one', ...);
test('remote add is idempotent', async () => {   // 로컬 Supabase, 테스트 사용자
  await Promise.all([repo.fridge.add(egg), repo.fridge.add(egg)]);
  expect(await repo.fridge.list()).toHaveLength(1);
});
test('remote picks overwrite same day', ...);
```
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(data): guest and account repositories`

---

### Task 10: 냉장고 화면

**Files:**
- Create: `apps/web/src/shapes/{shapes.ts,Shape.tsx}`, `apps/web/src/features/fridge/{FridgePage.tsx,Fridge.tsx,Pantry.tsx,AddIngredientForm.tsx,useFridge.ts,fridge.module.css}`, `apps/web/src/app/{routes.tsx,BottomTabs.tsx}`
- Test: `features/fridge/FridgePage.test.tsx`, `shapes/Shape.test.tsx`

**Interfaces:**
- Consumes: `useCatalog`, `useRepos`, `toDisplayItems`, `resolveIngredient`.
- Produces: `<Shape kind color size label? />`(label 있으면 `role="img" aria-label`), `useFridge(): { items: FridgeItem[]; display: DisplayItem[]; toggle(id: string, name: string): void; addByName(raw: string): Resolved; clear(): void }`(TanStack Query 낙관적 업데이트). 라우트 `/` = FridgePage. 하단 탭(휴대폰 920px 이하): 냉장고 `/`, 이번 주 `/week`, 즐겨찾기 `/favorites`, 내 정보 `/me`.

시제품 동작과 문구를 그대로 옮긴다: 칸 6개 + "직접 넣은 재료", "비어 있음", "N가지", "비우기", 타일의 100g당 kcal, 넣을 때 떨어지는 애니메이션, 안내 문구 "{이름}을(를) 넣었어요. 100g당 약 {kcal}kcal예요." / 직접 입력 문구 / "재료 이름은 12자까지 쓸 수 있어요." / "{이름}은(는) 이미 냉장고에 있어요."

- [ ] **Step 1: 실패하는 테스트**

```tsx
test('tile adds to fridge shelf', async () => {
  await user.click(screen.getByRole('button', { name: /양파, 100g당 40kcal/ }));
  expect(within(shelf('채소')).getByRole('button', { name: '양파 빼기' })).toBeInTheDocument();
});
test('alias input adds canonical', ...);   // '계란' → 달걀 칸
test('custom input shows box on etc shelf', ...);
test('too long input shows message', ...);
test('shape has accessible name', ...);    // <Shape label="양파"> → getByRole('img', { name: '양파' })
```
- [ ] **Step 2:** FAIL → 구현 → PASS.
- [ ] **Step 3:** `npm run dev`로 PC(1280px)와 휴대폰(390px) 화면을 Playwright 스크린샷으로 시제품과 비교해 칸·도형·문구가 같은지 확인.
- [ ] **Step 4:** 커밋 `feat(fridge): fridge and pantry screens`

---

### Task 11: 검색과 결과

**Files:**
- Create: `apps/web/src/data/search.ts`, `apps/web/src/features/search/{CategoryPicker.tsx,ResultsPage.tsx,DishRow.tsx,useSearch.ts,search.module.css}`
- Test: `data/search.test.ts`, `features/search/ResultsPage.test.tsx`

**Interfaces:**
- Produces: `searchDishes(c: Catalog, ingredientIds: string[], cats: CategoryId[], page: number): Promise<{ items: DishMatch[]; total: number; source: 'server' | 'device' }>` — 서버 RPC(페이지 크기 8) 우선, 네트워크 오류면 `matchDishes`로 대체. 라우트 `/results?cats=korean,diet`. 선택한 구분은 Zustand + localStorage 키 `ui.cats`(기본 전체).

문구: 버튼 "메뉴 찾기", 오류 "냉장고에 재료를 하나 이상 넣어 주세요." / "음식 구분을 하나 이상 골라 주세요.", 결과 머리말 "{구분들}에서 {n}개, 지금 바로 만들 수 있는 메뉴 {k}개", 행에 "약 {kcal}kcal", "{구분}, 1인분 기준", "지금 있는 재료로 만들 수 있어요" / "{n}가지만 더 있으면 돼요", 없는 재료 칩 "{이름} 없음", "재료 {hit}/{total} 준비", 링크 세 개(Global Constraints), "메뉴 {m}개 더 보기", 빈 결과 문구는 시제품 그대로. 각 행에 즐겨찾기 버튼(Task 15에서 동작 연결, 여기서는 `onToggleFavorite` prop만).

- [ ] **Step 1: 실패하는 테스트**

```ts
test('falls back to device on network error', async () => {
  rpc.mockRejectedValue(new TypeError('Failed to fetch'));
  expect((await searchDishes(cat, ids('달걀'), ['korean'], 0)).source).toBe('device');
});
test('server error other than network is shown, not hidden', ...); // 500 → throw
```
```tsx
test('shows ready verdict and missing chips', ...);
test('more button loads next page', ...);
test('links open in new tab with noopener', ...);
```
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(search): category picker and results`

---

### Task 12: 음식 상세와 공개 페이지 미리 만들기

**Files:**
- Create: `apps/web/src/features/dish/DishPage.tsx`, `scripts/prerender.ts`, `apps/web/public/_redirects`(`/* /index.html 200`), `apps/web/public/robots.txt`
- Test: `features/dish/DishPage.test.tsx`, `scripts/prerender.test.ts`

**Interfaces:**
- Produces: 라우트 `/dish/:slug`. `npm run build`가 `vite build` 후 `tsx scripts/prerender.ts dist`를 실행해 활성 음식마다 `dist/dish/{slug}/index.html`(제목 `"{음식명} 레시피와 칼로리 | 먹픽"`, description `"{음식명} 1인분 약 {kcal}kcal. 필요한 재료: {재료들}."`, `og:title`, `og:description`, canonical `https://mukpick.pages.dev/dish/{slug}`)과 `dist/sitemap.xml`을 만든다.

DishPage 구성: 음식명, 구분, "약 {kcal}kcal"(+ `kcalNote`가 있으면 "밥 제외" 등), 재료(냉장고 기준 있음/없음), `steps`가 있을 때만 "만드는 순서" 번호 목록, 레시피 링크 세 개, 즐겨찾기, 공유(`platform.share`).

- [ ] **Step 1: 실패하는 테스트**: prerender가 71개 파일을 만들고 김치찌개 파일의 `<title>`이 정확한지, sitemap에 72개 `<loc>`(홈 포함)가 있는지. DishPage가 있는 재료/없는 재료를 냉장고 기준으로 나눠 보여 주는지, 없는 slug면 "찾는 메뉴가 없어요" + 홈 링크.
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(dish): dish page and prerendered public pages`

---

### Task 13: 이번 주 화면

**Files:**
- Create: `apps/web/src/features/week/{WeekPage.tsx,WeekStrip.tsx,useWeek.ts,week.module.css}`
- Test: `features/week/WeekPage.test.tsx`

**Interfaces:**
- Consumes: `planWeek`, `nextCandidate`, `kstWeekStart`, `kstWeekday`, `WeeklyPicksRepo`, `guestDeviceId`.
- Produces: `useWeek(now?: Date): { days: DayPlan[]; todayWeekday: number; reroll(weekday: number): void }`. seed = 회원 `userId + ':' + weekStart`, 비회원 `deviceId + ':' + weekStart`. 서버 `weekly_plan` RPC 우선, 네트워크 오류면 `planWeek`. `/` 화면 아래에 `WeekStrip`(요약), `/week`는 전체.

시제품 카드 구성과 문구 유지: 요일 이름, "M/D", "오늘" 표시, 주제, 재료 도형(없는 재료 흐리게), 음식명, "약 {kcal}kcal", "재료 {hit}/{total} 있음", "레시피 보기"(만개의레시피 링크), "다른 메뉴". `dish`가 null이면 "이번 주 이 요일에 추천할 메뉴가 없어요".

- [ ] **Step 1: 실패하는 테스트**: 오늘 카드에 "오늘"(시계 고정 `2026-12-06T03:00:00Z` → 일요일), "다른 메뉴" 누르면 그 요일 음식이 `nextCandidate` 값으로 바뀌고 `weeklyPicks.set` 호출, 새로고침(다시 렌더) 후에도 유지.
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(week): weekly recommendations with saved picks`

---

### Task 14: 카카오·구글 로그인과 비회원 데이터 합치기

**Files:**
- Create: `apps/web/src/features/account/{LoginPage.tsx,AuthCallback.tsx}`, `apps/web/src/data/merge.ts`, `supabase/config.toml`의 `[auth.external.kakao]`, `[auth.external.google]`(로컬은 `env(...)`로 키 참조)
- Test: `data/merge.test.ts`, `features/account/LoginPage.test.tsx`

**Interfaces:**
- Consumes: `localRepos`, `remoteRepos`, `useSession`.
- Produces: `mergeGuestIntoAccount(local: Repos, remote: Repos): Promise<'merged' | 'nothing' >` — 냉장고·즐겨찾기·이번 주 선택을 remote에 더하고(중복은 하나로, 같은 요일 선택은 remote 유지), **모두 성공한 뒤에만** local을 비운다. 실패하면 throw하고 local은 그대로. `AuthCallback`이 로그인 직후 호출하고, 실패 시 앱 시작 때마다 다시 시도(idb 키 `guest.pendingMerge`).
- 라우트 `/login?next=/favorites`, `/auth/callback`. 로그인 버튼은 "만 14세 이상이에요" 체크 전에는 비활성. 로그인 후 `profiles.age_confirmed_at`이 비어 있으면 지금 시각으로 저장.
- 로그아웃: `supabase.auth.signOut()` 후 `localRepos().fridge.clear()` 등 기기 비회원 데이터 비움.
- 카카오·구글 개발자 앱 등록은 무료 계정으로 한다. 동의 항목은 닉네임만(이메일 요청 안 함).

- [ ] **Step 1: 실패하는 테스트**

```ts
test('merges and clears guest data', ...);
test('duplicate fridge item ends up once', ...);
test('keeps guest data when merge fails', async () => {
  remote.fridge.add = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(mergeGuestIntoAccount(local, remote)).rejects.toThrow();
  expect(await local.fridge.list()).toHaveLength(2);
});
```
```tsx
test('login buttons disabled until age confirmed', ...);
```
- [ ] **Step 2:** FAIL → 구현 → PASS.
- [ ] **Step 3:** 로컬 Supabase + 실제 카카오·구글 테스트 앱 키로 한 번씩 수동 로그인해 `profiles` 행 생성 확인.
- [ ] **Step 4:** 커밋 `feat(account): kakao and google login with guest merge`

---

### Task 15: 즐겨찾기

**Files:**
- Create: `apps/web/src/features/favorites/{FavoritesPage.tsx,useFavorites.ts}`; Modify: `features/search/DishRow.tsx`, `features/dish/DishPage.tsx`(즐겨찾기 버튼 연결)
- Test: `features/favorites/FavoritesPage.test.tsx`

**Interfaces:**
- Produces: `useFavorites(): { ids: Set<string>; toggle(dishId: string): void }`. 비회원이 누르면 `/login?next={현재 주소}`로 보낸다(설계 7장 흐름). `/favorites`는 비회원이면 로그인 안내, 회원이면 저장한 음식 목록(DishRow 재사용), 비었으면 "아직 저장한 메뉴가 없어요. 검색 결과에서 하트를 눌러 저장해 보세요."

- [ ] **Step 1:** 실패하는 테스트(비회원 → 로그인 이동, 회원 → 토글 후 목록 반영, 빈 목록 문구) → 구현 → PASS → 커밋 `feat(favorites): save dishes`

하트는 SVG 도형(`heart`)으로 그린다(이모지 금지).

---

### Task 16: 내 정보와 계정 삭제

**Files:**
- Create: `supabase/functions/delete-account/index.ts`, `apps/web/src/features/account/MePage.tsx`
- Test: `supabase/functions/delete-account/index.test.ts`(Deno test), `features/account/MePage.test.tsx`

**Interfaces:**
- Produces: Edge Function `POST /functions/v1/delete-account`(Authorization 헤더 필수) → 호출자 JWT의 `sub`만 `auth.admin.deleteUser` 한다(본문의 id 무시). 응답 `204`. 사용자 데이터는 FK cascade로 삭제.
- `/me`: 닉네임 변경(1~20자), 로그아웃, 계정 삭제(입력란에 "삭제할게요"를 정확히 입력해야 버튼 활성). 삭제 후 기기 데이터 비우고 `/`로.

- [ ] **Step 1: 실패하는 테스트**: 토큰 없이 호출 → 401, 사용자 A 토큰 → A만 삭제되고 B는 남음, 삭제 후 A의 `fridge_items` 0행. 화면: 확인 문구 다르면 버튼 비활성.
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(account): profile page and account deletion`

---

### Task 17: 직접 입력 재료 집계

**Files:**
- Create: `supabase/migrations/0005_custom_stats.sql`; Modify: `features/fridge/useFridge.ts`
- Test: `supabase/tests/custom_stats.test.sql`

**Interfaces:**
- Produces: `bump_custom_ingredient(name text) returns void`(`security definer`, anon·authenticated 실행 가능, 이름 정규화 길이 1~12 아니면 무시, `insert ... on conflict do update set count = count + 1`). 표 자체는 admin만 읽기. 누가 넣었는지는 저장하지 않는다.
- `useFridge.addByName`이 `custom` 결과일 때 한 번 호출(실패해도 사용자에게 오류를 보이지 않음).

- [ ] **Step 1:** 실패하는 pgTAP(두 번 호출 → count 2, 13자 → 행 없음, 일반 사용자 select 불가) → 구현 → PASS → 커밋 `feat(db): anonymous custom ingredient stats`

---

### Task 18: 관리자 화면과 무료 구간 경고

**Files:**
- Create: `supabase/migrations/0006_admin.sql`, `apps/web/src/features/admin/{AdminLayout.tsx,IngredientsAdmin.tsx,AliasesAdmin.tsx,DishesAdmin.tsx,DayThemesAdmin.tsx,CustomStatsAdmin.tsx,UsageBanner.tsx}`
- Test: `supabase/tests/admin.test.sql`, `features/admin/AdminLayout.test.tsx`, `features/admin/DishesAdmin.test.tsx`

**Interfaces:**
- Produces: `admin_usage() returns table(db_bytes bigint, monthly_active_users int)`(`security definer`, `is_admin()` 아니면 예외; `pg_database_size(current_database())`, `auth.users`에서 `last_sign_in_at > now() - interval '30 days'` 수). `/admin/*`는 `React.lazy`로 따로 묶음, `profile.role !== 'admin'`이면 "관리자만 볼 수 있어요"와 홈 링크.
- 경고 기준(설계 0장): DB 400MB(419,430,400바이트) 이상 또는 활성 사용자 40,000명 이상이면 관리자 화면 상단에 "무료 구간 한도에 가까워요: DB {x}MB/500MB, 활성 사용자 {y}명/50,000명".
- 편집 화면은 표 형태로 추가·수정·비활성화(삭제 대신 `is_active=false`). 음식 편집에서 재료를 고르고 핵심/있으면 좋은 재료를 바꿀 수 있다. 저장 후 카탈로그 버전이 오르는지(Task 6 트리거) 화면에 표시.

- [ ] **Step 1: 실패하는 테스트**: 일반 사용자 `admin_usage()` → 예외, admin → 행 1개. 비관리자 `/admin` → 안내 문구. `UsageBanner`가 400MB 이상에서 문구를 보이고 미만이면 안 보임. 음식 추가 후 `match_dishes`에 바로 나오는지(통합 테스트).
- [ ] **Step 2:** FAIL → 구현 → PASS → 커밋 `feat(admin): catalog editor and free tier usage warning`

---

### Task 19: 식약처 칼로리 반영과 정책 페이지

**Files:**
- Create: `scripts/import-mfds.ts`, `scripts/mfds-map.json`, `supabase/migrations/0007_mfds_kcal.sql`(생성물), `apps/web/src/features/legal/{TermsPage.tsx,PrivacyPage.tsx,SourcesPage.tsx}`
- Test: `scripts/import-mfds.test.ts`, `features/legal/SourcesPage.test.tsx`

**Interfaces:**
- 입력: 공공데이터포털 "전국통합식품영양성분정보(원재료성식품)표준데이터" CSV(무료 내려받기, 출처 표시 조건). 파일은 저장소에 넣지 않고 경로를 인자로 받는다: `npx tsx scripts/import-mfds.ts <csv경로>`.
- `mfds-map.json`: `{ "양파": "식품코드", ... }` 58개. 날것(생) 기준 식품을 고른다. 맞는 식품이 없으면 키를 빼고, 그 재료는 `nutrition_source='prototype-estimate'` 유지.
- 출력: 매핑된 재료마다 `update ingredients set kcal_per_100g = {에너지(kcal)}, nutrition_source = 'mfds:{식품코드}' where name = '{이름}';`
- 음식 1인분 칼로리는 시제품 값 유지(설계 15장), 화면은 "약".
- `/sources`: "영양 정보 출처: 식품의약품안전처 식품영양성분 데이터베이스(공공데이터포털)" + 재료별 출처 표(식약처 / 추정값). `/terms`, `/privacy`: 수집 항목(닉네임, 소셜 로그인 식별자), 보관 기간(탈퇴 시 즉시 삭제), 만 14세 미만 가입 불가, 처리 위탁(Supabase, Cloudflare, Sentry), 문의처(사용자가 채울 자리 `{{문의 이메일}}` 하나만 남기고 출시 전 확인).

- [ ] **Step 1:** 실패하는 테스트(작은 CSV 조각으로 update 문 2개 생성, 매핑 없는 재료는 문장 없음, 열 이름이 없으면 명확한 오류) → 구현 → PASS.
- [ ] **Step 2:** 실제 CSV로 실행해 마이그레이션 생성, `npx supabase db reset` 후 parity 테스트(Task 7) 다시 통과 확인. `shared/fixtures/catalog.json`도 `npm run seed:build -- --from-db`로 갱신(Task 2 스크립트에 옵션 추가).
- [ ] **Step 3:** 커밋 `feat: MFDS calories and legal pages`

---

### Task 20: PWA, 오류 수집, 배포, 상태 확인

**Files:**
- Create: `apps/web/src/platform/index.ts`, `.github/workflows/{ci.yml,deploy.yml,keepalive.yml}`, `docs/operations.md`; Modify: `apps/web/vite.config.ts`(vite-plugin-pwa), `apps/web/src/main.tsx`(Sentry)
- Test: `apps/web/tests/e2e/{guest-flow.spec.ts,offline.spec.ts}`

**Interfaces:**
- `platform/index.ts`: `isNativeApp(): false`(지금은 항상 웹), `share(data: { title: string; url: string }): Promise<void>`(Web Share API, 없으면 주소 복사 + 토스트 "주소를 복사했어요"). 웹/앱 차이가 생기는 코드는 이 파일만 고친다.
- PWA: 이름 "먹픽", 테마색 `#18223A`, 배경 `#E6EFED`, 시제품 `icon.svg`에서 192·512 PNG 생성, 앱 셸과 `catalog.bundled.json` 미리 저장, Supabase 요청은 캐시하지 않음.
- Sentry: `VITE_SENTRY_DSN` 있을 때만 초기화, `sendDefaultPii: false`, `tracesSampleRate: 0`(무료 구간 절약).
- `ci.yml`(끌어오기 요청, main): `npm ci` → typecheck → lint → `npm test` → `npx supabase start` → `npx supabase test db` → `npm run test:int` → `npx playwright install --with-deps chromium` → `npm run test:e2e`.
- `deploy.yml`: Cloudflare Pages 프로젝트는 대시보드에서 GitHub 연결(무료). 프로덕션 브랜치 `production`, `main`은 미리보기 주소(`main.mukpick.pages.dev`)가 staging. `v*` 태그를 푸시하면 워크플로가 ① `supabase db push --db-url ${{ secrets.PROD_DB_URL }}` ② `production` 브랜치를 태그로 fast-forward.
- `keepalive.yml`: 매일 한국 시간 09:00(`cron: '0 0 * * *'`) production `GET {SUPABASE_URL}/rest/v1/catalog_meta?select=version`(anon 키) 호출, 200이 아니면 실패 → GitHub 기본 알림 메일.
- Cloudflare Web Analytics는 Pages 대시보드에서 켠다(코드 없음).
- `docs/operations.md`: 무료 계정 목록(Supabase, Cloudflare, Sentry, 카카오 개발자, 구글 클라우드 OAuth), 필요한 GitHub secrets 이름(`PROD_DB_URL`, `PROD_SUPABASE_URL`, `PROD_SUPABASE_ANON_KEY`), 관리자 지정 SQL, **유료 전환·결제 수단 등록을 하지 않는다**는 운영 원칙.

- [ ] **Step 1: 실패하는 e2e 테스트**

```ts
test('guest flow: add ingredients, search, open recipe link', ...); // 양파·대파·당근·돼지고기·달걀·두부·김치 → 첫 결과 김치찌개, 링크 href 형식 확인
test('works offline after first visit', ...);   // 첫 방문 후 context.setOffline(true), 새로고침 → 냉장고 보이고 검색 결과 나옴(source device)
test('mobile layout has bottom tabs', ...);     // 390x844
```
- [ ] **Step 2:** FAIL → 구현 → PASS. Lighthouse(로컬 `npx lighthouse`, 무료)로 모바일 성능 90 이상·접근성 95 이상 확인.
- [ ] **Step 3:** staging 배포 후 실제 주소에서 e2e를 한 번 더 돌린다(`BASE_URL=https://main.mukpick.pages.dev npm run test:e2e`).
- [ ] **Step 4:** 커밋 `feat: pwa, error reporting, ci, deploy and keepalive`

---

## 출시 체크 (모든 Task 후)

- [ ] `v1.0.0` 태그 → production 배포, `https://mukpick.pages.dev`에서 비회원 흐름, 카카오·구글 로그인, 합치기, 즐겨찾기, 계정 삭제를 직접 확인
- [ ] Supabase·Cloudflare·Sentry 대시보드에서 결제 수단이 등록되어 있지 않고 유료 플랜이 꺼져 있는지 확인
- [ ] 관리자 계정 1개 지정, 관리자 화면 무료 구간 경고가 0%대로 보이는지 확인
