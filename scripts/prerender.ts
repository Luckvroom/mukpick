// vite build 뒤에 음식별 공개 페이지(검색 노출용)와 sitemap.xml 을 만든다.
// 실행: tsx scripts/prerender.ts <dist 폴더>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Catalog, Dish } from '../apps/web/src/domain/types';

export const SITE_ORIGIN = 'https://mukpick-1n0.pages.dev';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const dishUrl = (d: Dish) => `${SITE_ORIGIN}/dish/${encodeURIComponent(d.slug)}`;

export function renderDishHtml(template: string, dish: Dish, ingredientNames: string[]): string {
  const title = esc(`${dish.name} 레시피와 칼로리 | 먹픽`);
  const desc = esc(`${dish.name} 1인분 약 ${dish.kcalPerServing}kcal. 필요한 재료: ${ingredientNames.join(', ')}.`);
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:url" content="${dishUrl(dish)}" />`,
    `<link rel="canonical" href="${dishUrl(dish)}" />`,
  ].join('\n    ');
  // 사이트 공통 설명은 빼고 음식 설명 하나만 남긴다(둘이면 검색엔진이 공통 설명을 쓸 수 있다)
  return template
    .replace(/[ \t]*<meta name="description"[^>]*>\r?\n?/, '')
    .replace(/<title>[\s\S]*?<\/title>/, head);
}

export function buildSitemap(dishes: Dish[]): string {
  const urls = [`${SITE_ORIGIN}/`, ...dishes.map(dishUrl)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}

export function prerender(dist: string, c: Catalog) {
  const template = readFileSync(join(dist, 'index.html'), 'utf8');
  const names = new Map(c.ingredients.map((i) => [i.id, i.name]));
  const active = c.dishes.filter((d) => d.isActive);
  for (const d of active) {
    const dir = join(dist, 'dish', d.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), renderDishHtml(template, d, d.keyIngredientIds.map((id) => names.get(id) ?? '')));
  }
  writeFileSync(join(dist, 'sitemap.xml'), buildSitemap(active));
  return active.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dist = process.argv[2] ?? 'apps/web/dist';
  const catalogPath = new URL('../apps/web/src/catalog.bundled.json', import.meta.url);
  const n = prerender(dist, JSON.parse(readFileSync(catalogPath, 'utf8')) as Catalog);
  console.log(`prerendered ${n} dish pages`);
}
