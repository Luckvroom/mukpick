import { externalBrowserHref, inAppBrowser } from './install';

const ua = (s: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(s);
afterEach(() => vi.restoreAllMocks());

test('recognises in-app browsers but not Chrome itself', () => {
  ua('Mozilla/5.0 (Linux; Android 17; SM-F766N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36');
  expect(inAppBrowser()).toBeNull();
  expect(externalBrowserHref('https://mukpick-1n0.pages.dev/today')).toBeNull();
  ua('Mozilla/5.0 (Linux; Android 17; SM-F766N; wv) AppleWebKit/537.36 Chrome/158.0 Mobile Safari/537.36 KAKAOTALK/26.10.1 (INAPP)');
  expect(inAppBrowser()).toBe('kakao');
  ua('Mozilla/5.0 (Linux; Android 17; SM-F766N; wv) AppleWebKit/537.36 Chrome/158.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.0.0)');
  expect(inAppBrowser()).toBe('other');
});

test('other Android in-app browsers open Chrome with an intent link', () => {
  ua('Mozilla/5.0 (Linux; Android 17; SM-F766N; wv) AppleWebKit/537.36 Chrome/158.0 Mobile Safari/537.36 Instagram 400.0');
  expect(externalBrowserHref('https://mukpick-1n0.pages.dev/today?x=1'))
    .toBe('intent://mukpick-1n0.pages.dev/today?x=1#Intent;scheme=https;package=com.android.chrome;end');
});

test('iPhone in-app browsers other than KakaoTalk only get menu guidance', () => {
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0');
  expect(inAppBrowser()).toBe('other');
  expect(externalBrowserHref('https://mukpick-1n0.pages.dev/')).toBeNull();
});
