import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Catalog } from '../apps/web/src/domain/types';
import { collections } from '../apps/web/src/domain/collections';
import { weekPlans } from '../apps/web/src/domain/plans';
import { withPages } from '../apps/web/src/domain/withPages';
import { COUPANG_NOTICE } from '../apps/web/src/domain/buyLink';
import { FRIDGE_TYPES } from '../apps/web/src/domain/fridgeType';
import { SWAPS } from '../apps/web/src/domain/swaps';
import { fetchLiveCatalog, prerender, SITE_ORIGIN } from './prerender';

const cat = JSON.parse(readFileSync('shared/fixtures/catalog.json', 'utf8')) as Catalog;
const template = '<!doctype html><html lang="ko"><head><meta charset="UTF-8" /><title>먹픽 — 냉장고 재료로 메뉴 찾기</title></head><body><div id="root"></div></body></html>';
const pageCount = withPages(cat).length;
const dishCount = cat.dishes.length;
const listCount = collections(cat).length;
const planCount = weekPlans(cat).length;

// 사이트 전체(페이지 수백 개)를 만드는 데 몇 초 걸린다: 기본 카탈로그 결과는 한 번만 만들어 함께 읽고,
// 카탈로그를 바꿔 새로 만드는 테스트는 시간 제한을 넉넉히 둔다
vi.setConfig({ testTimeout: 60_000 });
let shared: string | undefined;
function run(c: Catalog = cat) {
  if (c === cat && shared) return shared;
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-'));
  writeFileSync(join(dist, 'index.html'), template);
  prerender(dist, c);
  if (c === cat) shared = dist;
  return dist;
}
const dishHtml = (name: string, dist = run()) => readFileSync(join(dist, 'dish', `${name}.html`), 'utf8');
const withHtml = (slug: string, dist = run()) => readFileSync(join(dist, 'with', `${slug}.html`), 'utf8');
const ldOf = (html: string) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);

test('writes one page per active dish', () => {
  const dist = run();
  expect(readdirSync(join(dist, 'dish'))).toHaveLength(dishCount);
  expect(readdirSync(join(dist, 'dish'))).toContain('김치찌개.html');
});

test('dish page has title, description, og and canonical', () => {
  const html = dishHtml('김치찌개');
  expect(html).toContain('<title>김치찌개 레시피 · 만드는 법과 칼로리 | 먹픽</title>');
  expect(html).toContain('<meta name="description" content="김치찌개 1인분 약 350kcal. 필요한 재료: 김치, 돼지고기, 두부, 대파, 양파." />');
  expect(html).toContain('<meta property="og:title" content="김치찌개 레시피 · 만드는 법과 칼로리 | 먹픽" />');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/dish/%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C" />`);
});

// 자바스크립트를 돌리지 않는 검색엔진도 읽을 수 있게 본문이 HTML 에 들어 있어야 한다
test('dish page body carries ingredients, steps and ingredient links', () => {
  const html = dishHtml('김치찌개');
  const steps = cat.dishes.find((d) => d.name === '김치찌개')!.steps!;
  expect(html).not.toContain('<div id="root"></div>');
  expect(html).toContain('<h1>김치찌개</h1>');
  expect(html).toContain('<p>1인분 약 350kcal, 밥 제외</p>');
  expect(html).toContain('<h2>재료</h2><ul><li>김치</li><li>돼지고기</li><li>두부</li><li>대파</li><li>양파</li></ul>');
  const amounts = cat.dishes.find((d) => d.name === '김치찌개')!.amounts!;
  expect(html).toContain(`<h2>재료 분량 (2인분)</h2><ul><li>${amounts[0]}</li>`);
  expect(html).toContain(`<h2>만드는 순서 (2인분 기준)</h2><ol><li>${steps[0]}</li>`);
  expect(html.match(/<ol>[\s\S]*?<\/ol>/)![0].match(/<li>/g)).toHaveLength(steps.length);
  expect(html).toMatch(/<a href="\/with\/%EB%91%90%EB%B6%80">두부로 만드는 요리 \d+가지<\/a>/);
});

test('dish page has recipe structured data', () => {
  const ld = ldOf(dishHtml('김치찌개'));
  expect(ld).toMatchObject({
    '@type': 'Recipe', name: '김치찌개', recipeCategory: '한식', recipeYield: '2인분',
    recipeIngredient: cat.dishes.find((d) => d.name === '김치찌개')!.amounts,
    nutrition: { calories: '350 kcal' },
    url: `${SITE_ORIGIN}/dish/%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C`,
  });
  expect(ld.recipeInstructions).toHaveLength(cat.dishes.find((d) => d.name === '김치찌개')!.steps!.length);
  expect(ld.recipeInstructions[0]).toMatchObject({ '@type': 'HowToStep' });
});

test('dish without steps has no steps section or instructions', () => {
  const c = structuredClone(cat);
  c.dishes.find((d) => d.name === '김치찌개')!.steps = null;
  const html = dishHtml('김치찌개', run(c));
  expect(html).not.toContain('만드는 순서');
  expect(ldOf(html).recipeInstructions).toBeUndefined();
});

test('writes one page per ingredient and per pair with enough dishes', () => {
  const dist = run();
  const files = readdirSync(join(dist, 'with'));
  expect(files).toHaveLength(pageCount);
  expect(files).toContain('두부.html');
  expect(files).toContain('두부-김치.html');
});

test('ingredient page lists its dishes with links, calories and what else is needed', () => {
  const html = withHtml('두부');
  const n = cat.dishes.filter((d) => d.keyIngredientIds.includes(cat.ingredients.find((i) => i.name === '두부')!.id)).length;
  expect(html).toContain(`<title>두부 요리 ${n}가지 · 간단 레시피 모음 | 먹픽</title>`);
  expect(html).toContain(`<h1>두부로 만드는 요리 ${n}가지</h1>`);
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/with/%EB%91%90%EB%B6%80" />`);
  expect(html.match(/<meta name="description"/g)).toHaveLength(1);
  expect(html).toContain('<h2><a href="/dish/%EB%AF%B8%EC%86%8C%EC%8B%9C%EB%A3%A8">미소시루</a></h2><p>일식, 1인분 약 50kcal, 밥 제외</p><p>더 필요한 재료: 된장, 대파</p>');
  expect(html).toContain('<a href="/with/%EB%91%90%EB%B6%80-%EA%B9%80%EC%B9%98">두부, 김치로 만드는 요리 4가지</a>');
  const ld = ldOf(html);
  expect(ld).toMatchObject({ '@type': 'ItemList', numberOfItems: n });
  expect(ld.itemListElement).toHaveLength(n);
});

test('rss feed lists every dish and collection with title, link and description', () => {
  const xml = readFileSync(join(run(), 'rss.xml'), 'utf8');
  expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0"/);
  expect(xml).toContain(`<link>${SITE_ORIGIN}/</link>`);
  expect(xml).toContain('<language>ko</language>');
  expect(xml.match(/<item>/g)).toHaveLength(dishCount + listCount + planCount);
  const url = `${SITE_ORIGIN}/dish/%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C`;
  expect(xml).toContain(`<item><title>김치찌개 레시피 · 만드는 법과 칼로리</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>김치찌개 1인분 약 350kcal. 필요한 재료: 김치, 돼지고기, 두부, 대파, 양파.</description></item>`);
  expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#)/);
});

test('home page points feed readers to the rss feed', () => {
  expect(readFileSync('apps/web/index.html', 'utf8'))
    .toContain('<link rel="alternate" type="application/rss+xml" title="먹픽" href="/rss.xml" />');
});

test('sitemap lists home, every dish and every ingredient page', () => {
  const xml = readFileSync(join(run(), 'sitemap.xml'), 'utf8');
  expect(xml.match(/<loc>/g)).toHaveLength(8 + SWAPS.length + planCount + listCount + dishCount + pageCount);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/with</loc>`);
  expect(xml).not.toContain('/share');
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/plan/${encodeURIComponent('다이어트-일주일-식단')}</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/today</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/cup</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/test</loc>`);
  expect(xml).not.toContain(`${SITE_ORIGIN}/test/`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/quiz</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/vote</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/swap</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/swap/${encodeURIComponent('버터-대신')}</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/list/${encodeURIComponent('300kcal-이하')}</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/</loc>`);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/with/%EB%91%90%EB%B6%80</loc>`);
});

test('inactive dishes are skipped and html is escaped', () => {
  const c = structuredClone(cat);
  c.dishes[0].isActive = false;
  c.dishes[1].name = '감자 "튀김" <특제>';
  c.dishes[1].slug = 'special';
  c.dishes[1].steps = ['$& 를 넣고 </script><b>볶아요</b>'];
  const dist = run(c);
  expect(readdirSync(join(dist, 'dish'))).toHaveLength(dishCount - 1);
  const html = dishHtml('special', dist);
  expect(html).toContain('감자 &quot;튀김&quot; &lt;특제&gt;');
  expect(html).toContain('<li>$&amp; 를 넣고 &lt;/script&gt;&lt;b&gt;볶아요&lt;/b&gt;</li>');
  // 구조화 데이터 안에서도 태그가 닫히지 않는다
  expect(html.match(/<\/script>/g)).toHaveLength(1);
  expect(ldOf(html).recipeInstructions[0].text).toBe('$& 를 넣고 </script><b>볶아요</b>');
});

test('fails loudly when the page shell has no root element', () => {
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-'));
  writeFileSync(join(dist, 'index.html'), '<html><head><title>x</title></head><body><div id="app"></div></body></html>');
  expect(() => prerender(dist, cat)).toThrow(/root/);
});

// 실제 index.html 에는 사이트 공통 설명이 있다. 음식 페이지에는 음식 설명 하나만 남아야 한다
test('dish page replaces the site description instead of adding a second one', () => {
  const real = readFileSync('apps/web/index.html', 'utf8');
  expect(real).toMatch(/<meta name="description"/);
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-'));
  writeFileSync(join(dist, 'index.html'), real);
  prerender(dist, cat);
  const html = dishHtml('김치찌개', dist);
  expect(html.match(/<meta name="description"/g)).toHaveLength(1);
  expect(html).toContain('<meta name="description" content="김치찌개 1인분 약 350kcal.');
  expect(html).toContain('<h1>김치찌개</h1>');
});

test('home page names the site for search and sharing', () => {
  const real = readFileSync('apps/web/index.html', 'utf8');
  expect(real).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/" />`);
  expect(real).toContain(`<meta property="og:url" content="${SITE_ORIGIN}/" />`);
  expect(real).toContain('<meta property="og:site_name" content="먹픽" />');
  expect(real).toContain(`<meta property="og:image" content="${SITE_ORIGIN}/og/home.png" />`);
  const site = JSON.parse(real.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  expect(site).toMatchObject({ '@type': 'WebSite', name: '먹픽', alternateName: ['MukPick'], url: `${SITE_ORIGIN}/` });
});

test('other pages keep shared tags but not the home address or site data', () => {
  const real = readFileSync('apps/web/index.html', 'utf8');
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-'));
  writeFileSync(join(dist, 'index.html'), real);
  prerender(dist, cat);
  for (const html of [dishHtml('김치찌개', dist), withHtml('두부', dist)]) {
    expect(html.match(/<link rel="canonical"/g)).toHaveLength(1);
    expect(html.match(/<meta property="og:url"/g)).toHaveLength(1);
    expect(html).not.toContain(`href="${SITE_ORIGIN}/" />`);
    expect(html).not.toContain('"@type":"WebSite"');
    expect(html).toContain('<meta property="og:site_name" content="먹픽" />');
    // 첫 화면 그림은 빠지고 자기 그림 하나만 남는다
    expect(html.match(/<meta property="og:image"/g)).toHaveLength(1);
    expect(html).not.toContain('/og/home.png');
  }
  expect(ldOf(dishHtml('김치찌개', dist))['@type']).toBe('Recipe');
});

test('site verification tag is on the home page and carried to dish pages', () => {
  const real = readFileSync('apps/web/index.html', 'utf8');
  expect(real).toContain('<meta name="naver-site-verification" content="5467f6d84343313bc6ee710fab97fa8a5eca39bd" />');
  expect(real).toContain('<meta name="google-site-verification" content="OAsIxWb3G545Ckbr0X_amxQTLX5148X8meFbdPSw5KA" />');
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-'));
  writeFileSync(join(dist, 'index.html'), real);
  prerender(dist, cat);
  expect(dishHtml('김치찌개', dist)).toContain('google-site-verification');
  expect(withHtml('두부', dist)).toContain('naver-site-verification');
});

test('pair page title uses the words people search, 계란 for 달걀', () => {
  const dist = run();
  const pair = withPages(cat).find((p) => p.ingredients.length === 2 && p.ingredients.some((i) => i.name === '달걀'))!;
  const html = withHtml(pair.slug, dist);
  const words = pair.ingredients.map((i) => (i.name === '달걀' ? '계란' : i.name)).join(' ');
  expect(html).toContain(`<title>${words} 요리 ${pair.dishes.length}가지 · 간단 레시피 모음 | 먹픽</title>`);
  expect(html).toContain('<h1>' + pair.ingredients.map((i) => i.name).join(', '));
});

test('today page lists every dish by category and links the collections', () => {
  const html = readFileSync(join(run(), 'today.html'), 'utf8');
  expect(html).toContain('<title>오늘 뭐 먹지? 저녁·점심 메뉴 추천 뽑기 | 먹픽</title>');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/today" />`);
  expect(html).toContain('<h1>오늘 뭐 먹지?</h1>');
  expect(html.match(/<a href="\/dish\//g)).toHaveLength(dishCount);
  expect(html).toContain(`<a href="/list/${encodeURIComponent('300kcal-이하')}">`);
  expect(ldOf(html).numberOfItems).toBe(dishCount);
});

test('list pages: one per collection, with dishes, calories and ingredients', () => {
  const dist = run();
  expect(readdirSync(join(dist, 'list'))).toHaveLength(listCount);
  const html = readFileSync(join(dist, 'list', '300kcal-이하.html'), 'utf8');
  const col = collections(cat).find((x) => x.slug === '300kcal-이하')!;
  expect(html).toContain(`<title>300kcal 이하 요리 ${col.dishes.length}가지 · 레시피와 칼로리 | 먹픽</title>`);
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/list/${encodeURIComponent('300kcal-이하')}" />`);
  expect(html).toContain('<h2><a href="/dish/%EB%AF%B8%EC%86%8C%EC%8B%9C%EB%A3%A8">미소시루</a></h2><p>일식, 1인분 약 50kcal, 밥 제외</p><p>재료: 된장, 두부, 대파</p>');
  expect(html).not.toContain('>김치찌개<');
  expect(html.match(/<meta name="description"/g)).toHaveLength(1);
  expect(ldOf(html)).toMatchObject({ '@type': 'ItemList', numberOfItems: col.dishes.length });
  expect(readFileSync(join(dist, 'list', '한식.html'), 'utf8')).toContain('>김치찌개<');
});

test('dish page links its category to the category list', () => {
  expect(dishHtml('김치찌개')).toContain(`<p><a href="/list/${encodeURIComponent('한식')}">한식</a></p>`);
});

// 쿠팡 링크: 관리자 화면에서 넣은 링크가 미리 만든 HTML 에도 들어가 검색으로 들어온 사람이 바로 볼 수 있다
function withLinks(links: Record<string, string>): Catalog {
  const c = structuredClone(cat);
  for (const i of c.ingredients) if (links[i.name]) i.buyUrl = links[i.name];
  return c;
}
const BUY = (url: string) => `<a href="${url}" target="_blank" rel="sponsored noopener noreferrer">쿠팡에서 보기</a>`;

test('dish page links ingredients to coupang and shows the partners notice', () => {
  const html = dishHtml('김치찌개', run(withLinks({ 두부: 'https://link.coupang.com/a/tofu' })));
  expect(html).toContain(`<li>두부 ${BUY('https://link.coupang.com/a/tofu')}</li>`);
  expect(html).toContain('<li>김치</li>');
  expect(html).toContain(`<p>${COUPANG_NOTICE}</p>`);
});

test('dish page offers the meal kit link with the notice, and drops non-partners kit links', () => {
  const c = structuredClone(cat);
  c.dishes.find((d) => d.name === '김치찌개')!.kitUrl = 'https://link.coupang.com/a/kit';
  c.dishes.find((d) => d.name === '된장찌개')!.kitUrl = 'https://evil.example/kit';
  const dist = run(c);
  const html = dishHtml('김치찌개', dist);
  expect(html).toContain('<p>밀키트로 한 번에: <a href="https://link.coupang.com/a/kit" target="_blank" rel="sponsored noopener noreferrer">김치찌개 밀키트 보기</a></p>');
  expect(html).toContain(`<p>${COUPANG_NOTICE}</p>`);
  const other = dishHtml('된장찌개', dist);
  expect(other).not.toContain('evil.example');
  expect(other).not.toContain('밀키트');
});

test('ingredient page links what else is needed to coupang and shows the notice', () => {
  const html = withHtml('두부', run(withLinks({ 된장: 'https://link.coupang.com/a/doenjang' })));
  expect(html).toContain(`더 필요한 재료: 된장 ${BUY('https://link.coupang.com/a/doenjang')}, 대파`);
  expect(html).toContain(`<p>${COUPANG_NOTICE}</p>`);
});

test('no coupang notice without links', () => {
  const plain = run();
  expect(dishHtml('김치찌개', plain)).not.toContain(COUPANG_NOTICE);
  expect(withHtml('두부', plain)).not.toContain(COUPANG_NOTICE);
});

test('links that are not partners links are dropped', () => {
  const html = dishHtml('김치찌개', run(withLinks({ 두부: 'https://evil.example/"><script>' })));
  expect(html).toContain('<li>두부</li>');
  expect(html).not.toContain('evil.example');
  expect(html).not.toContain(COUPANG_NOTICE);
});

test('live catalog comes from get_catalog with the anon key', async () => {
  const calls: [string, RequestInit][] = [];
  const fake = (async (url: string, init: RequestInit) => { calls.push([url, init]); return new Response(JSON.stringify(cat)); }) as unknown as typeof fetch;
  await expect(fetchLiveCatalog('https://x.supabase.co/', 'anon', fake)).resolves.toEqual(cat);
  expect(calls[0][0]).toBe('https://x.supabase.co/rest/v1/rpc/get_catalog');
  expect(calls[0][1]).toMatchObject({ method: 'POST', headers: { apikey: 'anon', Authorization: 'Bearer anon' } });
});

test('live catalog fails loudly on an error or an empty catalog', async () => {
  const reply = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  await expect(fetchLiveCatalog('https://x', 'k', reply({}, 500))).rejects.toThrow('HTTP 500');
  await expect(fetchLiveCatalog('https://x', 'k', reply({ ...cat, dishes: [] }))).rejects.toThrow('비어 있습니다');
});

test('cup page explains the game for search and links the dish lists', () => {
  const html = readFileSync(join(run(), 'cup.html'), 'utf8');
  expect(html).toContain('<title>메뉴 월드컵 · 오늘 저녁 메뉴 정하기 | 먹픽</title>');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/cup" />`);
  expect(html).toContain('<h1>메뉴 월드컵</h1>');
  expect(html).toContain(`<a href="/list/${encodeURIComponent('한식')}">`);
  expect(ldOf(html)).toMatchObject({ '@type': 'WebApplication', name: '메뉴 월드컵', url: `${SITE_ORIGIN}/cup` });
});

test('shopping page has its own title for sharing', () => {
  const html = readFileSync(join(run(), 'shopping.html'), 'utf8');
  expect(html).toContain('<title>이번 주 장보기 목록 · 냉장고 파먹기 식단 | 먹픽</title>');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/shopping" />`);
  expect(html).toContain('<h1>이번 주 장보기</h1>');
});

test('week plan pages: seven dinners, calorie total, shopping list with coupang links, kits and notice', () => {
  const c = structuredClone(cat);
  const plan = weekPlans(c).find((p) => p.slug === '자취-일주일-식단')!;
  const first = plan.shopping[0].ingredient;
  c.ingredients.find((i) => i.id === first.id)!.buyUrl = 'https://link.coupang.com/a/plan';
  c.dishes.find((d) => d.id === plan.days[0].dish.id)!.kitUrl = 'https://link.coupang.com/a/plankit';
  const dist = run(c);
  expect(readdirSync(join(dist, 'plan')).sort()).toEqual(weekPlans(c).map((p) => `${p.slug}.html`).sort());
  expect(planCount).toBe(9);
  const html = readFileSync(join(dist, 'plan', '자취-일주일-식단.html'), 'utf8');
  expect(html).toContain('<title>자취 일주일 식단표 · 7일 저녁 메뉴와 장보기 목록 | 먹픽</title>');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/plan/${encodeURIComponent('자취-일주일-식단')}" />`);
  for (const d of plan.days) expect(html).toContain(`<a href="/dish/${encodeURIComponent(d.dish.slug)}">${d.dish.name}</a>`);
  expect(html).toContain(`<h2>장보기 목록 ${plan.shopping.length}가지</h2>`);
  expect(html).toContain(`${first.name} <a href="https://link.coupang.com/a/plan" target="_blank" rel="sponsored noopener noreferrer">쿠팡에서 보기</a>`);
  expect(html).toContain(`${plan.days[0].dish.name} <a href="https://link.coupang.com/a/plankit" target="_blank" rel="sponsored noopener noreferrer">밀키트 보기</a>`);
  expect(html).toContain(`<p>${COUPANG_NOTICE}</p>`);
  expect(html).toContain(`<a href="/plan/${encodeURIComponent('다이어트-일주일-식단')}">다이어트 일주일 식단</a>`);
  expect(ldOf(html).numberOfItems).toBe(7);
  const today = readFileSync(join(dist, 'today.html'), 'utf8');
  expect(today).toContain('<h2>일주일 식단</h2>');
  // 링크가 없는 식단 페이지에는 고지가 없다
  expect(readFileSync(join(run(), 'plan', '다이어트-일주일-식단.html'), 'utf8')).not.toContain(COUPANG_NOTICE);
}, 30000);

test('ingredient index links every single-ingredient page, grouped', () => {
  const html = readFileSync(join(run(), 'with.html'), 'utf8');
  expect(html).toContain('<title>재료별 요리 레시피 모음 · 냉장고 재료로 찾기 | 먹픽</title>');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/with" />`);
  expect(html).toContain('<h1>재료별 요리 모아보기</h1>');
  const singles = withPages(cat).filter((p) => p.ingredients.length === 1);
  for (const p of singles) expect(html).toContain(`<a href="/with/${encodeURIComponent(p.slug)}">`);
  expect(html).not.toContain('noindex');
});

test('ingredient page links back to the index', () => {
  expect(withHtml('두부')).toContain('<a href="/with">다른 재료 모두 보기</a>');
});

test('ingredient page offers its own ingredient on coupang with the notice', () => {
  const c = structuredClone(cat);
  c.ingredients.find((i) => i.name === '두부')!.buyUrl = 'https://link.coupang.com/a/tofu';
  const html = withHtml('두부', run(c));
  expect(html).toContain('<p>냉장고에 두부 없나요? <a href="https://link.coupang.com/a/tofu" target="_blank" rel="sponsored noopener noreferrer">쿠팡에서 두부 보기</a></p>');
  expect(html).toContain(COUPANG_NOTICE);
});

test('share page has preview tags but is kept out of search', () => {
  const html = readFileSync(join(run(), 'share.html'), 'utf8');
  expect(html).toContain('<meta property="og:title" content="친구의 냉장고로 만들 수 있는 메뉴 | 먹픽" />');
  expect(html).toContain('<meta name="robots" content="noindex" />');
});

test('errand page has preview tags but is kept out of search', () => {
  const html = readFileSync(join(run(), 'errand.html'), 'utf8');
  expect(html).toContain('<meta property="og:title" content="장보기 부탁이 왔어요 | 먹픽" />');
  expect(html).toContain('<meta name="robots" content="noindex" />');
  expect(html).toContain(`${SITE_ORIGIN}/og/shopping.png`);
});

test('fridge type test page is searchable and links every type', () => {
  const html = readFileSync(join(run(), 'test.html'), 'utf8');
  expect(html).toContain('<title>냉장고 유형 테스트 · 내 냉장고는 무슨 유형? | 먹픽</title>');
  expect(html).not.toContain('noindex');
  expect(html).toContain(`${SITE_ORIGIN}/og/test.png`);
  for (const t of FRIDGE_TYPES) expect(html).toContain(`<a href="/test/${encodeURIComponent(t.slug)}">${t.name}</a>`);
});

test('daily menu quiz page is searchable, explains how to play and never names an answer', () => {
  const html = readFileSync(join(run(), 'quiz.html'), 'utf8');
  expect(html).toContain('<title>오늘의 메뉴 맞히기 · 재료 보고 메뉴 맞히는 하루 한 문제 | 먹픽</title>');
  expect(html).not.toContain('noindex');
  expect(html).toContain(`${SITE_ORIGIN}/og/quiz.png`);
  expect(html).toContain('<h2>하는 법</h2>');
  expect(html).not.toContain('김치찌개');
});

test('vote page is searchable and gives poll links a preview', () => {
  const html = readFileSync(join(run(), 'vote.html'), 'utf8');
  expect(html).toContain('<title>메뉴 투표 · 뭐 먹을지 같이 고르기 | 먹픽</title>');
  expect(html).not.toContain('noindex');
  expect(html).toContain(`${SITE_ORIGIN}/og/vote.png`);
});

test('each swap page carries the ratios, dishes and links for search', () => {
  const dir = join(run(), 'swap');
  expect(readdirSync(dir).sort()).toEqual(SWAPS.map((x) => `${x.slug}.html`).sort());
  const html = readFileSync(join(dir, '버터-대신.html'), 'utf8');
  expect(html).toContain('<title>버터 대신 쓸 수 있는 재료 3가지 · 비율과 맛 차이 | 먹픽</title>');
  expect(html).toContain('<h2>식용유</h2><p>비율: 버터 10g → 식용유 2작은술</p>');
  expect(html).toContain('<h2>버터가 들어가는 먹픽 메뉴</h2>');
  expect(html).toContain(`<a href="/swap/${encodeURIComponent('굴소스-대신')}">굴소스 대신</a>`);
  expect(html).toContain(`${SITE_ORIGIN}/og/swap/${encodeURIComponent('버터-대신')}.png`);
  expect(html).not.toContain('noindex');
  const index = readFileSync(join(run(), 'swap.html'), 'utf8');
  expect(index).toContain('<title>대체 재료 모음 · 없을 때 대신 쓰는 재료와 비율 | 먹픽</title>');
});

test('each fridge type has its own preview page, kept out of search', () => {
  const dir = join(run(), 'test');
  expect(readdirSync(dir).sort()).toEqual(FRIDGE_TYPES.map((t) => `${t.slug}.html`).sort());
  const html = readFileSync(join(dir, '계란-장인형.html'), 'utf8');
  expect(html).toContain('<meta property="og:title" content="냉장고 유형 테스트 결과: 계란 장인형 | 먹픽" />');
  expect(html).toContain(`<meta property="og:image" content="${SITE_ORIGIN}/og/test/${encodeURIComponent('계란-장인형')}.png" />`);
  expect(html).toContain('<meta name="robots" content="noindex" />');
  expect(html).toContain('<a href="/test">나도 테스트하기</a>');
});

test('pages point to their own large preview picture', () => {
  const html = dishHtml('김치찌개');
  const url = `${SITE_ORIGIN}/og/dish/${encodeURIComponent('김치찌개')}.png`;
  expect(html).toContain(`<meta property="og:image" content="${url}" />`);
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  expect(html).not.toContain('icon-512.png');
  expect(ldOf(html).image).toEqual([url]);
  expect(withHtml('두부')).toContain(`/og/with/${encodeURIComponent('두부')}.png`);
  expect(readFileSync(join(run(), 'today.html'), 'utf8')).toContain(`${SITE_ORIGIN}/og/today.png`);
});

test('home head uses the home picture, and prerendered pages replace it', () => {
  const index = readFileSync('apps/web/index.html', 'utf8');
  const head = index.match(/<!-- home-head:[\s\S]*?<!-- \/home-head -->/)![0];
  expect(head).toContain('<meta property="og:image" content="https://mukpick-1n0.pages.dev/og/home.png" />');
  expect(index.replace(head, '')).not.toContain('og:image');
});

test('with images on, every page gets its picture file', () => {
  const c = structuredClone(cat);
  // 그림 수백 장은 오래 걸리니 메뉴를 몇 개만 남긴 카탈로그로 만든다
  c.dishes = c.dishes.filter((d) => ['김치찌개', '두부김치', '미소시루', '떡국'].includes(d.name));
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-og-'));
  writeFileSync(join(dist, 'index.html'), template);
  const n = prerender(dist, c, { images: true });
  expect(n.images).toBeGreaterThan(10);
  expect(readFileSync(join(dist, 'og', 'dish', '김치찌개.png')).subarray(1, 4).toString()).toBe('PNG');
  expect(readFileSync(join(dist, 'og', 'home.png')).length).toBeGreaterThan(1000);
  expect(readFileSync(join(dist, 'og', 'with', '두부.png')).length).toBeGreaterThan(1000);
});
