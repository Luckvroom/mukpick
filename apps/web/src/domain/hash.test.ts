import { fnv1a32 } from './hash';

test('fnv1a32 known vectors', () => {
  expect(fnv1a32('')).toBe(2166136261);
  expect(fnv1a32('a')).toBe(0xe40c292c);
  expect(fnv1a32('foobar')).toBe(0xbf9cf968);
});
test('hashes by code point', () => {
  expect(fnv1a32('김')).toBe(fnv1a32('김'.normalize('NFC')));
  expect(fnv1a32('김')).not.toBe(fnv1a32('김'.normalize('NFD')));
});
