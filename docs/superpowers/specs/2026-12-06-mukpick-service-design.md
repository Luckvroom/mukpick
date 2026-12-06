# 먹픽(MukPick) 출시용 서비스 설계

- 작성일: 2026-12-06
- 상태: 승인됨(2026-12-06), 같은 날 "무료로만 이용" 조건 추가 → 0장이 다른 장보다 우선

## 0. 무료 운영 조건 **[결정, 2026-12-06]**

돈이 드는 것은 쓰지 않는다. 무료 구간이 있는 서비스는 무료 구간 안에서만 쓰고, 유료 전환·자동 결제·종량 과금 설정은 켜지 않는다.
이 조건 때문에 아래가 바뀐다(다른 장의 내용보다 이 장이 우선).

| 원래 설계 | 무료 조건에서 | 이유 |
|---|---|---|
| 앱스토어·플레이스토어 출시(4.1 B, 16장 5단계) | **보류.** 웹 + 홈 화면 설치(PWA)로 출시 | 애플 연 99달러, 구글 1회 25달러 |
| 코드 구조 | 그대로 유지. 웹/앱 차이는 `platform/` 한 곳에만 둬서 나중에 Capacitor만 추가하면 스토어 출시 가능 | 비용 결정이 바뀌면 바로 이어 가기 위해 |
| 로그인: 카카오, 구글, Apple, 이메일 링크 | **카카오, 구글** | Apple 로그인은 유료 개발자 계정 필요. 이메일 링크는 Supabase 기본 메일 발송량이 시간당 몇 통 수준이라 실서비스에 부족하고, 외부 메일 서비스는 무료 구간 초과 위험 |
| 자체 도메인 | `mukpick.pages.dev`(Cloudflare Pages 무료 주소) | 도메인 구매 비용 |
| Supabase Pro 전환 | 하지 않음 | 무료 구간: DB 500MB, 월 활성 사용자 5만, 파일 1GB |
| 무료 프로젝트 일시 정지(7일 무사용) | GitHub Actions 예약 작업이 매일 상태 확인 요청을 보내고, 실패하면 저장소 관리자에게 알림 | 무료 기능만으로 정지를 막고 장애를 알기 위해 |
| 오류 수집, 통계 | Sentry 무료 플랜, Cloudflare Web Analytics(무료) | - |
| 코드 저장, 자동 검사 | GitHub 무료(Actions 월 2,000분 안에서) | - |

무료 구간 한도에 다가가면(예: DB 400MB, 활성 사용자 4만) 관리자 화면에 경고를 띄운다. 넘었을 때 어떻게 할지는 그때 사용자가 정한다.
- 대상 독자: 이 문서만 보고 구현 계획을 세울 개발자

표기: **[결정]** 사용자가 정한 것 / **[제안]** 작성자가 정한 것(사용자가 바꿀 수 있음)

---

## 1. 무엇을, 왜 만드나

냉장고에 있는 재료를 넣으면 지금 만들 수 있는 음식과 레시피 링크, 칼로리, 요일별 추천을 보여 주는 서비스다.
지금은 브라우저만으로 돌아가는 시제품(`index.html`, `data.js`, `shapes.js`, `app.js`)이 있다.
**[결정]** 이것을 여러 사람이 가입해서 쓰는 서비스로 **실제 출시**한다. 웹 주소로도 쓰고, 같은 코드를 감싼 앱을 앱스토어와 플레이스토어에도 낸다.

시제품에서 유지할 핵심 경험:
- 재료가 **도형**으로 냉장고 칸에 놓이는 첫 화면
- 양식, 일식, 한식, 다이어트식, 군것질 구분 선택(여러 개 가능)
- 재료가 맞는 비율로 정렬한 메뉴 결과, 없는 재료 표시, 레시피 링크
- 재료 100g당 칼로리, 음식 1인분 칼로리
- 요일별 추천(요일 주제 + 냉장고 재료 맞춤)

## 2. 목표, 비목표, 반목표

**목표 (첫 출시 v1)**
1. 회원이 어느 기기에서 들어와도 같은 냉장고를 본다.
2. 로그인하지 않아도 바로 써 볼 수 있다. 가입하면 그동안 넣은 재료가 계정으로 옮겨진다.
3. 재료 검색 결과가 0.5초 안에 나온다(음식 수천 개 기준).
4. 운영자가 코드 배포 없이 재료, 음식, 칼로리, 요일 주제를 고칠 수 있다.
5. 웹, 안드로이드 앱, iOS 앱이 같은 코드에서 나온다.

**비목표 (v1에서 하지 않음)**
- 사용자가 레시피를 올리는 커뮤니티 기능
- 사진으로 재료 인식, 영수증 인식
- 유통기한 알림, 장보기 목록
- 결제, 구독

(위 항목은 v1 구조가 막지 않게만 설계하고, 만들지는 않는다. 11장 참고)

**반목표 (기술적으로 돌아가도 실패인 것)**
- 다른 사이트의 레시피 본문이나 사진을 가져와 보여 주는 것(저작권 침해)
- 칼로리를 의학적, 정확한 값처럼 보이게 하는 것
- 가입을 강요해서 첫 화면에서 바로 써 볼 수 없게 되는 것
- 사용자 냉장고 데이터가 다른 사용자에게 보이는 것
- 무료 구간을 넘는 비용이 예고 없이 생기는 구조

## 3. 제약

| 구분 | 내용 |
|---|---|
| 비용 | 출시 초기에는 무료 구간 안에서 운영. 유료 전환 시점과 금액을 미리 정해 둔다(13장). 자동 충전, 종량 과금이 켜지는 설정은 쓰지 않는다. |
| 저작권 | 레시피는 외부 **검색 링크** 또는 **직접 쓴 레시피**만. 글꼴은 Pretendard, Black Han Sans(둘 다 OFL). 재료 그림은 직접 그린 SVG 도형(시제품의 `shapes.js`). 이모지를 아이콘으로 쓰지 않는다. |
| 영양 데이터 | 식품의약품안전처 식품영양성분 데이터베이스(공공데이터) 기반으로 바꾸고 출처를 표시한다. 시제품의 칼로리는 임시 대략값이다. |
| 개인정보 | 개인정보 보호법 준수: 개인정보 처리방침, 최소 수집(이메일, 닉네임, 소셜 로그인 식별자), 회원 탈퇴 시 데이터 삭제. 만 14세 미만 가입은 받지 않는다(가입 시 확인). |
| 앱스토어 규정 | iOS는 소셜 로그인을 제공하면 **Apple 로그인도 함께** 제공해야 한다. 앱 안에서 **계정 삭제**가 가능해야 한다. 웹 페이지를 감싸기만 한 앱은 심사에서 거절될 수 있으므로 앱다운 요소(오프라인 동작, 기기 공유 기능, 상태바와 뒤로가기 처리, 하단 탭)를 갖춘다. |
| 운영 인원 | 소규모(1~3인) 운영을 전제로, 직접 관리하는 서버가 없는 구조. |

## 4. 접근 방식

### 4.1 앱 형태 **[결정: B]**

| 안 | 내용 | 판단 |
|---|---|---|
| A. 웹 + 홈 화면 추가(PWA)만 | 코드 하나, 비용 최소 | 스토어 노출이 안 됨 |
| **B. 웹 + 같은 코드를 Capacitor로 감싼 스토어 앱** | 코드 하나로 웹과 두 스토어 | **채택.** 웹으로 먼저 내고 같은 코드로 앱 출시 |
| C. 웹과 별도로 React Native·Flutter 앱 | 가장 앱다운 느낌 | 코드 두 벌, 첫 출시엔 과함 |

### 4.2 서버 **[결정: A]**

| 안 | 판단 |
|---|---|
| **A. Supabase (PostgreSQL + 로그인 + 저장소)** | **채택.** 재료 맞춤 검색을 SQL 함수 하나로 처리, 무료로 시작, 데이터는 일반 PostgreSQL이라 옮길 수 있음 |
| B. Firebase | 맞춤 검색이 불편하고 읽기 횟수 과금이라 비용 예측이 어려움 |
| C. 직접 서버 운영 | 보안, 백업, 장애 대응 부담 |

### 4.3 화면 기술 **[제안]**
- **React 19 + TypeScript + Vite**(단일 페이지 앱). Capacitor는 정적 빌드 결과물을 감싸므로 서버 렌더링이 필요한 Next.js보다 Vite 쪽이 단순하다.
- 라우팅: React Router
- 서버 데이터: TanStack Query(캐시, 재시도, 오프라인 대기)
- 화면 상태(선택한 구분, 탭 등): Zustand
- 스타일: 시제품 CSS를 CSS Modules로 옮김(디자인 토큰은 CSS 변수 유지)
- 검색 노출(SEO)이 필요한 공개 페이지(음식 상세)는 빌드 때 미리 HTML을 만들어 둔다(프리렌더). v1에서는 음식 목록이 수백 개 수준이라 빌드 시간 문제 없음.

## 5. 전체 구조

```
 사용자
  ├─ 웹 브라우저 ──────────────┐
  ├─ 안드로이드 앱(Capacitor) ─┤   같은 React 빌드 결과물
  └─ iOS 앱(Capacitor) ────────┘
                │ HTTPS
                ▼
   ┌──────────────────────────── Supabase ────────────────────────────┐
   │ Auth: 카카오, 구글, Apple, 이메일 링크 로그인                      │
   │ PostgreSQL                                                        │
   │   ├─ 카탈로그(누구나 읽기): 재료, 음식, 음식-재료, 구분, 요일 주제 │
   │   ├─ 사용자 데이터(본인만): 프로필, 냉장고, 즐겨찾기, 주간 추천    │
   │   └─ SQL 함수: match_dishes(), weekly_plan()                      │
   │ Row Level Security로 권한 강제                                    │
   │ Edge Function: 계정 삭제, (나중) 알림                             │
   └───────────────────────────────────────────────────────────────────┘
                ▲
   운영자 ──── 관리자 화면(/admin, 같은 앱 안, admin 권한만)

 웹 호스팅: Cloudflare Pages(정적 파일 + 프리렌더 페이지)
 오류 수집: Sentry(무료 구간)
```

원칙:
- **카탈로그는 앱에 내장 + 서버에서 갱신.** 재료와 음식 목록은 자주 바뀌지 않으므로 앱 시작 시 버전을 확인하고, 바뀌었을 때만 내려받아 기기에 캐시한다. 덕분에 오프라인에서도 냉장고 화면과 검색이 동작한다.
- **검색은 서버 함수가 기준, 오프라인일 때는 같은 규칙의 기기 내 계산으로 대체.** 두 구현이 같은 결과를 내는지 테스트로 묶는다(10장).

## 6. 기능 범위

### v1 (출시)
| 영역 | 기능 |
|---|---|
| 냉장고 | 재료 넣기/빼기(도형 타일, 이름 입력과 자동완성, 별칭: "계란"→달걀, "쪽파"→대파 등), 칸별 표시, 비우기 |
| 직접 입력 재료 | 목록에 없는 재료는 반찬통 모양으로 보관. 검색에는 이름이 정확히 같은 경우만 반영. 운영자가 많이 입력된 이름을 보고 정식 재료로 추가할 수 있게 집계 |
| 검색 | 구분 여러 개 선택, 맞는 비율 순 정렬, 없는 재료 표시, 칼로리, 레시피 링크(만개의레시피, 유튜브, 네이버 검색) |
| 음식 상세 | 재료 목록(있음/없음), 1인분 칼로리, 링크, 직접 쓴 간단 조리 순서(있을 때만) |
| 요일별 추천 | 요일 주제(운영자가 수정 가능) + 냉장고 맞춤. "다른 메뉴" 선택이 계정에 저장되어 다른 기기에서도 같은 주간표 |
| 즐겨찾기 | 음식 저장, 목록 보기 |
| 계정 | 비회원 사용, 소셜 로그인, 닉네임 변경, 로그아웃, **계정 삭제** |
| 정책 | 이용약관, 개인정보 처리방침, 영양 정보 출처와 "대략값" 안내 |
| 관리자 | 재료, 별칭, 음식, 음식-재료, 링크, 요일 주제 편집. 직접 입력 재료 집계 보기 |

### v1.1 이후 후보 (구조만 대비)
유통기한 입력과 알림, 장보기 목록(없는 재료 → 목록), 사진으로 재료 추가, 사용자 레시피 등록, 광고나 구독.

## 7. 화면 구조

| 주소 | 화면 | 로그인 필요 |
|---|---|---|
| `/` | 냉장고 + 재료 고르기 + 구분 선택 + 검색 버튼 + 이번 주 추천(요약) | 아니오 |
| `/results?cats=korean,diet` | 검색 결과 | 아니오 |
| `/dish/:slug` | 음식 상세(프리렌더 공개 페이지) | 아니오 |
| `/week` | 요일별 추천 전체 | 아니오 |
| `/favorites` | 즐겨찾기 | 예 |
| `/login` | 로그인 | - |
| `/me` | 내 정보, 로그아웃, 계정 삭제 | 예 |
| `/terms`, `/privacy`, `/sources` | 약관, 처리방침, 데이터 출처 | 아니오 |
| `/admin/*` | 관리자 | admin만 |

휴대폰 하단 탭: **냉장고 / 이번 주 / 즐겨찾기 / 내 정보**. PC는 시제품처럼 냉장고와 재료 고르기를 나란히 둔다.

주요 흐름:
```
첫 방문 → 냉장고에 재료 넣기(기기에 저장) → 구분 선택 → 검색 → 결과 → 레시피 링크
                                              └→ 즐겨찾기 누름 → 로그인 요청
                                                     → 로그인 → 기기 냉장고를 계정에 합침 → 즐겨찾기 저장
```

## 8. 데이터 구조 (PostgreSQL)

### 8.1 카탈로그 (모든 사용자 읽기, admin만 쓰기)

```sql
ingredient_groups (id text pk, name text, sort int)               -- veg, meat, dairy ...
ingredients (
  id uuid pk, name text unique, group_id text fk,
  shape text,                -- 'circle','leaf'... 도형 종류(shapes.ts와 같은 목록)
  color text,                -- '#E63946'
  kcal_per_100g numeric,     -- 식약처 DB 기준
  nutrition_source text,     -- 식약처 식품코드 등 출처
  is_staple bool default false,   -- 소금, 간장 같은 기본 양념(검색 계산에서 제외)
  is_active bool default true, sort int, updated_at timestamptz
)
ingredient_aliases (alias text pk, ingredient_id uuid fk)          -- 계란 → 달걀
categories (id text pk, name text, sort int)                        -- western, japanese, korean, diet, snack
dishes (
  id uuid pk, slug text unique, name text, category_id text fk,
  kcal_per_serving int, kcal_note text,     -- '밥 제외' 등
  steps jsonb null,                          -- 직접 쓴 조리 순서(선택)
  is_active bool, updated_at timestamptz
)
dish_ingredients (dish_id fk, ingredient_id fk, is_key bool default true, primary key(dish_id, ingredient_id))
  -- is_key=false: 있으면 좋은 재료(맞춤 비율 계산에서 제외, 화면에는 표시)
dish_links (id, dish_id fk, provider text, url text, sort int)
  -- provider: '10000recipe','youtube','naver' 는 이름으로 검색 주소를 만들고, 'custom'만 url 저장
day_themes (weekday smallint pk, name text, theme text, category_ids text[], max_kcal int null)
catalog_meta (id int pk default 1, version int)   -- 카탈로그가 바뀔 때마다 +1 (트리거)
```

한 음식은 구분 하나에 속한다 **[제안]**. 여러 구분에 걸치는 음식이 많아지면 `dish_categories` 연결 표로 바꾼다.

### 8.2 사용자 데이터 (본인만 읽기/쓰기)

```sql
profiles (id uuid pk = auth.users.id, nickname text, role text default 'user', created_at)
fridge_items (
  user_id uuid fk, id uuid pk,
  ingredient_id uuid null,     -- 목록에 있는 재료
  custom_name text null,       -- 직접 입력 재료 (둘 중 하나만 값)
  added_at timestamptz,
  unique(user_id, ingredient_id), unique(user_id, custom_name)
)
favorites (user_id, dish_id, created_at, primary key(user_id, dish_id))
weekly_picks (user_id, week_start date, weekday smallint, dish_id uuid, primary key(user_id, week_start, weekday))
  -- '다른 메뉴'로 고른 결과만 저장. 저장이 없으면 자동 추천을 보여 줌
custom_ingredient_stats (name text pk, count int)  -- 이름만 집계(누가 넣었는지 없음), 운영자 참고용
```

v1.1 대비: `fridge_items`에 `expires_on date null`, `quantity text null` 칸을 지금 만들어 두고 화면에서는 쓰지 않는다.

### 8.3 권한 (Row Level Security)
- 카탈로그 표: `select`는 모두 허용, `insert/update/delete`는 `profiles.role = 'admin'`만.
- 사용자 표: 모든 동작이 `user_id = auth.uid()` 일 때만.
- `profiles.role`은 사용자가 스스로 바꿀 수 없다(업데이트 정책에서 role 열 제외).
- 관리자 지정은 Supabase 대시보드에서만.

## 9. 검색 규칙

`match_dishes(ingredient_ids uuid[], category_ids text[], lim int, off int)` SQL 함수 하나로 처리한다.

1. 대상: `is_active` 음식 중 고른 구분에 속한 것.
2. 각 음식의 **핵심 재료**(`is_key=true`, `is_staple=false`)만 센다.
3. `맞은 수 = 핵심 재료 중 냉장고에 있는 수`, `비율 = 맞은 수 / 핵심 재료 수`.
4. 맞은 수가 1 이상인 음식만 결과에 넣는다.
5. 정렬: 비율 높은 순 → 없는 재료 수 적은 순 → 맞은 수 많은 순 → 이름순(결과가 매번 같게).
6. 결과에는 음식 정보, 맞은 재료 id 목록, 없는 재료 id 목록, 칼로리를 담아 한 번에 돌려준다.
7. 비회원은 기기에 있는 재료 id를 인자로 넘기고, 회원도 같은 방식(서버가 냉장고를 다시 읽지 않음, 화면에 보이는 냉장고가 기준).

직접 입력 재료는 이름이 정식 재료나 별칭과 같으면 넣을 때 정식 재료로 바꿔 저장한다. 다르면 검색에 쓰이지 않는다.

## 10. 요일별 추천 규칙

`weekly_plan(ingredient_ids uuid[], week_start date, seed text)` 또는 같은 규칙의 기기 내 계산.

1. 월요일부터 일요일 순서로 처리한다. `day_themes`의 구분과 칼로리 상한으로 후보를 고른다.
2. 후보를 9장의 비율 순으로 정렬하고, 비율이 같으면 `hash(seed + 요일 + 음식 id)` 순으로 섞는다. `seed`는 회원이면 user id + week_start, 비회원이면 기기 id + week_start(사람마다, 주마다 다르게 보이게).
3. 앞 요일에 이미 고른 음식은 제외한다.
4. `weekly_picks`에 저장된 요일은 저장된 음식을 쓴다.
5. "다른 메뉴"를 누르면 후보 목록의 다음 음식으로 바꾸고 `weekly_picks`에 저장한다(비회원은 기기에 저장).
6. 주의 시작은 한국 시간 월요일 0시다. 오늘 표시도 한국 시간 기준이다(기기 시간대가 달라도).

검색(9장)과 추천(10장)은 서버 SQL과 기기 내 TypeScript 두 곳에 같은 규칙이 있다. **같은 입력에 같은 결과**가 나오는지 확인하는 테스트 묶음(고정 카탈로그 + 입력 20가지)을 두 구현에 모두 돌린다.

## 11. 로그인과 계정 **[제안]**

- 로그인 수단: **카카오, 구글, Apple, 이메일 링크**. 카카오는 국내 사용자 비중 때문에, Apple은 iOS 규정 때문에 필수.
- 비회원: 냉장고, 구분, 주간 선택을 기기에 저장(웹은 IndexedDB, 앱은 Capacitor Preferences).
- 가입 시 합치기: 기기 냉장고의 재료를 계정 냉장고에 **더한다**(같은 재료는 하나로). 합친 뒤 기기 저장분을 비운다. 즐겨찾기와 주간 선택도 같은 방식.
- 로그인 상태에서 로그아웃하면 기기 냉장고는 비운 상태로 시작한다(다른 사람이 같은 기기를 쓸 수 있으므로).
- 계정 삭제: `/me`에서 확인 문구 입력 후 Edge Function이 `auth.users` 삭제 → 연결된 사용자 데이터가 함께 삭제(외래키 cascade). 앱 안에서 바로 가능해야 함(스토어 규정).
- 앱의 소셜 로그인 복귀: 커스텀 주소(`mukpick://auth-callback`)와 유니버설 링크/앱 링크를 둘 다 설정.

## 12. 화면 코드 구조 **[제안]**

```
mukpick/
├─ apps/web/                       # React 앱 (웹과 Capacitor가 같이 씀)
│  ├─ src/
│  │  ├─ app/                      # 라우터, 레이아웃, 하단 탭, 오류 경계
│  │  ├─ features/
│  │  │  ├─ fridge/                # 냉장고, 재료 타일, 입력, 자동완성
│  │  │  ├─ search/                # 구분 선택, 결과 목록, 음식 행
│  │  │  ├─ dish/                  # 음식 상세
│  │  │  ├─ week/                  # 요일별 추천
│  │  │  ├─ favorites/
│  │  │  ├─ account/               # 로그인, 내 정보, 계정 삭제
│  │  │  └─ admin/                 # 관리자 화면 (lazy load, admin만)
│  │  ├─ domain/                   # 화면과 무관한 규칙 (순수 함수, 테스트 대상)
│  │  │  ├─ match.ts               # 9장 검색 규칙 (오프라인용)
│  │  │  ├─ weekly.ts              # 10장 추천 규칙
│  │  │  ├─ aliases.ts             # 별칭 정규화
│  │  │  └─ week.ts                # 한국 시간 기준 주 계산
│  │  ├─ data/
│  │  │  ├─ supabase.ts            # 클라이언트 생성
│  │  │  ├─ catalog.ts             # 카탈로그 버전 확인, 캐시
│  │  │  ├─ fridgeRepo.ts          # 회원이면 서버, 비회원이면 기기 저장 (같은 인터페이스)
│  │  │  └─ types.gen.ts           # supabase gen types 로 생성
│  │  ├─ ui/                       # 버튼, 칩, 토스트 같은 공통 부품
│  │  ├─ shapes/                   # 시제품 shapes.js → shapes.tsx
│  │  ├─ platform/                 # 웹/앱 차이 (공유, 저장소, 상태바, 딥링크)
│  │  └─ styles/                   # 디자인 토큰(CSS 변수), 글꼴
│  ├─ public/                      # 아이콘, manifest, 글꼴 파일(직접 호스팅)
│  ├─ capacitor.config.ts
│  ├─ android/  ios/               # Capacitor가 만든 네이티브 프로젝트
│  └─ tests/                       # Playwright 화면 테스트
├─ supabase/
│  ├─ migrations/                  # 표, 권한, 함수 (SQL, 순서대로)
│  ├─ seed/                        # 시제품 data.js → 초기 카탈로그 SQL
│  ├─ functions/delete-account/    # Edge Function
│  └─ tests/                       # SQL 함수 테스트 (pgTAP)
├─ shared/fixtures/                # 9·10장 공통 테스트 입력과 기대 결과(JSON)
├─ scripts/                        # 식약처 데이터 가져오기, 카탈로그 검사
└─ docs/
```

규칙:
- `features/`는 서로 직접 가져오지 않는다. 공통은 `domain/`, `data/`, `ui/`로.
- `domain/`은 React와 Supabase를 모른다(순수 TypeScript). 그래서 단위 테스트와 서버 결과 비교가 쉽다.
- 웹과 앱의 차이는 `platform/` 한 곳에서만 처리한다.

## 13. 배포, 환경, 비용

| 환경 | 용도 | 구성 |
|---|---|---|
| local | 개발 | Supabase CLI로 로컬 DB, Vite 개발 서버 |
| staging | 출시 전 확인 | Supabase 무료 프로젝트 1, Cloudflare Pages 미리보기 주소 |
| production | 실제 서비스 | Supabase 프로젝트 1, Cloudflare Pages + 자체 도메인 |

- GitHub Actions: 끌어오기 요청마다 타입 검사, 단위 테스트, SQL 테스트, Playwright. main에 합치면 staging 자동 배포, 태그를 달면 production 배포와 DB 이전(migration) 적용.
- 앱 빌드: 같은 웹 빌드 → `npx cap sync` → 안드로이드(Android Studio), iOS(Xcode, Mac 필요). 웹 수정만으로 끝나는 변경도 앱은 스토어 심사를 거쳐야 반영된다는 점을 일정에 반영.

예상 비용(2026년 기준, 출시 전에 다시 확인):

| 항목 | 초기 | 사용자가 늘면 |
|---|---|---|
| Supabase | 무료 (DB 500MB, 월 활성 사용자 5만) | Pro 월 25달러 |
| Cloudflare Pages | 무료 | 무료 범위가 넓음 |
| 도메인 | 연 2~3만 원 | 같음 |
| Apple 개발자 | 연 99달러 | 같음 |
| Google Play 개발자 | 1회 25달러 | - |
| Sentry | 무료 구간 | 필요 시 유료 |

**주의: Supabase 무료 프로젝트는 일주일 동안 사용이 없으면 일시 정지된다.** 출시 후에는 Pro로 올리거나, 정지 전에 알림을 받도록 설정한다. Pro 전환은 사용자 결정 사항.

## 14. 품질

- 테스트: `domain/`은 Vitest 단위 테스트, SQL 함수는 pgTAP, 9·10장 결과 일치 테스트, 주요 흐름(재료 넣기 → 검색 → 링크, 로그인 → 합치기, 계정 삭제)은 Playwright.
- 접근성: 키보드 조작, 화면 읽기 프로그램용 이름(도형에 재료 이름), 색 대비 4.5:1, 움직임 줄이기 설정 존중.
- 성능 목표: 첫 화면 2초 안(4G 휴대폰), 검색 0.5초 안. 카탈로그 캐시로 두 번째 방문부터는 즉시.
- 오류 수집: Sentry(개인정보 제외 설정).
- 이용 통계: 쿠키 없는 방식(예: Cloudflare Web Analytics) **[제안]**. 광고 추적 도구는 넣지 않는다.

## 15. 시제품에서 옮기기

| 시제품 | 새 위치 |
|---|---|
| `data.js`의 INGREDIENTS, DISHES, KCAL 값 | `supabase/seed/*.sql` (한 번 변환하는 스크립트) |
| `DAY_PLAN` | `day_themes` 표 |
| `shapes.js` | `src/shapes/Shape.tsx` |
| `styles.css` | `src/styles/tokens.css` + 기능별 CSS Modules |
| `app.js`의 검색, 추천 로직 | `src/domain/match.ts`, `weekly.ts` + SQL 함수 |
| localStorage 저장 | `data/fridgeRepo.ts`(비회원 경로) |

칼로리는 식약처 데이터로 다시 맞춘다. 음식 1인분 칼로리는 공식 표준이 없는 경우가 많으므로, 식약처 DB에 같은 음식이 있으면 그 값을, 없으면 재료 기준 계산값을 쓰고 화면에 "대략값"으로 표시한다.

## 16. 단계

| 단계 | 내용 | 끝났다고 보는 기준 |
|---|---|---|
| 1. 기반 | 저장소 구조, Vite+React, Supabase 표·권한·함수, 시제품 데이터 이전 | 로컬에서 시제품과 같은 화면과 검색 결과 |
| 2. 계정 | 로그인 4종, 비회원 → 회원 합치기, 즐겨찾기, 계정 삭제 | Playwright 흐름 테스트 통과 |
| 3. 운영 | 관리자 화면, 식약처 칼로리 반영, 약관·처리방침·출처 페이지 | 운영자가 음식 하나를 추가해 바로 검색에 나옴 |
| 4. 웹 출시 | 도메인, production, 오류 수집, 통계 | 실제 주소로 공개 |
| 5. 앱 출시 | Capacitor, 딥링크, 아이콘·스플래시, 스토어 등록 | 두 스토어 심사 통과 |

## 17. 사용자가 정해야 할 것

1. 서비스 이름 "먹픽"을 그대로 쓸지. 출시 전에 상표 검색(KIPRIS, 무료)을 권장.
2. 수익 모델(광고, 구독, 없음). v1에는 넣지 않지만 광고를 넣을 계획이면 개인정보 처리방침과 화면 자리가 달라진다.
3. (무료 조건으로 정리됨) Supabase Pro 전환, 스토어 출시, Mac 필요 여부는 0장에 따라 보류.

## 18. 구현자에게 맡기는 것

- 컴포넌트 세부 분할, CSS 세부 값, 테스트 파일 배치
- 별칭 초기 목록(자주 쓰는 표현 위주로 50개 안팎)
- 카탈로그 캐시 저장 방식의 세부(IndexedDB 라이브러리 선택)
- 관리자 화면의 표 편집 UI 형태
