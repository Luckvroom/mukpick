import { normalizeBuyUrl } from './buyLink';

test('trims and accepts partners links', () => expect(normalizeBuyUrl('  https://link.coupang.com/a/abc  ')).toBe('https://link.coupang.com/a/abc'));

test('empty means no link', () => expect(normalizeBuyUrl('   ')).toBeNull());

test.each([
  'https://www.coupang.com/vp/products/1',
  'http://link.coupang.com/a/abc',
  'https://link.coupang.com/',
  'https://link.coupang.com/a/a b',
  'https://link.coupang.com/' + 'a'.repeat(300),
])('rejects %s', (u) => expect(normalizeBuyUrl(u)).toBe('invalid'));
