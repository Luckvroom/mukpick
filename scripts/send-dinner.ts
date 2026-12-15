// 저녁 메뉴 알림 보내기(웹 푸시). GitHub Actions 가 매일 한국 시간 17:00 에 돌린다(.github/workflows/dinner-push.yml).
// 오늘 날짜로 메뉴 하나를 골라 구독한 모든 브라우저에 보내고, 더는 받을 수 없는 주소(404·410)는 지운다.
// 필요한 값(GitHub 비밀): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
import { pathToFileURL } from 'node:url';
import { sendNotification, setVapidDetails } from 'web-push';
import type { Catalog, Dish } from '../apps/web/src/domain/types';
import { fetchLiveCatalog } from './prerender';

export const SITE = 'https://mukpick-1n0.pages.dev';

export interface Sub { endpoint: string; p256dh: string; auth: string }
export interface Payload { title: string; body: string; url: string }

/** 한국 날짜 YYYY-MM-DD */
export function kstDate(now: Date): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 날짜마다 정해지는 오늘의 메뉴(같은 날 다시 돌려도 같은 메뉴). 만드는 순서가 있는 메뉴를 먼저 고른다 */
export function pickDinner(catalog: Catalog, date: string): Dish | null {
  const active = catalog.dishes.filter((d) => d.isActive).sort((a, b) => a.slug.localeCompare(b.slug));
  const withSteps = active.filter((d) => d.steps && d.steps.length > 0);
  const pool = withSteps.length > 0 ? withSteps : active;
  return pool.length > 0 ? pool[hash(`dinner:${date}`) % pool.length] : null;
}

export function dinnerPayload(dish: Dish | null): Payload {
  if (!dish) return { title: '오늘 저녁 뭐 먹지?', body: '먹픽에서 메뉴 하나를 뽑아 보세요.', url: '/today' };
  return {
    title: '오늘 저녁 뭐 먹지?',
    body: `오늘은 ${dish.name} 어때요? 약 ${dish.kcalPerServing}kcal, 만드는 순서까지 바로 볼 수 있어요.`,
    url: `/dish/${encodeURIComponent(dish.slug)}`,
  };
}

/** DB 함수와 같은 규칙: 주요 브라우저 푸시 서버 주소만 */
export function isAllowedEndpoint(endpoint: string): boolean {
  return endpoint.length >= 20 && endpoint.length <= 1000
    && /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//.test(endpoint);
}

function headers(key: string): Record<string, string> {
  return { apikey: key, Authorization: `Bearer ${key}` };
}

/** 구독 전체를 1000개씩 나눠 읽는다 */
export async function fetchSubscriptions(url: string, key: string, fetchFn: typeof fetch = fetch): Promise<Sub[]> {
  const out: Sub[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const res = await fetchFn(`${url.replace(/\/$/, '')}/rest/v1/push_subscriptions?select=endpoint,p256dh,auth&order=created_at,endpoint`, {
      headers: { ...headers(key), Range: `${from}-${from + page - 1}`, 'Range-Unit': 'items' },
    });
    if (!res.ok) throw new Error(`구독 목록을 받지 못했습니다 (HTTP ${res.status})`);
    const rows = await res.json() as Sub[];
    out.push(...rows);
    if (rows.length < page) return out;
  }
}

export async function deleteSubscription(url: string, key: string, endpoint: string, fetchFn: typeof fetch = fetch): Promise<void> {
  const q = new URLSearchParams({ endpoint: `eq.${endpoint}` });
  const res = await fetchFn(`${url.replace(/\/$/, '')}/rest/v1/push_subscriptions?${q}`, { method: 'DELETE', headers: headers(key) });
  if (!res.ok) throw new Error(`구독을 지우지 못했습니다 (HTTP ${res.status})`);
}

export type SendFn = (sub: Sub, body: string) => Promise<void>;

export interface SendResult { sent: number; gone: string[]; failed: number; skipped: number }

/** 여러 개를 한꺼번에(기본 20개씩) 보낸다. 404·410 은 사라진 구독이다 */
export async function sendAll(subs: Sub[], payload: Payload, send: SendFn, concurrency = 20): Promise<SendResult> {
  const r: SendResult = { sent: 0, gone: [], failed: 0, skipped: 0 };
  const body = JSON.stringify(payload);
  const valid = subs.filter((s) => {
    if (isAllowedEndpoint(s.endpoint)) return true;
    r.skipped++;
    return false;
  });
  for (let i = 0; i < valid.length; i += concurrency) {
    await Promise.all(valid.slice(i, i + concurrency).map(async (s) => {
      try {
        await send(s, body);
        r.sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) r.gone.push(s.endpoint);
        else r.failed++;
      }
    }));
  }
  return r;
}

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} 가 없습니다`);
  return v;
}

async function main() {
  const url = need('SUPABASE_URL');
  const key = need('SUPABASE_SERVICE_ROLE_KEY');
  setVapidDetails(SITE, need('VAPID_PUBLIC_KEY'), need('VAPID_PRIVATE_KEY'));

  const date = kstDate(new Date());
  const catalog = await fetchLiveCatalog(url, key);
  const payload = dinnerPayload(pickDinner(catalog, date));
  const subs = await fetchSubscriptions(url, key);

  const send: SendFn = async (s, body) => {
    await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body,
      { TTL: 3 * 60 * 60, urgency: 'normal', topic: 'dinner' });
  };
  const r = await sendAll(subs, payload, send);
  for (const endpoint of r.gone) await deleteSubscription(url, key, endpoint).catch(() => undefined);

  // 알림 주소는 로그에 남기지 않는다
  console.log(`${date} ${payload.url}: ${subs.length} subscriptions, sent ${r.sent}, removed ${r.gone.length}, failed ${r.failed}, skipped ${r.skipped}`);
  // 일부 실패는 괜찮지만 전부 실패하면 알림 메일이 가도록 실패로 끝낸다
  if (subs.length > 0 && r.sent === 0 && r.failed > 0) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}
