import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Catalog } from '../apps/web/src/domain/types';
import { prerender, SITE_ORIGIN } from './prerender';

const cat = JSON.parse(readFileSync('shared/fixtures/catalog.json', 'utf8')) as Catalog;
const template = '<!doctype html><html lang="ko"><head><meta charset="UTF-8" /><title>먹픽 — 냉장고 재료로 메뉴 찾기</title></head><body><div id="root"></div></body></html>';

function run(c: Catalog = cat) {
  const dist = mkdtempSync(join(tmpdir(), 'mukpick-'));
  writeFileSync(join(dist, 'index.html'), template);
  prerender(dist, c);
  return dist;
}

test('writes one page per active dish', () => {
  const dist = run();
  expect(readdirSync(join(dist, 'dish'))).toHaveLength(71);
});

test('dish page has title, description, og and canonical', () => {
  const html = readFileSync(join(run(), 'dish', '김치찌개', 'index.html'), 'utf8');
  expect(html).toContain('<title>김치찌개 레시피와 칼로리 | 먹픽</title>');
  expect(html).toContain('<meta name="description" content="김치찌개 1인분 약 350kcal. 필요한 재료: 김치, 돼지고기, 두부, 대파, 양파." />');
  expect(html).toContain('<meta property="og:title" content="김치찌개 레시피와 칼로리 | 먹픽" />');
  expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/dish/%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C" />`);
  expect(html).toContain('<div id="root"></div>');
});

test('sitemap lists home and every dish', () => {
  const xml = readFileSync(join(run(), 'sitemap.xml'), 'utf8');
  expect(xml.match(/<loc>/g)).toHaveLength(72);
  expect(xml).toContain(`<loc>${SITE_ORIGIN}/</loc>`);
});

test('inactive dishes are skipped and html is escaped', () => {
  const c = structuredClone(cat);
  c.dishes[0].isActive = false;
  c.dishes[1].name = '감자 "튀김" <특제>';
  c.dishes[1].slug = 'special';
  const dist = run(c);
  expect(readdirSync(join(dist, 'dish'))).toHaveLength(70);
  expect(readFileSync(join(dist, 'dish', 'special', 'index.html'), 'utf8')).toContain('감자 &quot;튀김&quot; &lt;특제&gt;');
});
