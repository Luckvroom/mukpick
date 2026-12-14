# 쿠팡 파트너스 구매 링크 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자가 재료마다 쿠팡 파트너스 링크를 넣으면, 냉장고 "하나만 더 있으면"과 메뉴 페이지의 없는 재료 옆에 구매 링크와 고지 문구가 보인다.

**Architecture:** `ingredients.buy_url` 칸을 더하고 `get_catalog()` 가 링크가 있을 때만 `buyUrl` 을 내보낸다(없으면 키 자체가 없어 번들 카탈로그·픽스처와 그대로 같다). 화면은 공용 `BuyLink`·`CoupangNotice` 조각을 두 곳에서 쓴다. 기존 카탈로그 버전 트리거가 저장 즉시 사용자 화면을 갱신한다.

**Tech Stack:** Supabase(Postgres, pgTAP), React 19 + Vite, Vitest + Testing Library, idb-keyval 캐시.

**Spec:** `docs/superpowers/specs/2026-12-14-coupang-buy-links-design.md`

## Global Constraints

- 링크 규칙(화면·DB 같게): 앞뒤 공백 제거 후 `^https://link\.coupang\.com/\S+$`, 300자 이하. 빈 값은 `null`.
- 고지 문구(정확히): `쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있어요.`
- 링크: `target="_blank"`, `rel="sponsored noopener noreferrer"`.
- 링크가 하나도 안 보이는 구역에는 고지 문구도 없다.
- 미리 만든 SEO 페이지(`scripts/prerender.ts`)·번들 카탈로그·시드·픽스처는 고치지 않는다.
- 새 바깥 서비스·추적 코드·유료 기능 없음(무료 운영 원칙).

## Review Focus

1. 관리자가 링크를 앞뒤 공백과 함께 붙여 넣음 → 잘라서 저장된다(거부되지 않는다). Task 3 테스트.
2. 쿠팡 일반 상품 주소(`https://www.coupang.com/vp/products/…`)나 `http://link.coupang.com/…` → 수수료가 안 붙으므로 화면에서 거부, DB도 거부. Task 1·2 테스트.
3. 링크 칸을 지우고 저장 → `null` 로 저장되고 사용자 화면에서 버튼이 사라진다. Task 3 테스트.
4. 캐시나 번들의 옛 카탈로그(`buyUrl` 키 없음)로 화면을 그림 → 오류 없이 링크·고지 없음. Task 4 테스트(기존 픽스처 그대로 렌더).
5. 메뉴 페이지에서 냉장고에 **있는** 재료는 링크가 있어도 버튼이 없다. Task 4 테스트.

---

### Task 1: DB 칸과 카탈로그 내보내기

**Files:**
- Create: `supabase/migrations/20261214000001_buy_url.sql`
- Create: `supabase/tests/buy_url.test.sql`
- Modify: `apps/web/src/data/database.types.ts`
- Modify: `apps/web/src/domain/types.ts`

**Interfaces:**
- Produces: `ingredients.buy_url text null`; `get_catalog()` 의 재료 객체에 링크가 있을 때만 `"buyUrl": "<url>"`; 도메인 타입 `Ingredient.buyUrl?: string | null`.

- [ ] **Step 1: 실패하는 pgTAP 테스트 `supabase/tests/buy_url.test.sql`**

`begin; select plan(5); … select * from finish(); rollback;` 형식(기존 `functions.test.sql` 과 같게). 단언:
```sql
select has_column('public', 'ingredients', 'buy_url', 'buy_url column');
select lives_ok($$update ingredients set buy_url = 'https://link.coupang.com/a/abc123' where name = '대파'$$, 'partners link ok');
select throws_ok($$update ingredients set buy_url = 'https://www.coupang.com/vp/products/1' where name = '대파'$$, '23514', null, 'plain coupang link rejected');
select is((select e ->> 'buyUrl' from jsonb_array_elements(get_catalog() -> 'ingredients') e where e ->> 'name' = '대파'),
          'https://link.coupang.com/a/abc123', 'catalog exports buyUrl');
select ok(not exists (select 1 from jsonb_array_elements(get_catalog() -> 'ingredients') e where e ->> 'name' = '양파' and e ? 'buyUrl'),
          'no buyUrl key when null');
```

- [ ] **Step 2: 실패 확인**

Run: `npx supabase start` (꺼져 있으면) 후 `npx supabase test db`
Expected: `buy_url.test.sql` FAIL(`buy_url` 칸 없음)

- [ ] **Step 3: 마이그레이션 `20261214000001_buy_url.sql`**

- `alter table ingredients add column buy_url text check (buy_url is null or (buy_url ~ '^https://link\.coupang\.com/\S+$' and char_length(buy_url) <= 300));`
- `create or replace function get_catalog()`: `20261206000004_functions.sql` 의 본문을 그대로 옮기고, 재료 객체만 `jsonb_build_object(…기존 키…) || case when buy_url is null then '{}'::jsonb else jsonb_build_object('buyUrl', buy_url) end` 로 바꾼다. 나머지 키·정렬·`set search_path = ''` 그대로. 권한은 create or replace 가 유지한다.
- 버전 올림 트리거는 `ingredients` 에 이미 있다(추가 작업 없음).

- [ ] **Step 4: 타입**

- `database.types.ts`: 로컬 DB 가 떠 있으면 `npx supabase gen types typescript --local > apps/web/src/data/database.types.ts`. 생성 결과가 기존 파일과 다른 곳이 많으면 되돌리고 `ingredients` 의 Row 에 `buy_url: string | null`, Insert·Update 에 `buy_url?: string | null` 만 손으로 더한다.
- `types.ts` 의 `Ingredient` 에 `buyUrl?: string | null` (선택 키: 번들·픽스처에는 없다).

- [ ] **Step 5: 통과 확인**

Run: `npx supabase db reset && npx supabase test db` → 전부 PASS.
Run: `npm run test:int` → `get_catalog equals fixture` 포함 PASS(링크가 없으면 키가 없어 픽스처와 같다).
Run: `npm run typecheck` → 오류 없음.

- [ ] **Step 6: Commit** `feat(db): coupang partners buy_url on ingredients`

---

### Task 2: 링크 규칙과 공용 화면 조각

**Files:**
- Create: `apps/web/src/domain/buyLink.ts`, `apps/web/src/domain/buyLink.test.ts`
- Create: `apps/web/src/features/buy/BuyLink.tsx`, `apps/web/src/features/buy/BuyLink.test.tsx`, `apps/web/src/features/buy/buy.module.css`

**Interfaces:**
- Produces:
  - `normalizeBuyUrl(raw: string): string | null | 'invalid'` — 공백 제거, 빈 값 `null`, 규칙 위반 `'invalid'`, 맞으면 잘린 주소.
  - `COUPANG_NOTICE: string` (Global Constraints 의 고지 문구)
  - `BuyLink({ url, ingredientName, compact }: { url: string; ingredientName: string; compact?: boolean })` — `<a>` 하나. 보이는 글자 `compact ? '쿠팡' : '쿠팡에서 보기'`, 접근 이름 `` `${ingredientName} 쿠팡에서 보기` ``(aria-label), Global Constraints 의 target·rel.
  - `CoupangNotice()` — `<p>` 에 `COUPANG_NOTICE`.

- [ ] **Step 1: 실패하는 테스트**

`buyLink.test.ts`:
```ts
test('trims and accepts partners links', () => expect(normalizeBuyUrl('  https://link.coupang.com/a/abc  ')).toBe('https://link.coupang.com/a/abc'));
test('empty means no link', () => expect(normalizeBuyUrl('   ')).toBeNull());
test.each(['https://www.coupang.com/vp/products/1', 'http://link.coupang.com/a/abc', 'https://link.coupang.com/', 'https://link.coupang.com/a/a b',
  'https://link.coupang.com/' + 'a'.repeat(300)])('rejects %s', (u) => expect(normalizeBuyUrl(u)).toBe('invalid'));
```
`BuyLink.test.tsx`: `render(<BuyLink url="https://link.coupang.com/a/x" ingredientName="대파" />)` →
`getByRole('link', { name: '대파 쿠팡에서 보기' })` 의 `href`·`target="_blank"`·`rel="sponsored noopener noreferrer"`, 보이는 글자 `쿠팡에서 보기`; `compact` 면 보이는 글자 `쿠팡`. `render(<CoupangNotice />)` → `getByText(COUPANG_NOTICE)`.

- [ ] **Step 2: 실패 확인** — Run: `npm -w apps/web exec vitest run src/domain/buyLink.test.ts src/features/buy` → FAIL(모듈 없음)

- [ ] **Step 3: 구현** — 위 Interfaces 대로. 모양은 기존 `fridge.module.css`·`dish.module.css` 의 버튼·작은 글씨 톤을 따른다. 이모지·아이콘 없음.

- [ ] **Step 4: 통과 확인** — 같은 명령 PASS

- [ ] **Step 5: Commit** `feat(web): coupang buy link and notice components`

---

### Task 3: 관리자 재료 편집기에 링크 칸

**Files:**
- Modify: `apps/web/src/features/admin/adminApi.ts`, `apps/web/src/features/admin/IngredientsAdmin.tsx`, `apps/web/src/test/fakeAdminApi.ts`(필요 시)
- Create: `apps/web/src/features/admin/IngredientsAdmin.test.tsx`
- Modify: `apps/web/src/features/admin/adminApi.int.test.ts`

**Interfaces:**
- Consumes: `normalizeBuyUrl` (Task 2), `ingredients.buy_url` (Task 1)
- Produces: `IngredientInput.buyUrl: string | null`; `saveIngredient` 가 `buy_url` 을 보낸다.

- [ ] **Step 1: 실패하는 테스트 `IngredientsAdmin.test.tsx`** (렌더 방식은 `DishesAdmin.test.tsx` 를 따른다, `fakeAdminApi` 사용)
  - `대파` 편집 → `쿠팡 링크` 입력란에 `  https://link.coupang.com/a/abc  ` 입력 → 저장 → `calls` 의 `saveIngredient` 인자 `buyUrl === 'https://link.coupang.com/a/abc'`.
  - `https://www.coupang.com/vp/products/1` 입력 → 저장 → `role="alert"` 에 `쿠팡 파트너스 링크(https://link.coupang.com/…)만 넣을 수 있어요.`, `saveIngredient` 호출 없음.
  - 링크가 있던 재료(픽스처 복제본에 `buyUrl` 를 넣어 `load` 로 돌려줌)의 입력란을 비우고 저장 → `buyUrl === null`.
  - 재료 표: `buyUrl` 있는 줄에 `링크 있음` 텍스트.

- [ ] **Step 2: 실패 확인** — Run: `npm -w apps/web exec vitest run src/features/admin/IngredientsAdmin.test.tsx` → FAIL

- [ ] **Step 3: 구현**
  - `IngredientInput` 에 `buyUrl: string | null`. `toInput` 은 `i.buyUrl ?? null`, `fresh()` 는 `null`.
  - 폼: `<label>쿠팡 링크<input type="url" … /></label>` (빈 문자열 ↔ null). `submit` 에서 `normalizeBuyUrl`; `'invalid'` 면 위 문구로 `setError` 후 중단.
  - 표에 열 `쿠팡` 추가, 값 `링크 있음` 또는 빈칸.
  - `adminApi.saveIngredient` 의 row 에 `buy_url: i.buyUrl`.

- [ ] **Step 4: 통합 테스트 추가 (`adminApi.int.test.ts`, 기존 관리자 로그인 준비를 그대로)** — 관리자로 `saveIngredient({ …대파, buyUrl: 'https://link.coupang.com/a/abc' })` 후 `get_catalog` 의 대파 `buyUrl` 확인, 끝에 `null` 로 되돌림. `https://www.coupang.com/…` 저장은 reject.

- [ ] **Step 5: 통과 확인** — 단위 PASS, `npm run test:int` PASS

- [ ] **Step 6: Commit** `feat(admin): coupang link field on ingredients`

---

### Task 4: 냉장고·메뉴 페이지에 구매 링크와 고지

**Files:**
- Modify: `apps/web/src/features/fridge/NextBuy.tsx`, `apps/web/src/features/dish/DishPage.tsx`
- Modify: `apps/web/src/features/fridge/FridgePage.test.tsx`, `apps/web/src/features/dish/DishPage.test.tsx`

**Interfaces:**
- Consumes: `BuyLink`, `CoupangNotice` (Task 2), `Ingredient.buyUrl` (Task 1)

테스트에서 링크가 든 카탈로그 쓰기: `const c = cloneCat(); c.ingredients.find(i => i.name === '대파')!.buyUrl = 'https://link.coupang.com/a/x'; await defaultCatalogDeps.cache.set(c);` 를 렌더 전에(`useCatalog` 가 캐시를 먼저 읽는다. 네트워크는 setup 이 막아 둠).

- [ ] **Step 1: 실패하는 테스트**
  - FridgePage: 위 캐시 + 기존 "하나만 더 있으면" 테스트와 같은 재료(된장·두부) → 상자 안 `link '대파 쿠팡에서 보기'` 와 `COUPANG_NOTICE` 텍스트.
  - FridgePage: 캐시 없이(픽스처 그대로) 같은 흐름 → 상자 안 `queryByRole('link', { name: /쿠팡에서 보기$/ })` null, 고지 문구 없음.
  - DishPage: 대파·돼지고기에 링크, 냉장고에 `대파` 추가, `김치찌개` → 재료 목록에 `돼지고기 쿠팡에서 보기` 링크(보이는 글자 `쿠팡`) 있음, `대파 쿠팡에서 보기` 없음, 고지 문구 있음. (김치찌개 재료에 대파가 없으면 돼지고기·김치처럼 그 메뉴 재료 둘로 바꾼다.)
  - DishPage: 캐시 없이 `김치찌개` → 쿠팡 링크·고지 없음.

- [ ] **Step 2: 실패 확인** — Run: `npm -w apps/web exec vitest run src/features/fridge src/features/dish` → 새 테스트 FAIL

- [ ] **Step 3: 구현**
  - `NextBuy`: 재료 줄에 `i.buyUrl && <BuyLink url={i.buyUrl} ingredientName={i.name} />`. 목록 아래, 링크 있는 재료가 하나라도 있으면 `<CoupangNotice />`.
  - `DishPage`: 재료 `li` 에서 `!ok && i.buyUrl` 이면 `<BuyLink compact … />`. 재료 목록 바로 아래, 그런 링크가 하나라도 있으면 `<CoupangNotice />`.

- [ ] **Step 4: 통과 확인** — 같은 명령 PASS, `npm test` 전체 PASS, `npm run lint` 통과

- [ ] **Step 5: Commit** `feat(web): coupang buy links on next-buy and dish pages`

---

### Task 5: 개인정보 처리방침 한 줄과 운영 문서

**Files:**
- Modify: `apps/web/src/features/legal/PrivacyPage.tsx`, `docs/operations.md`

- [ ] **Step 1:** PrivacyPage "쓰는 곳" 문단 뒤에 `<p>` 하나:
  `일부 재료 옆의 쿠팡 링크를 누르면 쿠팡으로 이동하고, 그 뒤에는 쿠팡의 개인정보 처리방침이 적용돼요. 먹픽은 쿠팡에 사용자 정보를 보내지 않아요.`
  (하단 법적 링크 숨김 설정 `LEGAL_LINKS_ENABLED` 는 그대로.)
- [ ] **Step 2:** `docs/operations.md` 에 절 추가:
  - 쿠팡 링크 넣기: 파트너스 대시보드에서 재료 상품 링크 생성(`https://link.coupang.com/a/…`) → 관리자 → 재료 → 쿠팡 링크. 클릭·수익은 파트너스 리포트에서 본다.
  - 방문 통계 켜기·확인: Pages 프로젝트 → Metrics → Web Analytics 켜기, 배포 주소 HTML 에 `static.cloudflareinsights.com/beacon.min.js` 가 붙었는지 확인(`curl -s https://mukpick-1n0.pages.dev/ | grep cloudflareinsights`). 안 붙으면 Web Analytics 에서 사이트를 추가하고 안내된 스크립트를 `apps/web/index.html` 에 넣는다(CSP 는 이미 허용).
- [ ] **Step 3:** Run: `npm test` PASS → Commit `docs: privacy note and operations for coupang links and analytics`
