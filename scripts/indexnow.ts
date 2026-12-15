// 배포한 뒤 바뀐 페이지 주소를 IndexNow 로 알린다(무료). 빙·네이버 등 IndexNow 에 참여한 검색 엔진이 함께 받는다.
// 구글은 IndexNow 를 쓰지 않는다(구글은 사이트맵과 서치 콘솔로).
//
// - 키 파일: apps/web/public/<KEY>.txt (공개 값이라 저장소에 둔다. 사이트 주인임을 보이는 용도)
// - 바뀐 것만 보낸다: 지난번에 보낸 페이지 내용 지문을 .indexnow-state.json(이 컴퓨터에만, git 제외)에 두고 비교한다.
//   빌드마다 바뀌는 JS·CSS 파일 이름은 지문에서 뺀다.
// - 실패해도 배포는 이미 끝났으므로 경고만 하고 끝낸다(다음 배포 때 다시 보낸다).
//
// 사용: npx tsx scripts/indexnow.ts [--dry-run] [--all]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SITE = 'https://mukpick-1n0.pages.dev';
export const KEY = 'b82fa4cf5545add67e061043b45dec57';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10_000; // IndexNow 한 번에 보낼 수 있는 최대 주소 수

const ROOT = join(import.meta.dirname, '..');
const DIST = join(ROOT, 'apps', 'web', 'dist');
const STATE = join(ROOT, '.indexnow-state.json');

export type State = Record<string, string>;

/** 사이트맵의 주소들 */
export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

/** 주소에 해당하는 미리 만든 HTML 파일(dist 기준 경로). '/' 는 index.html, 나머지는 '<경로>.html' */
export function fileForUrl(url: string): string {
  const path = decodeURIComponent(new URL(url).pathname).replace(/^\/+/, '');
  return path === '' ? 'index.html' : `${path}.html`;
}

/** 페이지 내용 지문. 빌드마다 이름이 바뀌는 /assets/ 파일 주소는 빼고 계산한다 */
export function fingerprint(html: string): string {
  return createHash('sha256').update(html.replace(/\/assets\/[^"')\s]+/g, '/assets/*')).digest('hex').slice(0, 16);
}

/** 지난번과 지문이 다른(또는 처음 보는) 주소 */
export function changedUrls(current: State, previous: State): string[] {
  return Object.keys(current).filter((u) => current[u] !== previous[u]);
}

export function payload(urls: string[]) {
  const host = new URL(SITE).host;
  return { host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const all = process.argv.includes('--all');
  const sitemap = join(DIST, 'sitemap.xml');
  if (!existsSync(sitemap)) { console.warn('[indexnow] dist/sitemap.xml 이 없어 건너뜁니다(먼저 빌드하세요)'); return; }

  const current: State = {};
  for (const url of sitemapUrls(readFileSync(sitemap, 'utf8'))) {
    const file = join(DIST, fileForUrl(url));
    current[url] = existsSync(file) ? fingerprint(readFileSync(file, 'utf8')) : 'missing';
  }
  let previous: State = {};
  try { previous = JSON.parse(readFileSync(STATE, 'utf8')) as State; } catch { /* 처음: 모두 보낸다 */ }
  const urls = all ? Object.keys(current) : changedUrls(current, previous);

  console.log(`[indexnow] 페이지 ${Object.keys(current).length}개 중 바뀐 것 ${urls.length}개`);
  if (urls.length === 0 || dryRun) { if (dryRun) urls.slice(0, 20).forEach((u) => console.log('  ' + decodeURI(u))); return; }

  try {
    // 키 파일이 실제로 올라가 있어야 검색 엔진이 받아 준다
    const keyRes = await fetch(`${SITE}/${KEY}.txt`);
    if (!keyRes.ok || (await keyRes.text()).trim() !== KEY) throw new Error(`키 파일을 못 찾음(${keyRes.status})`);
    for (let i = 0; i < urls.length; i += BATCH) {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload(urls.slice(i, i + BATCH))),
      });
      // 200 받음, 202 받았고 키 확인 중. 그 밖(400·403·422·429)은 실패
      if (res.status !== 200 && res.status !== 202) throw new Error(`IndexNow ${res.status} ${(await res.text()).slice(0, 200)}`);
      console.log(`[indexnow] ${Math.min(i + BATCH, urls.length)}/${urls.length} 보냄 (${res.status})`);
    }
    writeFileSync(STATE, JSON.stringify(current));
  } catch (e) {
    console.warn(`[indexnow] 알리지 못했어요(배포는 끝났어요, 다음 배포 때 다시 보냅니다): ${(e as Error).message}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) void main();
