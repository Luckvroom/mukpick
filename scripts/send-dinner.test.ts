import { readFileSync } from 'node:fs';
import type { Catalog } from '../apps/web/src/domain/types';
import { deleteSubscription, dinnerPayload, fetchSubscriptions, isAllowedEndpoint, kstDate, pickDinner, sendAll, type Sub } from './send-dinner';

const catalog = JSON.parse(readFileSync(new URL('../apps/web/src/catalog.bundled.json', import.meta.url), 'utf8')) as Catalog;
const sub = (endpoint: string): Sub => ({ endpoint, p256dh: 'B'.repeat(87), auth: 'authsecret12345678' });
const chrome = (n: number) => sub(`https://fcm.googleapis.com/fcm/send/token-${n}`);

describe('kstDate', () => {
  it('uses Korean date (UTC 16:00 is already the next day)', () => {
    expect(kstDate(new Date('2026-12-15T08:00:00Z'))).toBe('2026-12-15');
    expect(kstDate(new Date('2026-12-15T16:00:00Z'))).toBe('2026-12-16');
  });
});

describe('pickDinner', () => {
  it('is the same dish all day and an active one with steps', () => {
    const a = pickDinner(catalog, '2026-12-15');
    expect(a).not.toBeNull();
    expect(pickDinner(catalog, '2026-12-15')?.id).toBe(a?.id);
    expect(a?.isActive).toBe(true);
    expect(a?.steps?.length).toBeGreaterThan(0);
  });
  it('changes over a week', () => {
    const ids = new Set(['10', '11', '12', '13', '14', '15', '16'].map((d) => pickDinner(catalog, `2026-12-${d}`)?.id));
    expect(ids.size).toBeGreaterThan(3);
  });
  it('is null without dishes', () => {
    expect(pickDinner({ ...catalog, dishes: [] }, '2026-12-15')).toBeNull();
  });
});

describe('dinnerPayload', () => {
  it('opens the dish page inside the site', () => {
    const dish = pickDinner(catalog, '2026-12-15')!;
    const p = dinnerPayload(dish);
    expect(p.title).toBe('오늘 저녁 뭐 먹지?');
    expect(p.body).toContain(dish.name);
    expect(p.url).toBe(`/dish/${encodeURIComponent(dish.slug)}`);
  });
  it('falls back to the today page', () => {
    expect(dinnerPayload(null).url).toBe('/today');
  });
});

describe('isAllowedEndpoint', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc123',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QWERTYuiop12345',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ])('allows %s', (e) => expect(isAllowedEndpoint(e)).toBe(true));
  it.each([
    'http://fcm.googleapis.com/fcm/send/abc123',
    'https://fcm.googleapis.com.evil.example/x/abcdef',
    'https://localhost:8080/push/abcdefgh',
    'https://169.254.169.254/latest/meta',
  ])('refuses %s', (e) => expect(isAllowedEndpoint(e)).toBe(false));
});

describe('sendAll', () => {
  it('counts sent, gone (404/410) and other failures, and skips foreign endpoints', async () => {
    const subs = [chrome(1), chrome(2), chrome(3), chrome(4), sub('https://evil.example.com/push/abcdefgh')];
    const seen: string[] = [];
    const r = await sendAll(subs, dinnerPayload(null), async (s, body) => {
      seen.push(s.endpoint);
      expect(JSON.parse(body).url).toBe('/today');
      if (s.endpoint.endsWith('-2')) throw Object.assign(new Error('gone'), { statusCode: 410 });
      if (s.endpoint.endsWith('-3')) throw Object.assign(new Error('nf'), { statusCode: 404 });
      if (s.endpoint.endsWith('-4')) throw Object.assign(new Error('busy'), { statusCode: 429 });
    }, 2);
    expect(r).toEqual({ sent: 1, gone: [chrome(2).endpoint, chrome(3).endpoint], failed: 1, skipped: 1 });
    expect(seen).not.toContain('https://evil.example.com/push/abcdefgh');
  });
});

describe('fetchSubscriptions', () => {
  it('reads every page with Range headers', async () => {
    const all = Array.from({ length: 1500 }, (_, i) => chrome(i));
    const ranges: string[] = [];
    const fetchFn = (async (_url: string, init?: RequestInit) => {
      const range = (init?.headers as Record<string, string>).Range;
      ranges.push(range);
      const [from, to] = range.split('-').map(Number);
      return new Response(JSON.stringify(all.slice(from, to + 1)), { status: 206 });
    }) as typeof fetch;
    const subs = await fetchSubscriptions('https://x.supabase.co/', 'key', fetchFn);
    expect(subs).toHaveLength(1500);
    expect(ranges).toEqual(['0-999', '1000-1999']);
  });
  it('throws on HTTP errors', async () => {
    const fetchFn = (async () => new Response('no', { status: 401 })) as typeof fetch;
    await expect(fetchSubscriptions('https://x.supabase.co', 'key', fetchFn)).rejects.toThrow('401');
  });
});

describe('deleteSubscription', () => {
  it('deletes by exact endpoint (encoded)', async () => {
    let called = '';
    const fetchFn = (async (url: string, init?: RequestInit) => {
      called = `${init?.method} ${url}`;
      return new Response(null, { status: 204 });
    }) as typeof fetch;
    await deleteSubscription('https://x.supabase.co', 'key', 'https://wns2-a.notify.windows.com/w/?token=a&b', fetchFn);
    expect(called).toBe('DELETE https://x.supabase.co/rest/v1/push_subscriptions?endpoint=eq.https%3A%2F%2Fwns2-a.notify.windows.com%2Fw%2F%3Ftoken%3Da%26b');
  });
});
