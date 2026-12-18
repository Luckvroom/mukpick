# 먹픽 운영 안내

## 운영 원칙: 무료로만 운영한다

- 어떤 서비스에도 **결제 수단을 등록하지 않고, 유료 플랜으로 바꾸지 않는다.** 자동 충전, 사용량 과금(pay-as-you-go)도 켜지 않는다.
- 무료 한도에 가까워지면 관리자 화면 맨 위에 경고가 뜬다(DB 400MB/500MB, 최근 30일 활성 사용자 40,000명/50,000명).
  경고가 뜨면 돈을 내는 대신 데이터 정리나 기능 축소로 대응한다.
- 도메인을 사지 않는다. 주소는 `https://mukpick-1n0.pages.dev`.
- 앱스토어·플레이스토어 등록(등록비 있음)은 보류한다. 휴대폰에서는 웹 페이지를 홈 화면에 추가해서 쓴다(PWA).

## 무료 계정 목록

| 서비스 | 쓰는 곳 | 무료 구간에서 확인할 것 |
|---|---|---|
| Supabase | DB, 로그인, 계정 삭제 함수 | Free 플랜, Billing 에 결제 수단 없음, Spend cap 켜짐 |
| Cloudflare Pages | 웹사이트 배포, 방문 통계(Web Analytics) | Free 플랜, 결제 수단 없음 |
| Sentry | 오류 기록(선택) | Developer(무료) 플랜, 성능 추적 끔 |
| 카카오 개발자 | 카카오 로그인 | 앱 만들기만, 비즈 앱 전환 안 함 |
| Google Cloud | 구글 로그인(OAuth 동의 화면) | 결제 계정 연결하지 않음 |
| GitHub | 코드, 자동 테스트·배포(Actions) | 공개 저장소면 Actions 무료, 비공개면 월 무료 시간 안에서 |

## GitHub 저장소 비밀값(Settings → Secrets and variables → Actions)

| 이름 | 값 | 쓰는 곳 |
|---|---|---|
| `PROD_DB_URL` | Supabase 프로젝트 → Connect → Session pooler 연결 문자열(비밀번호 포함, 포트 5432). 직접 연결은 IPv6 전용이라 GitHub Actions 에서 안 된다 | `deploy.yml` 의 DB 마이그레이션 |
| `PROD_SUPABASE_URL` | `https://<프로젝트>.supabase.co` | `keepalive.yml` |
| `PROD_SUPABASE_ANON_KEY` | Supabase 프로젝트의 anon(공개) 키 | `keepalive.yml` |

## 처음 설정 순서

1. **Supabase 프로젝트 만들기**(Free). 지역은 서울(ap-northeast-2).
   - 로컬에서 `npx supabase link --project-ref <프로젝트>` 후 `npx supabase db push` 로 표와 함수를 만든다.
   - 카탈로그 넣기: SQL 편집기에서 `supabase/seed.sql` 내용을 실행한다.
   - 계정 삭제 함수: `npx supabase functions deploy delete-account`.
   - Authentication → URL Configuration: Site URL `https://mukpick-1n0.pages.dev`,
     Redirect URLs 에 `https://mukpick-1n0.pages.dev/auth/callback**`, `https://main.mukpick-1n0.pages.dev/auth/callback**` 추가.
     끝의 `**` 를 꼭 붙인다(돌아오는 주소에 `?next=...` 가 붙어서, 없으면 허용 목록과 맞지 않는다).
2. **카카오 로그인**: 카카오 개발자 → 내 애플리케이션 → 카카오 로그인 켜기.
   Redirect URI 는 `https://<프로젝트>.supabase.co/auth/v1/callback`. 동의 항목은 **닉네임만** 켠다(이메일 요청 안 함).
   REST API 키와 Client Secret 을 Supabase → Authentication → Providers → Kakao 에 넣는다.
3. **구글 로그인**: Google Cloud → API 및 서비스 → OAuth 동의 화면(외부) → 사용자 인증 정보 → OAuth 클라이언트 ID(웹).
   승인된 리디렉션 URI 는 `https://<프로젝트>.supabase.co/auth/v1/callback`. 클라이언트 ID·비밀번호를 Supabase → Providers → Google 에 넣는다.
4. **Cloudflare Pages**: GitHub 연결 없이, 이 PC 에서 빌드해 직접 올리는 프로젝트다(2026-12-07 에 만듦).
   - 프로젝트 이름 `mukpick`, 프로덕션 브랜치 `production`. `mukpick.pages.dev` 는 이미 쓰는 사람이 있어 주소는 `mukpick-1n0.pages.dev`.
   - 처음 한 번: `npx wrangler login`. 만들 때 쓴 명령: `npx wrangler pages project create mukpick --production-branch production --force`.
   - 빌드에 넣는 값은 `apps/web/.env.production.local`(깃에 올리지 않음)에 둔다: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, 선택으로 `VITE_SENTRY_DSN`.
     이 파일은 BOM 없는 UTF-8 로 저장한다(BOM 이 있으면 첫 값이 빠진 채 빌드된다).
   - Web Analytics 는 Pages 프로젝트 → Metrics 에서 켠다(코드 수정 없음).
5. **Sentry(선택)**: 프로젝트(React) 만들기 → DSN 을 `VITE_SENTRY_DSN` 에 넣는다. 비워 두면 오류 수집 코드는 받지도 않는다.
6. **GitHub 비밀값** 세 개를 넣는다(위 표).

## 배포

- 웹사이트: `npm run deploy:web` → 빌드해서 `https://mukpick-1n0.pages.dev` 에 올린다. 푸시만으로는 사이트가 바뀌지 않는다.
- 미리 보기(staging): `npm run deploy:preview` → `https://main.mukpick-1n0.pages.dev`.
  운영 DB 를 쓰므로 DB 를 바꾸는 변경은 화면만 확인한다.
- 운영 DB: `npx supabase db push --remote`(연결된 프로젝트에 새 마이그레이션 적용. CLI 3.x 는 `--remote` 가 없으면 로컬 DB 를 대상으로 하고, 에이전트가 실행하면 `--yes` 도 필요하다). DB 를 먼저 올리고 웹사이트를 올린다.
  `v*` 태그를 푸시하면 `deploy.yml` 이 같은 마이그레이션을 해 주지만(`PROD_DB_URL` 비밀값 필요), 웹사이트는 올리지 않는다.
- 미리보기 주소에서 e2e 한 번 더: `cd apps/web && BASE_URL=https://main.mukpick-1n0.pages.dev npm run test:e2e`.

## 조리 순서와 검색 노출용 페이지

- 음식별 조리 순서는 `scripts/dish-steps.json`(음식 이름 → 순서)에 직접 쓴 글이다. 고친 뒤 `npm run seed:build` 로
  앱 내장 카탈로그와 `supabase/seed.sql` 을 다시 만든다.
- 2인분 재료 분량은 `scripts/dish-amounts.json`(음식 이름 → "돼지고기 200g" 같은 줄)이다. 조리 순서도 2인분 기준으로 쓴다
  (칼로리는 그대로 1인분). 재료·메뉴를 더하거나 순서·분량을 고친 뒤에는 `npm run seed:build` 하고,
  `npx tsx scripts/build-seed.ts --catalog-migration <이전 catalog.json> supabase/migrations/<새 이름>.sql` 로 운영 DB 용 파일을 만든다.
  새 재료는 기존 재료 순서가 바뀌지 않게 `prototype/data.js` 재료 목록 맨 뒤에 붙인다.
- 운영 DB 에는 `supabase/migrations/20261208000001_dish_steps.sql` 이 넣는다(순서가 비어 있는 음식만 채운다).
  나중에 순서를 고치면 `npx tsx scripts/build-seed.ts --steps-migration supabase/migrations/<새 이름>.sql` 로 새 파일을 만들되,
  이미 순서가 있는 음식은 바뀌지 않으니 그 음식은 관리자 화면에서 고친다.
- 빌드할 때 `scripts/prerender.ts` 가 `dist/dish/<음식>.html`, `dist/with/<재료>.html`, `sitemap.xml` 을 만든다.
  내용은 앱 내장 카탈로그(`apps/web/src/catalog.bundled.json`) 기준이라, 관리자 화면에서만 고친 내용은 이 페이지들에 나오지 않는다.
- 재료 페이지는 재료 하나마다, 그리고 메뉴가 2개 이상 나오는 두 재료 조합마다 만든다(`apps/web/src/domain/withPages.ts`).

## 쿠팡 파트너스 구매 링크와 방문 통계

- 링크가 보이는 곳: 냉장고 "하나만 더 있으면"의 재료, 메뉴 페이지에서 냉장고에 없는 재료. 링크를 넣은 재료에만 보이고,
  링크가 보이는 구역 아래에 파트너스 고지 문구가 함께 나온다. 검색 노출용 미리 만든 페이지에는 나오지 않는다.
- 링크 만들기: 쿠팡 파트너스 → 링크 생성에서 재료에 맞는 상품(또는 검색 결과) 링크를 만든다. `https://link.coupang.com/…` 로
  시작하는 단축 링크만 받는다(일반 쿠팡 상품 주소는 수수료가 안 붙어 DB 가 거부한다). 300자 이하.
- 링크 넣기:
  - 관리자 화면 → 재료 → 수정 → "쿠팡 링크". 비우고 저장하면 링크가 빠진다(관리자 이메일 로그인, 아래 "관리자 지정").
  - 또는 Supabase 대시보드 → Table Editor → `ingredients` → 재료 줄의 `buy_url` 칸에 붙여 넣고 저장. 같은 규칙으로 검사하고,
    저장하면 카탈로그 버전이 올라 사용자 화면에 반영된다.
- 클릭·주문·수익은 쿠팡 파트너스 리포트에서 본다(먹픽은 클릭을 따로 세지 않는다).
- 방문 통계: Cloudflare → Pages 프로젝트 `mukpick` → Metrics → Web Analytics 켜기. 켠 뒤 배포한 페이지에 통계 스크립트가
  붙었는지 확인한다: `curl -s https://mukpick-1n0.pages.dev/ | grep cloudflareinsights`. 아무것도 안 나오면 Cloudflare →
  Web Analytics 에서 사이트를 추가하고 안내된 스크립트를 `apps/web/index.html` 에 넣는다(보안 헤더는 이미 허용).

## 관리자 지정

관리자 화면 `https://mukpick-1n0.pages.dev/admin` 은 일반 로그인(`ACCOUNT_ENABLED`)과 상관없이 **이메일·비밀번호**로 들어간다.
사이트에는 가입 화면이 없고, 계정은 대시보드에서만 만든다.

1. Supabase → Authentication → Users → Add user → Create new user. 이메일·비밀번호를 넣고 **Auto Confirm User** 를 켠다.
2. SQL 편집기에서(계정을 만들면 `profiles` 줄이 저절로 생긴다):

```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = '<관리자 이메일>');
```

3. `/admin` 에서 그 이메일·비밀번호로 로그인한다. 관리자가 아닌 계정은 "관리자만 볼 수 있어요"와 로그아웃 버튼만 보인다.

## 식약처 칼로리 반영(출시 전 한 번)

지금 재료 칼로리는 시제품의 추정값이고 `/sources` 에 "추정값"으로 표시된다.

1. 공공데이터포털에서 "전국통합식품영양성분정보(원재료성식품)표준데이터" CSV 를 내려받는다(무료, 출처 표시 조건).
   저장소에는 넣지 않는다.
2. CSV 에서 재료마다 날것(생) 기준 식품을 골라 `scripts/mfds-map.json` 에 `{ "양파": "<식품코드>", ... }` 로 적는다.
   맞는 식품이 없으면 그 재료는 빼 둔다(추정값 유지).
3. `npx tsx scripts/import-mfds.ts <csv경로>` → `supabase/migrations/20261206000007_mfds_kcal.sql` 생성.
4. `npx supabase db reset` 후 `npm run test:int`(서버·기기 계산 비교)가 통과하는지 확인하고 커밋한다.
   기기용 카탈로그(`shared/fixtures/catalog.json`, `apps/web/src/catalog.bundled.json`)도 같은 칼로리로 맞춘다.

## 상태 확인

- `keepalive.yml` 이 매일 09:00(한국 시간) 운영 DB 를 한 번 읽는다. 실패하면 GitHub 이 저장소 주인에게 메일을 보낸다.
  Supabase 무료 프로젝트는 오래 쓰지 않으면 일시 정지되는데, 이 요청이 그것을 막는다.
- 오류: Sentry(켰다면). 방문 수: Cloudflare Web Analytics.

## 출시 전 채울 곳

- `apps/web/src/features/legal/PrivacyPage.tsx`, `TermsPage.tsx` 의 `{{문의 이메일}}` 과 "시행일: 출시일".
