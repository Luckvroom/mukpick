import { readFileSync } from 'node:fs';

// 로그인 후 돌아오는 주소에는 ?next=... 가 붙는다. Supabase 허용 목록은 글자 그대로 비교하므로
// 끝에 ** 가 없으면 그 주소가 거부되고 기본 주소(site_url)로 가서 /auth/callback 이 실행되지 않는다.
test('auth redirect allow-list accepts the callback with a query string', () => {
  const src = readFileSync('supabase/config.jsonc', 'utf8');
  const m = /"additional_redirect_urls":\s*\[([^\]]*)\]/.exec(src);
  const urls = JSON.parse(`[${m![1]}]`) as string[];
  expect(urls.length).toBeGreaterThan(0);
  for (const u of urls) expect(u).toMatch(/\/auth\/callback\*\*$/);
  expect(urls).toContain('https://mukpick-1n0.pages.dev/auth/callback**');
});
