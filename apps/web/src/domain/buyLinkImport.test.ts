import { cloneCat } from '../test/catalog';
import { coupangSearchUrl, planBuyLinks } from './buyLinkImport';

const A = 'https://link.coupang.com/a/aaa';
const B = 'https://link.coupang.com/a/bbb';

test('simple lines with comma, tab or a space before the link', () => {
  const p = planBuyLinks(cloneCat(), `양파, ${A}\n대파\t${B}\n감자 https://link.coupang.com/a/ccc`);
  expect(p.updates.map((u) => [u.item.name, u.url])).toEqual([['양파', A], ['대파', B], ['감자', 'https://link.coupang.com/a/ccc']]);
  expect(p.unknown).toEqual([]);
});

test('the link csv as it is: header skipped, empty link rows reported, search urls ignored', () => {
  const csv = [
    '\uFEFF순위,재료,쓰는 메뉴 수,쿠팡 검색어,쿠팡 검색 주소,파트너스 링크(여기에 붙여 넣기)',
    `1,양파,45,양파,https://www.coupang.com/np/search?q=%EC%96%91%ED%8C%8C,${A}`,
    '2,달걀,38,달걀,https://www.coupang.com/np/search?q=%EB%8B%AC%EA%B1%80,',
    `3,"두부",20,두부,https://www.coupang.com/np/search?q=x,"${B}"`,
  ].join('\r\n');
  const p = planBuyLinks(cloneCat(), csv);
  expect(p.updates.map((u) => u.item.name)).toEqual(['양파', '두부']);
  expect(p.empty).toEqual(['달걀']);
  expect(p.unknown).toEqual([]);
});

test('same link stays, a different link replaces, last line wins', () => {
  const c = cloneCat();
  for (const i of c.ingredients) { if (i.name === '양파') i.buyUrl = A; if (i.name === '대파') i.buyUrl = A; }
  const p = planBuyLinks(c, `양파,${A}\n대파,${A}\n대파,${B}`);
  expect(p.same).toEqual(['양파']);
  expect(p.updates).toMatchObject([{ item: { name: '대파' }, url: B, replaces: A }]);
});

test('unknown names and links that are not partners links are reported, not saved', () => {
  const p = planBuyLinks(cloneCat(), `없는재료,${A}\n12,${B}\n양파,https://link.coupang.com/a/${'x'.repeat(400)}\n대파,https://www.coupang.com/vp/products/1`);
  expect(p.updates).toEqual([]);
  expect(p.unknown).toEqual(['없는재료', B]);
  expect(p.invalid).toEqual(['양파']);
  expect(p.empty).toEqual(['대파']);
});

test('aliases find the ingredient', () => {
  const c = cloneCat();
  const [alias, id] = Object.entries(c.aliases)[0];
  const p = planBuyLinks(c, `${alias},${A}`);
  expect(p.updates[0].item.id).toBe(id);
});

test('search url for finding a product', () => {
  expect(coupangSearchUrl('대파')).toBe('https://www.coupang.com/np/search?q=%EB%8C%80%ED%8C%8C');
});

test('meal kit links match dish names, with or without the word 밀키트', async () => {
  const { planKitLinks } = await import('./buyLinkImport');
  const cat = cloneCat();
  const [a, b] = [cat.dishes[0], cat.dishes[1]];
  const p = planKitLinks(cat, `순위,메뉴,파트너스 링크\n1,${a.name} 밀키트,https://link.coupang.com/a/kit1\n2,${b.slug},https://link.coupang.com/a/kit2\n3,없는메뉴,https://link.coupang.com/a/kit3\n4,${cat.dishes[2].name},`);
  expect(p.updates.map((u) => [u.item.name, u.url])).toEqual([[a.name, 'https://link.coupang.com/a/kit1'], [b.name, 'https://link.coupang.com/a/kit2']]);
  expect(p.unknown).toEqual(['없는메뉴']);
  expect(p.empty).toEqual([cat.dishes[2].name]);
});
