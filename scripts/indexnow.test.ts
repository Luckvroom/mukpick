import { existsSync, readFileSync } from 'node:fs';
import { changedUrls, fileForUrl, fingerprint, KEY, payload, SITE, sitemapUrls } from './indexnow';

test('the key file in public holds exactly the key', () => {
  const p = new URL(`../apps/web/public/${KEY}.txt`, import.meta.url);
  expect(existsSync(p)).toBe(true);
  expect(readFileSync(p, 'utf8')).toBe(KEY);
  expect(KEY).toMatch(/^[a-f0-9]{32}$/);
});

test('reads urls from the sitemap', () => {
  const xml = `<urlset><url><loc>${SITE}/</loc></url>\n<url><loc>${SITE}/dish/%EA%B9%80%EC%B9%98</loc></url></urlset>`;
  expect(sitemapUrls(xml)).toEqual([`${SITE}/`, `${SITE}/dish/%EA%B9%80%EC%B9%98`]);
});

test('maps urls to the prerendered files', () => {
  expect(fileForUrl(`${SITE}/`)).toBe('index.html');
  expect(fileForUrl(`${SITE}/today`)).toBe('today.html');
  expect(fileForUrl(`${SITE}/dish/%EA%B9%80%EC%B9%98-%EC%B0%8C%EA%B0%9C`)).toBe('dish/김치-찌개.html');
});

test('a rebuild with new asset names is not a change, new text is', () => {
  const a = '<script src="/assets/index-AAA.js"></script><link href="/assets/index-B1.css"><h1>김치찌개</h1>';
  const b = '<script src="/assets/index-ZZZ.js"></script><link href="/assets/index-C2.css"><h1>김치찌개</h1>';
  expect(fingerprint(a)).toBe(fingerprint(b));
  expect(fingerprint(b.replace('김치찌개', '된장찌개'))).not.toBe(fingerprint(a));
});

test('only new or changed pages are sent', () => {
  expect(changedUrls({ a: '1', b: '2', c: '3' }, { a: '1', b: 'x' })).toEqual(['b', 'c']);
  expect(changedUrls({ a: '1' }, { a: '1', gone: '9' })).toEqual([]);
});

test('payload names the host, key and key file', () => {
  expect(payload(['u'])).toEqual({ host: 'mukpick-1n0.pages.dev', key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: ['u'] });
});
