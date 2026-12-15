import { COUPANG_SEARCH_WIDGET, EXTRAS, extrasWithLinks, searchWidgetSrc } from './partners';

test('search widget only from coupang partners hosts over https', () => {
  expect(searchWidgetSrc(' https://coupa.ng/abc123 ')).toBe('https://coupa.ng/abc123');
  expect(searchWidgetSrc('https://ads-partners.coupang.com/widgets.html?id=1')).toBe('https://ads-partners.coupang.com/widgets.html?id=1');
  expect(searchWidgetSrc('http://coupa.ng/abc')).toBeNull();
  expect(searchWidgetSrc('https://evil.example/coupa.ng')).toBeNull();
  expect(searchWidgetSrc('')).toBeNull();
});

test('extras keep their order and show only valid partners links', () => {
  const links = { 'zipper-bag': 'https://link.coupang.com/a/z', 'kitchen-towel': 'https://link.coupang.com/a/k', wrap: 'https://www.coupang.com/vp/1' };
  expect(extrasWithLinks(links).map((x) => [x.name, x.url])).toEqual([
    ['키친타월', 'https://link.coupang.com/a/k'],
    ['지퍼백', 'https://link.coupang.com/a/z'],
  ]);
  expect(extrasWithLinks({})).toEqual([]);
});

test('extra keys are unique', () => {
  expect(new Set(EXTRAS.map((x) => x.key)).size).toBe(EXTRAS.length);
});

test('the real config has every extra linked and a valid search widget', () => {
  expect(extrasWithLinks().map((x) => x.key)).toEqual(EXTRAS.map((x) => x.key));
  expect(searchWidgetSrc(COUPANG_SEARCH_WIDGET)).not.toBeNull();
});
