// vite build 뒤에 검색 노출용 공개 페이지(음식별, 재료별)와 sitemap.xml, rss.xml(네이버 RSS 제출용) 을 만든다.
// 실행: tsx scripts/prerender.ts <dist 폴더>
//
// 페이지마다 제목·설명뿐 아니라 본문(재료, 만드는 순서, 메뉴 목록)도 HTML 에 넣는다.
// 자바스크립트를 돌리지 않는 검색엔진도 내용을 읽게 하려는 것이고, 앱이 뜨면 같은 내용의 화면으로 바뀐다.
// 파일은 dish/<이름>.html 로 쓴다. Cloudflare Pages 가 /dish/<이름> 주소에서 바로 내주므로
// (<이름>/index.html 로 쓰면 끝에 '/' 를 붙인 주소로 한 번 넘긴다) 대표 주소와 공유되는 주소가 같아진다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { categoryCollection, collectionPath, collections, type Collection } from '../apps/web/src/domain/collections';
import { planPath, weekPlans, type WeekPlan } from '../apps/web/src/domain/plans';
import { COUPANG_NOTICE, normalizeBuyUrl } from '../apps/web/src/domain/buyLink';
import { FRIDGE_TYPES, TEST_PATH, testTypePath, type FridgeType } from '../apps/web/src/domain/fridgeType';
import { MAX_TRIES, OPTION_COUNT, QUIZ_PATH } from '../apps/web/src/domain/quiz';
import { MAX_OPTIONS, MIN_OPTIONS, VOTE_PATH } from '../apps/web/src/domain/poll';
import { ingredientByName, josa, SWAP_PATH, swapDesc, swapDishes, swapPath, SWAPS, swapTitle, swapWord, type Swap } from '../apps/web/src/domain/swaps';
import type { Catalog, Dish, Ingredient } from '../apps/web/src/domain/types';
import { OG_H, OG_W, writeOgImages, type OgCard } from './og';
import {
  relatedWithPages, WITH_INDEX_PATH, withIndex, withPages, withPagesForDish, withParticle, withPath, withTitle, type WithPage,
} from '../apps/web/src/domain/withPages';

export const SITE_ORIGIN = 'https://mukpick-1n0.pages.dev';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// 구조화 데이터 안의 '<' 는 \u003c 로 바꿔 </script> 로 끊기지 않게 한다
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export const dishPath = (d: Dish) => `/dish/${encodeURIComponent(d.slug)}`;
export const dishUrl = (d: Dish) => `${SITE_ORIGIN}${dishPath(d)}`;
export const withUrl = (p: WithPage) => `${SITE_ORIGIN}${withPath(p.slug)}`;
export const listUrl = (c: Collection) => `${SITE_ORIGIN}${collectionPath(c.slug)}`;
export const TODAY_URL = `${SITE_ORIGIN}/today`;
export const CUP_URL = `${SITE_ORIGIN}/cup`;
export const SHOPPING_URL = `${SITE_ORIGIN}/shopping`;
export const WITH_INDEX_URL = `${SITE_ORIGIN}${WITH_INDEX_PATH}`;
export const SHARE_URL = `${SITE_ORIGIN}/share`;
export const ERRAND_URL = `${SITE_ORIGIN}/errand`;
export const TEST_URL = `${SITE_ORIGIN}${TEST_PATH}`;
export const QUIZ_URL = `${SITE_ORIGIN}${QUIZ_PATH}`;
export const VOTE_URL = `${SITE_ORIGIN}${VOTE_PATH}`;
export const SWAP_URL = `${SITE_ORIGIN}${SWAP_PATH}`;
export const swapUrl = (x: Swap) => `${SITE_ORIGIN}${swapPath(x.slug)}`;
export const testTypeUrl = (t: FridgeType) => `${SITE_ORIGIN}${testTypePath(t.slug)}`;
export const planUrl = (p: WeekPlan) => `${SITE_ORIGIN}${planPath(p.slug)}`;

const ROOT = '<div id="root"></div>';

// 검색 결과·탭에 나오는 제목은 사람들이 치는 말("두부 요리", "김치찌개 만드는 법")에 맞춘다.
// 화면의 큰 제목(h1)과 링크 글은 그대로 둔다. '달걀' 은 '계란' 으로 더 많이 찾으므로 제목에서만 바꾼다
const SEARCH_WORD: Record<string, string> = { 달걀: '계란' };
const searchWord = (name: string) => SEARCH_WORD[name] ?? name;
export const dishSearchTitle = (d: Dish) => `${d.name} 레시피 · 만드는 법과 칼로리 | 먹픽`;
export const withSearchTitle = (p: WithPage) =>
  `${p.ingredients.map((i) => searchWord(i.name)).join(' ')} 요리 ${p.dishes.length}가지 · 간단 레시피 모음 | 먹픽`;
export const listSearchTitle = (c: Collection) => `${c.title} · 레시피와 칼로리 | 먹픽`;
// "다이어트 식단 일주일", "자취 일주일 식단" 처럼 찾는 말에 맞춘다
export const planSearchTitle = (p: WeekPlan) => `${p.name}표 · 7일 저녁 메뉴와 장보기 목록 | 먹픽`;

// 공유 미리보기 그림(scripts/og.ts 가 dist/og/… 에 만든다). 주소는 경로 조각마다 인코딩한다
export const ogUrl = (file: string) => `${SITE_ORIGIN}/${file.split('/').map(encodeURIComponent).join('/')}`;
export const ogDishFile = (d: Dish) => `og/dish/${d.slug}.png`;
export const ogWithFile = (p: WithPage) => `og/with/${p.slug}.png`;
export const ogListFile = (x: Collection) => `og/list/${x.slug}.png`;
export const ogPlanFile = (x: WeekPlan) => `og/plan/${x.slug}.png`;
export const ogTestFile = (t: FridgeType) => `og/test/${t.slug}.png`;
export const ogSwapFile = (x: Swap) => `og/swap/${x.slug}.png`;
export const OG_STATIC = {
  home: 'og/home.png', today: 'og/today.png', cup: 'og/cup.png', shopping: 'og/shopping.png', with: 'og/with.png', share: 'og/share.png',
  test: 'og/test.png', quiz: 'og/quiz.png', vote: 'og/vote.png', swap: 'og/swap.png',
} as const;

interface PageParts {
  title: string; desc: string; url: string; type: 'article' | 'website'; body: string; data: unknown;
  /** 미리보기 그림 파일(dist 기준, 예: og/dish/김치찌개.png) */
  image: string;
  /** 검색 결과에 싣지 않을 페이지(주소마다 내용이 달라지는 공유 카드 등) */
  noindex?: boolean;
}

function renderPage(template: string, p: PageParts): string {
  if (!template.includes(ROOT)) throw new Error(`index.html 에 ${ROOT} 가 없어 본문을 넣을 수 없습니다`);
  const title = esc(p.title);
  const desc = esc(p.desc);
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:type" content="${p.type}" />`,
    `<meta property="og:url" content="${p.url}" />`,
    `<meta property="og:image" content="${esc(ogUrl(p.image))}" />`,
    `<meta property="og:image:width" content="${OG_W}" />`,
    `<meta property="og:image:height" content="${OG_H}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:image" content="${esc(ogUrl(p.image))}" />`,
    `<link rel="canonical" href="${p.url}" />`,
    ...(p.noindex ? ['<meta name="robots" content="noindex" />'] : []),
    jsonLd(p.data),
  ].join('\n    ');
  const shell = `<div id="root"><header><a href="/">먹픽</a> 냉장고에 있는 걸로 뭐 해 먹지?</header><main>${p.body}</main></div>`;
  // 사이트 공통 설명은 빼고 페이지 설명 하나만 남긴다(둘이면 검색엔진이 공통 설명을 쓸 수 있다).
  // 바꿔 넣는 글에 '$' 가 있어도 그대로 들어가도록 함수로 넘긴다
  // 첫 화면 전용 묶음(대표 주소·공유 제목·사이트 구조화 데이터)도 빼야 페이지마다 자기 주소 하나만 남는다
  return template
    .replace(/[ \t]*<!-- home-head:[\s\S]*?<!-- \/home-head -->\r?\n?/, '')
    .replace(/[ \t]*<meta name="description"[^>]*>\r?\n?/, '')
    .replace(/<title>[\s\S]*?<\/title>/, () => head)
    .replace(ROOT, () => shell);
}

// 쿠팡 파트너스 링크. 화면(BuyLink)과 같이 광고 링크로 알리고(sponsored), 링크가 있는 페이지에는 고지를 붙인다
const buyHref = (i: Ingredient | undefined) => {
  const url = i?.buyUrl ? normalizeBuyUrl(i.buyUrl) : null;
  return url && url !== 'invalid' ? url : null;
};
const buyLink = (url: string) => `<a href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer">쿠팡에서 보기</a>`;
const withBuy = (i: Ingredient) => { const url = buyHref(i); return url ? `${esc(i.name)} ${buyLink(url)}` : esc(i.name); };
const NOTICE = `<p>${esc(COUPANG_NOTICE)}</p>`;
// 메뉴 밀키트 링크(있을 때만)
const kitHref = (d: Dish) => {
  const url = d.kitUrl ? normalizeBuyUrl(d.kitUrl) : null;
  return url && url !== 'invalid' ? url : null;
};
const kitLine = (d: Dish) => { const url = kitHref(d); return url ? `<p>밀키트로 한 번에: <a href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer">${esc(d.name)} 밀키트 보기</a></p>` : ''; };

const list = (tag: 'ul' | 'ol', items: string[]) => `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
const kcalLine = (d: Dish) => `1인분 약 ${d.kcalPerServing}kcal${d.kcalNote ? `, ${d.kcalNote}` : ''}`;

function dishDesc(dish: Dish, c: Catalog): string {
  const nameOf = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const key = dish.keyIngredientIds.map((id) => nameOf.get(id)).filter((n): n is string => !!n);
  return `${dish.name} 1인분 약 ${dish.kcalPerServing}kcal. 필요한 재료: ${key.join(', ')}.`;
}

const listDesc = (col: Collection) =>
  `${col.title}: ${col.dishes.slice(0, 5).map((d) => d.name).join(', ')}${col.dishes.length > 5 ? ' 등' : ''}. 재료와 1인분 칼로리를 함께 볼 수 있어요.`;

export function renderDishHtml(template: string, dish: Dish, c: Catalog): string {
  const byId = new Map(c.ingredients.map((i) => [i.id, i]));
  const ings = [...dish.keyIngredientIds, ...dish.optionalIngredientIds].map((id) => byId.get(id)).filter((i): i is Ingredient => !!i);
  const all = ings.map((i) => i.name);
  const catName = c.categories.find((x) => x.id === dish.categoryId)?.name ?? '';
  const steps = dish.steps ?? [];
  const amounts = dish.amounts ?? [];
  const more = withPagesForDish(c, dish);
  const cats = categoryCollection(c, dish.categoryId);
  const desc = dishDesc(dish, c);

  const body = [
    '<article>',
    catName && `<p>${cats ? `<a href="${collectionPath(cats.slug)}">${esc(catName)}</a>` : esc(catName)}</p>`,
    `<h1>${esc(dish.name)}</h1>`,
    `<p>${esc(kcalLine(dish))}</p>`,
    '<h2>재료</h2>',
    list('ul', ings.map(withBuy)),
    kitLine(dish),
    (ings.some((i) => buyHref(i)) || kitHref(dish)) && NOTICE,
    amounts.length > 0 && `<h2>재료 분량 (2인분)</h2>${list('ul', amounts.map(esc))}`,
    steps.length > 0 && `<h2>만드는 순서${amounts.length ? ' (2인분 기준)' : ''}</h2>${list('ol', steps.map(esc))}`,
    more.length > 0 && `<h2>같은 재료로 만드는 다른 메뉴</h2>${list('ul', more.map((p) =>
      `<a href="${withPath(p.slug)}">${esc(`${p.slug}${withParticle(p.slug)} 만드는 요리 ${p.dishes.length}가지`)}</a>`))}`,
    '<p><a href="/">내 냉장고 재료로 찾기</a></p>',
    '</article>',
  ].filter(Boolean).join('');

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: dish.name,
    description: desc,
    url: dishUrl(dish),
    image: [ogUrl(ogDishFile(dish))],
    author: { '@type': 'Organization', name: '먹픽' },
    ...(catName ? { recipeCategory: catName } : {}),
    // 분량이 있으면 2인분 분량과 2인분 기준 순서를 싣는다. 칼로리는 그대로 1인분
    recipeYield: amounts.length ? '2인분' : '1인분',
    recipeIngredient: amounts.length ? amounts : all,
    nutrition: { '@type': 'NutritionInformation', calories: `${dish.kcalPerServing} kcal`, servingSize: '1인분' },
    ...(steps.length ? { recipeInstructions: steps.map((text) => ({ '@type': 'HowToStep', text })) } : {}),
  };

  return renderPage(template, { title: dishSearchTitle(dish), desc, url: dishUrl(dish), type: 'article', body, data, image: ogDishFile(dish) });
}

export function renderWithHtml(template: string, page: WithPage, c: Catalog): string {
  const byId = new Map(c.ingredients.map((i) => [i.id, i]));
  const own = new Set(page.ingredients.map((i) => i.id));
  let anyBuy = false;
  const catName = (id: string) => c.categories.find((x) => x.id === id)?.name ?? '';
  const names = page.ingredients.map((i) => i.name);
  const title = withTitle(page);
  const shown = page.dishes.slice(0, 5).map((d) => d.name).join(', ');
  const desc = `${names.join(', ')}${withParticle(names[names.length - 1])} 만들 수 있는 메뉴 ${page.dishes.length}가지: ${shown}${page.dishes.length > 5 ? ' 등' : ''}. 더 필요한 재료와 1인분 칼로리를 함께 볼 수 있어요.`;
  const related = relatedWithPages(c, page);
  const ownBuy = page.ingredients.map((i) => ({ i, url: buyHref(i) })).filter((x): x is { i: Ingredient; url: string } => !!x.url);

  const body = [
    '<article>',
    `<h1>${esc(title)}</h1>`,
    '<p>더 필요한 재료와 1인분 칼로리를 함께 정리했어요. 메뉴를 누르면 만드는 순서를 볼 수 있어요.</p>',
    list('ol', page.dishes.map((d) => {
      const others = d.keyIngredientIds.filter((id) => !own.has(id)).map((id) => byId.get(id)).filter((i): i is Ingredient => !!i);
      if (others.some((i) => buyHref(i))) anyBuy = true;
      return `<h2><a href="${dishPath(d)}">${esc(d.name)}</a></h2>`
        + `<p>${esc([catName(d.categoryId), kcalLine(d)].filter(Boolean).join(', '))}</p>`
        + `<p>${others.length ? `더 필요한 재료: ${others.map(withBuy).join(', ')}` : '다른 재료 없이 만들 수 있어요'}</p>`;
    })),
    ...ownBuy.map(({ i, url }) => `<p>냉장고에 ${esc(i.name)} 없나요? <a href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer">쿠팡에서 ${esc(i.name)} 보기</a></p>`),
    (anyBuy || ownBuy.length > 0) && NOTICE,
    related.length > 0 && `<h2>${page.ingredients.length === 1 ? '다른 재료와 함께' : '재료 하나씩 보기'}</h2>${list('ul', related.map((p) =>
      `<a href="${withPath(p.slug)}">${esc(withTitle(p))}</a>`))}`,
    `<p><a href="${WITH_INDEX_PATH}">다른 재료 모두 보기</a></p>`,
    '<p><a href="/">내 냉장고 재료로 찾기</a></p>',
    '</article>',
  ].filter(Boolean).join('');

  return renderPage(template, { title: withSearchTitle(page), desc, url: withUrl(page), type: 'website', body, data: itemList(title, page.dishes), image: ogWithFile(page) });
}

const itemList = (name: string, dishes: Dish[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  numberOfItems: dishes.length,
  itemListElement: dishes.map((d, n) => ({ '@type': 'ListItem', position: n + 1, name: d.name, url: dishUrl(d) })),
});
const listLinks = (lists: Collection[]) => list('ul', lists.map((x) => `<a href="${collectionPath(x.slug)}">${esc(x.title)}</a>`));

/** 조건별 메뉴 모음(/list/한식, /list/300kcal-이하 …) */
export function renderListHtml(template: string, col: Collection, c: Catalog): string {
  const nameOf = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const catName = (id: string) => c.categories.find((x) => x.id === id)?.name ?? '';
  const desc = listDesc(col);
  const body = [
    '<article>',
    `<h1>${esc(col.title)}</h1>`,
    `<p>${esc(col.lead)}</p>`,
    list('ol', col.dishes.map((d) => `<h2><a href="${dishPath(d)}">${esc(d.name)}</a></h2>`
      + `<p>${esc([catName(d.categoryId), kcalLine(d)].filter(Boolean).join(', '))}</p>`
      + `<p>${esc(`재료: ${d.keyIngredientIds.map((id) => nameOf.get(id)).filter(Boolean).join(', ')}`)}</p>`)),
    '<h2>다른 모음</h2>',
    listLinks(collections(c).filter((x) => x.slug !== col.slug)),
    '<p><a href="/today">오늘 뭐 먹지?</a> <a href="/">냉장고 재료로 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, { title: listSearchTitle(col), desc, url: listUrl(col), type: 'website', body, data: itemList(col.title, col.dishes), image: ogListFile(col) });
}

const planLinks = (plans: WeekPlan[]) => list('ul', plans.map((x) => `<a href="${planPath(x.slug)}">${esc(x.name)}</a>`));

/** 일주일 식단(/plan/다이어트-일주일-식단 …): 요일별 메뉴, 칼로리 합계, 장보기 목록(쿠팡), 밀키트 */
export function renderPlanHtml(template: string, plan: WeekPlan, c: Catalog): string {
  const nameOf = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const kits = plan.kits.map((d) => ({ d, url: kitHref(d) })).filter((x): x is { d: Dish; url: string } => !!x.url);
  const anyLink = plan.shopping.some((x) => buyHref(x.ingredient)) || kits.length > 0;
  const body = [
    '<article>',
    `<h1>${esc(plan.title)}</h1>`,
    `<p>${esc(plan.lead)}</p>`,
    list('ol', plan.days.map(({ dayName, dish }) => `<h2>${esc(dayName)}요일 <a href="${dishPath(dish)}">${esc(dish.name)}</a></h2>`
      + `<p>${esc(`약 ${dish.kcalPerServing}kcal, 재료: ${dish.keyIngredientIds.map((id) => nameOf.get(id)).filter(Boolean).join(', ')}`)}</p>`)),
    `<p>${esc(`일주일 합계 약 ${plan.totalKcal.toLocaleString('ko-KR')}kcal, 하루 평균 약 ${plan.avgKcal}kcal (1인분, 저녁 기준)`)}</p>`,
    `<h2>장보기 목록 ${plan.shopping.length}가지</h2>`,
    list('ul', plan.shopping.map(({ ingredient, uses }) => `${withBuy(ingredient)} ${esc(`(${uses}번 써요)`)}`)),
    kits.length > 0 && `<h2>밀키트로 한 번에</h2>${list('ul', kits.map(({ d, url }) => `${esc(d.name)} <a href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer">밀키트 보기</a>`))}`,
    anyLink && NOTICE,
    '<h2>다른 일주일 식단</h2>',
    planLinks(weekPlans(c).filter((x) => x.slug !== plan.slug)),
    '<p><a href="/week">내 냉장고 재료로 이번 주 식단 짜기</a> <a href="/today">오늘 뭐 먹지?</a></p>',
    '</article>',
  ].filter(Boolean).join('');
  return renderPage(template, { title: planSearchTitle(plan), desc: plan.lead, url: planUrl(plan), type: 'website', body, data: itemList(plan.title, plan.days.map((x) => x.dish)), image: ogPlanFile(plan) });
}

/** "오늘 뭐 먹지"(/today). 뽑기는 앱이 뜬 뒤에 되므로, 본문에는 뽑히는 메뉴 전체를 구분별로 적어 둔다 */
export function renderTodayHtml(template: string, c: Catalog): string {
  const lists = collections(c);
  const byCat = lists.filter((x) => c.categories.some((k) => k.name === x.slug));
  const total = c.dishes.filter((d) => d.isActive).length;
  const desc = `오늘 뭐 먹지 고민될 때, 버튼 하나로 메뉴를 뽑아 드려요. 한식, 양식, 일식, 다이어트식, 군것질 ${total}가지 메뉴와 재료, 1인분 칼로리.`;
  const body = [
    '<article>',
    '<h1>오늘 뭐 먹지?</h1>',
    `<p>고민될 때 눌러 보세요. 메뉴 ${total}개 중에서 하나를 뽑아 드려요.</p>`,
    ...byCat.map((x) => `<h2><a href="${collectionPath(x.slug)}">${esc(x.title)}</a></h2>`
      + list('ul', x.dishes.map((d) => `<a href="${dishPath(d)}">${esc(d.name)}</a> ${esc(`약 ${d.kcalPerServing}kcal`)}`))),
    '<h2>일주일 식단</h2>',
    planLinks(weekPlans(c)),
    '<h2>모아 보기</h2>',
    listLinks(lists),
    '<p><a href="/">냉장고 재료로 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '오늘 뭐 먹지? 저녁·점심 메뉴 추천 뽑기 | 먹픽', desc, url: TODAY_URL, type: 'website', body, image: OG_STATIC.today,
    data: itemList('오늘 뭐 먹지? 메뉴 추천', c.dishes.filter((d) => d.isActive)),
  });
}

/** 메뉴 월드컵(/cup). 대진은 앱이 뜬 뒤 냉장고 재료로 짜므로, 본문에는 하는 법과 겨루는 메뉴 구분을 적는다 */
export function renderCupHtml(template: string, c: Catalog): string {
  const lists = collections(c);
  const byCat = lists.filter((x) => c.categories.some((k) => k.name === x.slug));
  const total = c.dishes.filter((d) => d.isActive).length;
  const desc = `저녁 메뉴 고민될 때 메뉴 월드컵으로 정해요. 두 메뉴 중 더 끌리는 쪽을 고르다 보면 오늘 메뉴가 나와요. 냉장고 재료로 만들 수 있는 메뉴로 겨루고, 우승 메뉴는 레시피와 칼로리를 바로 볼 수 있어요.`;
  const body = [
    '<article>',
    '<h1>메뉴 월드컵</h1>',
    `<p>메뉴 두 개 중 더 먹고 싶은 쪽을 골라요. 8강, 4강, 결승을 거치면 오늘 메뉴가 정해져요. 메뉴 ${total}가지 중에서 겨루고, 냉장고에 재료를 넣으면 그 재료로 만들 수 있는 메뉴끼리 겨뤄요.</p>`,
    '<h2>겨루는 메뉴</h2>',
    listLinks(byCat),
    '<p><a href="/today">오늘 뭐 먹지?</a> <a href="/">냉장고 재료로 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '메뉴 월드컵 · 오늘 저녁 메뉴 정하기 | 먹픽', desc, url: CUP_URL, type: 'website', body, image: OG_STATIC.cup,
    data: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '메뉴 월드컵', url: CUP_URL, applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } },
  });
}

/** 이번 주 장보기(/shopping). 목록은 기기의 냉장고로 앱이 만든다. 공유할 때 보일 제목·설명과 안내만 미리 둔다 */
export function renderShoppingHtml(template: string): string {
  const desc = '이번 주 식단에 필요한데 냉장고에 없는 재료만 모은 장보기 목록이에요. 산 재료는 표시하고, 목록은 카톡으로 보낼 수 있어요.';
  const body = [
    '<article>',
    '<h1>이번 주 장보기</h1>',
    `<p>${esc(desc)}</p>`,
    '<p><a href="/week">이번 주 식단 보기</a> <a href="/">냉장고 재료 넣기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '이번 주 장보기 목록 · 냉장고 파먹기 식단 | 먹픽', desc, url: SHOPPING_URL, type: 'website', body, image: OG_STATIC.shopping,
    data: { '@context': 'https://schema.org', '@type': 'WebPage', name: '이번 주 장보기', url: SHOPPING_URL, description: desc },
  });
}

/** 재료 모아보기(/with): 재료 묶음별로 재료 페이지 링크를 모두 싣는다 */
export function renderWithIndexHtml(template: string, c: Catalog): string {
  const groups = withIndex(c);
  const total = groups.reduce((n, g) => n + g.pages.length, 0);
  const title = '재료별 요리 모아보기';
  const desc = `재료 ${total}가지로 찾는 요리 레시피. 두부, 계란, 김치, 감자처럼 냉장고에 있는 재료를 고르면 만들 수 있는 메뉴와 더 필요한 재료, 1인분 칼로리를 볼 수 있어요.`;
  const body = [
    '<article>',
    `<h1>${title}</h1>`,
    `<p>${esc(desc)}</p>`,
    ...groups.map(({ group, pages }) => `<h2>${esc(group.name)}</h2>${list('ul', pages.map((p) =>
      `<a href="${withPath(p.slug)}">${esc(`${p.ingredients[0].name} 요리 ${p.dishes.length}가지`)}</a>`))}`),
    '<p><a href="/">내 냉장고 재료로 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '재료별 요리 레시피 모음 · 냉장고 재료로 찾기 | 먹픽', desc, url: WITH_INDEX_URL, type: 'website', body, image: OG_STATIC.with,
    data: {
      '@context': 'https://schema.org', '@type': 'ItemList', name: title, numberOfItems: total,
      itemListElement: groups.flatMap((g) => g.pages).map((p, n) => ({ '@type': 'ListItem', position: n + 1, name: withTitle(p), url: withUrl(p) })),
    },
  });
}

/** 공유 카드(/share?i=…). 내용은 주소의 재료로 앱이 만든다. 카톡 미리보기에 보일 제목·설명만 두고 검색에는 싣지 않는다 */
export function renderShareHtml(template: string): string {
  const desc = '친구가 보낸 냉장고 재료로 지금 바로 만들 수 있는 메뉴예요. 내 냉장고 재료로도 바로 찾아볼 수 있어요.';
  const body = ['<article>', '<h1>친구의 냉장고로 만들 수 있는 메뉴</h1>', `<p>${esc(desc)}</p>`, '<p><a href="/">내 냉장고 재료로 찾기</a></p>', '</article>'].join('');
  return renderPage(template, {
    title: '친구의 냉장고로 만들 수 있는 메뉴 | 먹픽', desc, url: SHARE_URL, type: 'website', body, noindex: true, image: OG_STATIC.share,
    data: { '@context': 'https://schema.org', '@type': 'WebPage', name: '친구의 냉장고로 만들 수 있는 메뉴', url: SHARE_URL, description: desc },
  });
}

/** 장보기 부탁(/errand?i=…). 목록은 주소의 재료로 앱이 만든다. 카톡 미리보기용 제목·설명만 두고 검색에는 싣지 않는다 */
export function renderErrandHtml(template: string): string {
  const desc = '부탁받은 장보기 목록이에요. 재료마다 쿠팡에서 바로 담고, 담은 재료는 체크해 두세요.';
  const body = ['<article>', '<h1>장보기 부탁</h1>', `<p>${esc(desc)}</p>`, '<p><a href="/">먹픽에서 냉장고 재료로 메뉴 찾기</a></p>', '</article>'].join('');
  return renderPage(template, {
    title: '장보기 부탁이 왔어요 | 먹픽', desc, url: ERRAND_URL, type: 'website', body, noindex: true, image: OG_STATIC.shopping,
    data: { '@context': 'https://schema.org', '@type': 'WebPage', name: '장보기 부탁', url: ERRAND_URL, description: desc },
  });
}

/** 냉장고 유형 테스트(/test). 재료를 누르는 화면은 앱이 그린다. 본문에는 하는 법과 유형 목록을 싣는다 */
export function renderTestHtml(template: string): string {
  const desc = `냉장고에 있는 재료를 누르기만 하면 내 냉장고 유형이 나와요. 계란 장인형, 자취 생존형, 한식 지킴이형 등 ${FRIDGE_TYPES.length}가지 유형 중 나는 무엇일까요? 결과와 함께 지금 바로 만들 수 있는 메뉴도 알려 드려요.`;
  const body = [
    '<article>',
    '<h1>내 냉장고는 무슨 유형?</h1>',
    `<p>${esc(desc)}</p>`,
    '<h2>냉장고 유형</h2>',
    list('ul', FRIDGE_TYPES.map((t) => `<a href="${testTypePath(t.slug)}">${esc(t.name)}</a> ${esc(t.short)}`)),
    '<p><a href="/">냉장고 재료로 메뉴 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '냉장고 유형 테스트 · 내 냉장고는 무슨 유형? | 먹픽', desc, url: TEST_URL, type: 'website', body, image: OG_STATIC.test,
    data: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '냉장고 유형 테스트', url: TEST_URL, applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } },
  });
}

/** 오늘의 메뉴 맞히기(/quiz). 문제는 날마다 바뀌고 앱이 그린다. 정답이 새지 않게 본문에는 하는 법만 싣는다 */
export function renderQuizHtml(template: string): string {
  const desc = `재료 힌트만 보고 무슨 메뉴인지 맞혀 보세요. 하루에 한 문제, 보기 ${OPTION_COUNT}개 중에서 고르고 기회는 ${MAX_TRIES}번이에요. 틀릴 때마다 재료가 하나씩 더 열려요.`;
  const body = [
    '<article>',
    '<h1>오늘의 메뉴 맞히기</h1>',
    `<p>${esc(desc)}</p>`,
    '<h2>하는 법</h2>',
    list('ol', [
      '첫 힌트(재료 하나)를 보고 보기에서 메뉴를 골라요.',
      '틀리면 재료가 하나 더 열려요. 재료를 다 보면 종류와 칼로리 힌트가 나와요.',
      '맞히면 결과를 친구에게 보내고, 그 메뉴 만드는 법을 바로 볼 수 있어요.',
    ].map(esc)),
    '<p>문제는 매일 0시(한국 시간)에 바뀌어요. 가입 없이 무료로 풀 수 있어요.</p>',
    '<p><a href="/">냉장고 재료로 메뉴 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '오늘의 메뉴 맞히기 · 재료 보고 메뉴 맞히는 하루 한 문제 | 먹픽', desc, url: QUIZ_URL, type: 'website', body, image: OG_STATIC.quiz,
    data: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '오늘의 메뉴 맞히기', url: QUIZ_URL, applicationCategory: 'GameApplication', operatingSystem: 'Web', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } },
  });
}

/**
 * 같이 고르기(/vote). 투표 링크(/vote/<id>)도 _redirects 로 이 페이지를 받으므로, 카톡 미리보기는 이 제목·그림으로 나온다.
 * 투표 내용은 주소마다 달라 앱이 그린다
 */
export function renderVoteHtml(template: string): string {
  const desc = `뭐 먹을지 정하기 어려울 때, 메뉴를 ${MIN_OPTIONS}~${MAX_OPTIONS}개 골라 투표 링크를 보내 보세요. 가족·연인·룸메이트가 가입 없이 눌러서 투표하고, 결과가 바로 보여요.`;
  const body = [
    '<article>',
    '<h1>뭐 먹을지 같이 고르기</h1>',
    `<p>${esc(desc)}</p>`,
    '<h2>하는 법</h2>',
    list('ol', ['질문과 메뉴를 고르고 투표 링크를 만들어요.', '카톡이나 메시지로 링크를 보내요.', '받은 사람이 메뉴를 누르면 결과가 바로 보여요. 투표는 3일 뒤 닫혀요.'].map(esc)),
    '<p><a href="/">냉장고 재료로 메뉴 찾기</a></p>',
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '메뉴 투표 · 뭐 먹을지 같이 고르기 | 먹픽', desc, url: VOTE_URL, type: 'website', body, image: OG_STATIC.vote,
    data: { '@context': 'https://schema.org', '@type': 'WebApplication', name: '같이 고르기 메뉴 투표', url: VOTE_URL, applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' } },
  });
}

/** 대체 재료(/swap/버터-대신). 검색에서 바로 답이 보이게 비율·맛 차이·메뉴를 모두 본문에 싣는다 */
export function renderSwapHtml(template: string, x: Swap, c: Catalog): string {
  const word = swapWord(x);
  const url = swapUrl(x);
  const desc = swapDesc(x);
  const dishes = swapDishes(c, x).slice(0, 12);
  const original = ingredientByName(c, x.ing);
  const buy = original?.buyUrl ? normalizeBuyUrl(original.buyUrl) : null;
  const body = [
    '<article>',
    `<h1>${esc(word)} 대신 쓸 수 있는 재료</h1>`,
    `<p>${esc(desc)}</p>`,
    list('ol', x.options.map((o) => `<h2>${esc(o.name)}</h2><p>비율: ${esc(o.ratio)}</p><p>${esc(o.note)}</p><p>어울리는 요리: ${esc(o.best)}</p>`)),
    x.tip ? `<p>${esc(x.tip)}</p>` : '',
    '<p>비율은 집에서 흔히 쓰는 어림값이에요. 처음엔 조금 적게 넣고 맛을 보며 더해 주세요.</p>',
    dishes.length ? `<h2>${esc(word)}${josa(word, '이', '가')} 들어가는 먹픽 메뉴</h2>${list('ul', dishes.map((d) => `<a href="${dishPath(d)}">${esc(d.name)}</a>`))}` : '',
    buy ? `<p><a href="${esc(buy)}" rel="sponsored noopener noreferrer">쿠팡에서 ${esc(word)} 보기</a></p><p>${esc(COUPANG_NOTICE)}</p>` : '',
    '<h2>다른 재료가 없을 때</h2>',
    list('ul', SWAPS.filter((o) => o.slug !== x.slug).map((o) => `<a href="${swapPath(o.slug)}">${esc(swapWord(o))} 대신</a>`)),
    '</article>',
  ].join('');
  return renderPage(template, {
    title: swapTitle(x), desc, url, type: 'article', body, image: ogSwapFile(x),
    data: { '@context': 'https://schema.org', '@type': 'Article', headline: `${word} 대신 쓸 수 있는 재료`, url, description: desc, inLanguage: 'ko' },
  });
}

/** 대체 재료 목록(/swap) */
export function renderSwapIndexHtml(template: string): string {
  const desc = `요리하다 재료가 없을 때, 집에 있는 재료로 바꾸는 비율과 맛 차이를 모았어요. ${SWAPS.slice(0, 6).map((x) => `${swapWord(x)} 대신`).join(', ')} 등 ${SWAPS.length}가지.`;
  const body = [
    '<article>',
    '<h1>없을 때 대신 쓰는 재료</h1>',
    `<p>${esc(desc)}</p>`,
    list('ul', SWAPS.map((x) => `<a href="${swapPath(x.slug)}">${esc(swapWord(x))} 대신</a> ${esc(x.options.map((o) => o.name).join(', '))}`)),
    '</article>',
  ].join('');
  return renderPage(template, {
    title: '대체 재료 모음 · 없을 때 대신 쓰는 재료와 비율 | 먹픽', desc, url: SWAP_URL, type: 'website', body, image: OG_STATIC.swap,
    data: {
      '@context': 'https://schema.org', '@type': 'ItemList', name: '대체 재료 모음', numberOfItems: SWAPS.length,
      itemListElement: SWAPS.map((x, n) => ({ '@type': 'ListItem', position: n + 1, name: `${swapWord(x)} 대신`, url: swapUrl(x) })),
    },
  });
}

/** 유형 결과(/test/계란-장인형?i=…). 공유 주소마다 재료가 달라 검색에는 싣지 않고, 카톡 미리보기용 제목·그림만 유형별로 둔다 */
export function renderTestTypeHtml(template: string, t: FridgeType): string {
  const desc = `${t.short}. ${t.desc} 나도 10초 만에 내 냉장고 유형을 알아봐요.`;
  const url = testTypeUrl(t);
  const body = [
    '<article>',
    `<h1>${esc(t.name)}</h1>`,
    `<p>${esc(t.desc)}</p>`,
    `<p>${esc(t.tip)}</p>`,
    `<p><a href="${TEST_PATH}">나도 테스트하기</a></p>`,
    '<h2>다른 유형</h2>',
    list('ul', FRIDGE_TYPES.filter((x) => x.slug !== t.slug).map((x) => `<a href="${testTypePath(x.slug)}">${esc(x.name)}</a>`)),
    '</article>',
  ].join('');
  return renderPage(template, {
    title: `냉장고 유형 테스트 결과: ${t.name} | 먹픽`, desc, url, type: 'website', body, noindex: true, image: ogTestFile(t),
    data: { '@context': 'https://schema.org', '@type': 'WebPage', name: `냉장고 유형: ${t.name}`, url, description: desc },
  });
}

export function buildSitemap(dishes: Dish[], pages: WithPage[] = [], lists: Collection[] = [], plans: WeekPlan[] = []): string {
  const urls = [`${SITE_ORIGIN}/`, ...(lists.length ? [TODAY_URL, CUP_URL, TEST_URL, QUIZ_URL, VOTE_URL, SWAP_URL, ...SWAPS.map(swapUrl)] : []), ...(pages.length ? [WITH_INDEX_URL] : []), ...plans.map(planUrl), ...lists.map(listUrl), ...dishes.map(dishUrl), ...pages.map(withUrl)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}

/** 네이버 서치어드바이저 'RSS 제출'용. 메뉴와 모음 페이지를 알린다(재료 페이지는 사이트맵으로 충분하다) */
export function buildRss(c: Catalog, dishes: Dish[], lists: Collection[], plans: WeekPlan[] = []): string {
  const noSite = (t: string) => t.replace(/ \| 먹픽$/, '');
  const item = (title: string, url: string, desc: string) =>
    `<item><title>${esc(title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${esc(desc)}</description></item>`;
  const items = [
    ...dishes.map((d) => item(noSite(dishSearchTitle(d)), dishUrl(d), dishDesc(d, c))),
    ...lists.map((x) => item(noSite(listSearchTitle(x)), listUrl(x), listDesc(x))),
    ...plans.map((x) => item(noSite(planSearchTitle(x)), planUrl(x), x.lead)),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>`
    + `<title>먹픽 — 냉장고 파먹기 레시피</title><link>${SITE_ORIGIN}/</link>`
    + `<description>냉장고에 있는 재료로 만들 수 있는 메뉴와 레시피, 1인분 칼로리.</description><language>ko</language>\n`
    + `${items.join('\n')}\n</channel></rss>\n`;
}

const firstNames = (ds: Dish[], n = 3) => `${ds.slice(0, n).map((d) => d.name).join(', ')}${ds.length > n ? ' 외' : ''}`;
function shapesOf(c: Catalog, ids: string[]): OgCard['shapes'] {
  const byId = new Map(c.ingredients.map((i) => [i.id, i]));
  return [...new Set(ids)].map((id) => byId.get(id)).filter((i): i is Ingredient => !!i).map((i) => ({ kind: i.shape, color: i.color }));
}
const keyIds = (ds: Dish[]) => ds.flatMap((d) => d.keyIngredientIds);
const namesToIds = (c: Catalog, names: string[]) => names.map((n) => c.ingredients.find((i) => i.name === n)?.id).filter((id): id is string => !!id);
// 테스트 첫 그림: 유형마다 대표 재료 하나씩
const testShowcase = (c: Catalog) => namesToIds(c, FRIDGE_TYPES.map((t) => t.showcase[0]));

/** 미리 만드는 페이지마다 미리보기 그림 한 장(같은 주소 규칙). 첫 화면용 그림도 포함 */
export function ogJobs(c: Catalog, dishes: Dish[], pages: WithPage[], lists: Collection[], plans: WeekPlan[]): { file: string; card: OgCard }[] {
  const nameOf = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const catName = (id: string) => c.categories.find((x) => x.id === id)?.name ?? '';
  const singles = pages.filter((p) => p.ingredients.length === 1);
  const popular = [...singles].sort((a, b) => b.dishes.length - a.dishes.length).map((p) => p.ingredients[0].id);
  const total = dishes.length;
  return [
    { file: OG_STATIC.home, card: { kicker: '냉장고 파먹기', title: '있는 재료로 요리 메뉴 찾기', sub: '재료를 고르면 만들 수 있는 메뉴와 레시피를 찾아 줘요', shapes: shapesOf(c, popular) } },
    { file: OG_STATIC.today, card: { kicker: '메뉴 추천', title: '오늘 뭐 먹지?', sub: `메뉴 ${total}가지 중 하나를 뽑아 드려요`, shapes: shapesOf(c, popular.slice(6)) } },
    { file: OG_STATIC.cup, card: { kicker: '오늘 메뉴 정하기', title: '메뉴 월드컵', sub: '두 메뉴 중 더 끌리는 쪽을 고르면 오늘 메뉴가 나와요', shapes: shapesOf(c, popular.slice(3)) } },
    { file: OG_STATIC.shopping, card: { kicker: '장보기', title: '이번 주 장보기 목록', sub: '식단에 필요한데 냉장고에 없는 재료만 모아요', shapes: shapesOf(c, popular.slice(12)) } },
    { file: OG_STATIC.with, card: { kicker: '재료별 요리', title: '재료별 요리 모아보기', sub: `재료 ${singles.length}가지로 찾는 레시피`, shapes: shapesOf(c, popular) } },
    { file: OG_STATIC.test, card: { kicker: '냉장고 유형 테스트', title: '내 냉장고는 무슨 유형?', sub: '재료만 누르면 10초 만에 결과가 나와요', shapes: shapesOf(c, testShowcase(c)) } },
    ...FRIDGE_TYPES.map((t) => ({ file: ogTestFile(t), card: { kicker: '내 냉장고 유형은', title: t.name, sub: t.short, shapes: shapesOf(c, namesToIds(c, t.showcase)) } })),
    { file: OG_STATIC.quiz, card: { kicker: '하루 한 문제', title: '오늘의 메뉴 맞히기', sub: '재료 힌트만 보고 무슨 메뉴인지 맞혀 보세요', shapes: shapesOf(c, popular.slice(5)) } },
    { file: OG_STATIC.vote, card: { kicker: '같이 고르기', title: '뭐 먹을지 투표해 줘!', sub: '눌러서 투표하면 결과가 바로 보여요', shapes: shapesOf(c, popular.slice(1)) } },
    { file: OG_STATIC.swap, card: { kicker: '대체 재료', title: '없을 때 대신 쓰는 재료', sub: `${SWAPS.length}가지 재료의 비율과 맛 차이`, shapes: shapesOf(c, namesToIds(c, ['버터', '생크림', '굴소스', '달걀', '대파'])) } },
    ...SWAPS.map((x) => ({ file: ogSwapFile(x), card: { kicker: '대체 재료', title: `${swapWord(x)} 대신`, sub: x.options.map((o) => o.name).join(' · '),
      // 먹픽 재료가 없는 양념(맛술·설탕 등)은 자주 쓰는 재료 그림으로 채운다
      shapes: shapesOf(c, [x.ing, ...x.options.map((o) => o.ing)].map((n) => ingredientByName(c, n)?.id).filter((id): id is string => !!id).concat(popular).slice(0, 5)) } })),
    { file: OG_STATIC.share, card: { kicker: '친구의 냉장고', title: '친구의 냉장고로 만들 수 있는 메뉴', sub: '내 냉장고 재료로도 바로 찾아볼 수 있어요', shapes: shapesOf(c, popular.slice(2)) } },
    ...dishes.map((d) => ({ file: ogDishFile(d), card: {
      kicker: [catName(d.categoryId), `1인분 약 ${d.kcalPerServing}kcal`].filter(Boolean).join(' · '),
      title: d.name,
      sub: `재료: ${d.keyIngredientIds.map((id) => nameOf.get(id)).filter(Boolean).join(', ')}`,
      shapes: shapesOf(c, d.keyIngredientIds),
    } })),
    ...pages.map((p) => ({ file: ogWithFile(p), card: {
      kicker: '재료별 요리', title: withTitle(p), sub: firstNames(p.dishes), shapes: shapesOf(c, [...p.ingredients.map((i) => i.id), ...keyIds(p.dishes)]),
    } })),
    ...lists.map((x) => ({ file: ogListFile(x), card: {
      kicker: x.season ? '시즌 모음' : x.situation ? '상황별 메뉴' : '메뉴 모음', title: x.title, sub: firstNames(x.dishes), shapes: shapesOf(c, keyIds(x.dishes)),
    } })),
    ...plans.map((x) => ({ file: ogPlanFile(x), card: {
      kicker: '일주일 식단', title: x.name, sub: `하루 평균 약 ${x.avgKcal}kcal · 장보기 ${x.shopping.length}가지`, shapes: shapesOf(c, keyIds(x.days.map((d) => d.dish))),
    } })),
  ];
}

/** images: 미리보기 그림까지 만든다(배포·e2e 빌드). 테스트는 페이지만 빠르게 만든다 */
export function prerender(dist: string, c: Catalog, opts: { images?: boolean } = {}) {
  const template = readFileSync(join(dist, 'index.html'), 'utf8');
  const active = c.dishes.filter((d) => d.isActive);
  const pages = withPages(c);
  const lists = collections(c);
  const plans = weekPlans(c);
  mkdirSync(join(dist, 'dish'), { recursive: true });
  mkdirSync(join(dist, 'plan'), { recursive: true });
  mkdirSync(join(dist, 'with'), { recursive: true });
  mkdirSync(join(dist, 'list'), { recursive: true });
  for (const x of lists) writeFileSync(join(dist, 'list', `${x.slug}.html`), renderListHtml(template, x, c));
  for (const x of plans) writeFileSync(join(dist, 'plan', `${x.slug}.html`), renderPlanHtml(template, x, c));
  writeFileSync(join(dist, 'today.html'), renderTodayHtml(template, c));
  writeFileSync(join(dist, 'cup.html'), renderCupHtml(template, c));
  writeFileSync(join(dist, 'shopping.html'), renderShoppingHtml(template));
  writeFileSync(join(dist, 'with.html'), renderWithIndexHtml(template, c));
  writeFileSync(join(dist, 'share.html'), renderShareHtml(template));
  writeFileSync(join(dist, 'errand.html'), renderErrandHtml(template));
  mkdirSync(join(dist, 'test'), { recursive: true });
  writeFileSync(join(dist, 'test.html'), renderTestHtml(template));
  writeFileSync(join(dist, 'quiz.html'), renderQuizHtml(template));
  writeFileSync(join(dist, 'vote.html'), renderVoteHtml(template));
  writeFileSync(join(dist, 'swap.html'), renderSwapIndexHtml(template));
  mkdirSync(join(dist, 'swap'), { recursive: true });
  for (const x of SWAPS) writeFileSync(join(dist, 'swap', `${x.slug}.html`), renderSwapHtml(template, x, c));
  for (const t of FRIDGE_TYPES) writeFileSync(join(dist, 'test', `${t.slug}.html`), renderTestTypeHtml(template, t));
  for (const d of active) writeFileSync(join(dist, 'dish', `${d.slug}.html`), renderDishHtml(template, d, c));
  for (const p of pages) writeFileSync(join(dist, 'with', `${p.slug}.html`), renderWithHtml(template, p, c));
  writeFileSync(join(dist, 'sitemap.xml'), buildSitemap(active, pages, lists, plans));
  writeFileSync(join(dist, 'rss.xml'), buildRss(c, active, lists, plans));
  const images = opts.images ? writeOgImages(dist, ogJobs(c, active, pages, lists, plans)) : 0;
  return { dishes: active.length, withPages: pages.length, lists: lists.length, plans: plans.length, images };
}

/** 운영 DB 의 지금 카탈로그(get_catalog). 관리자 화면에서 넣은 재료·메뉴·쿠팡 링크가 배포 때 페이지에 들어간다 */
export async function fetchLiveCatalog(url: string, anonKey: string, fetchFn: typeof fetch = fetch): Promise<Catalog> {
  const res = await fetchFn(`${url.replace(/\/$/, '')}/rest/v1/rpc/get_catalog`, {
    method: 'POST',
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!res.ok) throw new Error(`운영 카탈로그를 받지 못했습니다 (HTTP ${res.status})`);
  const c = await res.json() as Catalog;
  // 반쯤 빈 응답으로 페이지가 사라지지 않게, 재료·메뉴가 있는지 확인한다
  if (!Array.isArray(c?.ingredients) || !Array.isArray(c?.dishes) || c.ingredients.length === 0 || c.dishes.length === 0) {
    throw new Error('운영 카탈로그가 비어 있습니다');
  }
  return c;
}

// 실행: tsx scripts/prerender.ts <dist> [--live]
// --live: 배포용 빌드. apps/web 의 .env.production(.local) 에 있는 VITE_SUPABASE_URL·ANON_KEY 로 운영 카탈로그를 받는다.
//         받지 못하면 예전 내용으로 배포되지 않게 빌드를 멈춘다.
// 없으면: 앱에 묶인 카탈로그(테스트·e2e 용).
async function main() {
  const args = process.argv.slice(2);
  const dist = args.find((x) => !x.startsWith('--')) ?? 'apps/web/dist';
  let catalog: Catalog;
  let source: string;
  if (args.includes('--live')) {
    const { loadEnv } = await import('vite');
    const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env };
    if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
      throw new Error('--live 에는 VITE_SUPABASE_URL 과 VITE_SUPABASE_ANON_KEY 가 필요합니다 (apps/web/.env.production.local)');
    }
    catalog = await fetchLiveCatalog(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
    source = `live catalog v${catalog.version}`;
  } else {
    catalog = JSON.parse(readFileSync(new URL('../apps/web/src/catalog.bundled.json', import.meta.url), 'utf8')) as Catalog;
    source = 'bundled catalog';
  }
  const n = prerender(dist, catalog, { images: true });
  console.log(`prerendered from ${source}: ${n.dishes} dish pages, ${n.withPages} ingredient pages, ${n.lists} list pages, ${n.plans} plan pages, today, cup, shopping, ingredient index, share, fridge type test, ${n.images} preview images`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
