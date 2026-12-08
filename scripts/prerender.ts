// vite build 뒤에 검색 노출용 공개 페이지(음식별, 재료별)와 sitemap.xml 을 만든다.
// 실행: tsx scripts/prerender.ts <dist 폴더>
//
// 페이지마다 제목·설명뿐 아니라 본문(재료, 만드는 순서, 메뉴 목록)도 HTML 에 넣는다.
// 자바스크립트를 돌리지 않는 검색엔진도 내용을 읽게 하려는 것이고, 앱이 뜨면 같은 내용의 화면으로 바뀐다.
// 파일은 dish/<이름>.html 로 쓴다. Cloudflare Pages 가 /dish/<이름> 주소에서 바로 내주므로
// (<이름>/index.html 로 쓰면 끝에 '/' 를 붙인 주소로 한 번 넘긴다) 대표 주소와 공유되는 주소가 같아진다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Catalog, Dish } from '../apps/web/src/domain/types';
import {
  relatedWithPages, withPages, withPagesForDish, withParticle, withPath, withTitle, type WithPage,
} from '../apps/web/src/domain/withPages';

export const SITE_ORIGIN = 'https://mukpick-1n0.pages.dev';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// 구조화 데이터 안의 '<' 는 \u003c 로 바꿔 </script> 로 끊기지 않게 한다
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

export const dishPath = (d: Dish) => `/dish/${encodeURIComponent(d.slug)}`;
export const dishUrl = (d: Dish) => `${SITE_ORIGIN}${dishPath(d)}`;
export const withUrl = (p: WithPage) => `${SITE_ORIGIN}${withPath(p.slug)}`;

const ROOT = '<div id="root"></div>';

interface PageParts { title: string; desc: string; url: string; type: 'article' | 'website'; body: string; data: unknown }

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
    `<link rel="canonical" href="${p.url}" />`,
    jsonLd(p.data),
  ].join('\n    ');
  const shell = `<div id="root"><header><a href="/">먹픽</a> 냉장고에 있는 걸로 뭐 해 먹지?</header><main>${p.body}</main></div>`;
  // 사이트 공통 설명은 빼고 페이지 설명 하나만 남긴다(둘이면 검색엔진이 공통 설명을 쓸 수 있다).
  // 바꿔 넣는 글에 '$' 가 있어도 그대로 들어가도록 함수로 넘긴다
  return template
    .replace(/[ \t]*<meta name="description"[^>]*>\r?\n?/, '')
    .replace(/<title>[\s\S]*?<\/title>/, () => head)
    .replace(ROOT, () => shell);
}

const list = (tag: 'ul' | 'ol', items: string[]) => `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
const kcalLine = (d: Dish) => `1인분 약 ${d.kcalPerServing}kcal${d.kcalNote ? `, ${d.kcalNote}` : ''}`;

export function renderDishHtml(template: string, dish: Dish, c: Catalog): string {
  const nameOf = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const names = (ids: string[]) => ids.map((id) => nameOf.get(id)).filter((n): n is string => !!n);
  const key = names(dish.keyIngredientIds);
  const all = [...key, ...names(dish.optionalIngredientIds)];
  const catName = c.categories.find((x) => x.id === dish.categoryId)?.name ?? '';
  const steps = dish.steps ?? [];
  const more = withPagesForDish(c, dish);
  const desc = `${dish.name} 1인분 약 ${dish.kcalPerServing}kcal. 필요한 재료: ${key.join(', ')}.`;

  const body = [
    '<article>',
    catName && `<p>${esc(catName)}</p>`,
    `<h1>${esc(dish.name)}</h1>`,
    `<p>${esc(kcalLine(dish))}</p>`,
    '<h2>재료</h2>',
    list('ul', all.map(esc)),
    steps.length > 0 && `<h2>만드는 순서</h2>${list('ol', steps.map(esc))}`,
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
    author: { '@type': 'Organization', name: '먹픽' },
    ...(catName ? { recipeCategory: catName } : {}),
    recipeYield: '1인분',
    recipeIngredient: all,
    nutrition: { '@type': 'NutritionInformation', calories: `${dish.kcalPerServing} kcal`, servingSize: '1인분' },
    ...(steps.length ? { recipeInstructions: steps.map((text) => ({ '@type': 'HowToStep', text })) } : {}),
  };

  return renderPage(template, { title: `${dish.name} 레시피와 칼로리 | 먹픽`, desc, url: dishUrl(dish), type: 'article', body, data });
}

export function renderWithHtml(template: string, page: WithPage, c: Catalog): string {
  const nameOf = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const own = new Set(page.ingredients.map((i) => i.id));
  const catName = (id: string) => c.categories.find((x) => x.id === id)?.name ?? '';
  const names = page.ingredients.map((i) => i.name);
  const title = withTitle(page);
  const shown = page.dishes.slice(0, 5).map((d) => d.name).join(', ');
  const desc = `${names.join(', ')}${withParticle(names[names.length - 1])} 만들 수 있는 메뉴 ${page.dishes.length}가지: ${shown}${page.dishes.length > 5 ? ' 등' : ''}. 더 필요한 재료와 1인분 칼로리를 함께 볼 수 있어요.`;
  const related = relatedWithPages(c, page);

  const body = [
    '<article>',
    `<h1>${esc(title)}</h1>`,
    '<p>더 필요한 재료와 1인분 칼로리를 함께 정리했어요. 메뉴를 누르면 만드는 순서를 볼 수 있어요.</p>',
    list('ol', page.dishes.map((d) => {
      const others = d.keyIngredientIds.filter((id) => !own.has(id)).map((id) => nameOf.get(id)).filter((n): n is string => !!n);
      return `<h2><a href="${dishPath(d)}">${esc(d.name)}</a></h2>`
        + `<p>${esc([catName(d.categoryId), kcalLine(d)].filter(Boolean).join(', '))}</p>`
        + `<p>${esc(others.length ? `더 필요한 재료: ${others.join(', ')}` : '다른 재료 없이 만들 수 있어요')}</p>`;
    })),
    related.length > 0 && `<h2>${page.ingredients.length === 1 ? '다른 재료와 함께' : '재료 하나씩 보기'}</h2>${list('ul', related.map((p) =>
      `<a href="${withPath(p.slug)}">${esc(withTitle(p))}</a>`))}`,
    '<p><a href="/">내 냉장고 재료로 찾기</a></p>',
    '</article>',
  ].filter(Boolean).join('');

  const data = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: title,
    numberOfItems: page.dishes.length,
    itemListElement: page.dishes.map((d, n) => ({ '@type': 'ListItem', position: n + 1, name: d.name, url: dishUrl(d) })),
  };

  return renderPage(template, { title: `${title} | 먹픽`, desc, url: withUrl(page), type: 'website', body, data });
}

export function buildSitemap(dishes: Dish[], pages: WithPage[] = []): string {
  const urls = [`${SITE_ORIGIN}/`, ...dishes.map(dishUrl), ...pages.map(withUrl)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export function prerender(dist: string, c: Catalog) {
  const template = readFileSync(join(dist, 'index.html'), 'utf8');
  const active = c.dishes.filter((d) => d.isActive);
  const pages = withPages(c);
  mkdirSync(join(dist, 'dish'), { recursive: true });
  mkdirSync(join(dist, 'with'), { recursive: true });
  for (const d of active) writeFileSync(join(dist, 'dish', `${d.slug}.html`), renderDishHtml(template, d, c));
  for (const p of pages) writeFileSync(join(dist, 'with', `${p.slug}.html`), renderWithHtml(template, p, c));
  writeFileSync(join(dist, 'sitemap.xml'), buildSitemap(active, pages));
  return { dishes: active.length, withPages: pages.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2] ?? 'apps/web/dist';
  const catalogPath = new URL('../apps/web/src/catalog.bundled.json', import.meta.url);
  const n = prerender(dist, JSON.parse(readFileSync(catalogPath, 'utf8')) as Catalog);
  console.log(`prerendered ${n.dishes} dish pages, ${n.withPages} ingredient pages`);
}
