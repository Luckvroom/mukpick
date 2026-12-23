import { layoutTitle, OG_H, OG_W, ogSvg, renderOgPng, textWidth } from './og';

const card = { kicker: '한식 · 1인분 약 350kcal', title: '김치찌개', sub: '재료: 김치, 돼지고기', shapes: [{ kind: 'circle' as const, color: '#E8C99B' }] };

test('short titles stay on one big line, long ones wrap to two lines that fit', () => {
  expect(layoutTitle('김치찌개')).toEqual({ size: 92, lines: ['김치찌개'] });
  const long = layoutTitle('아스파라거스, 베이컨으로 만드는 요리 2가지');
  expect(long.lines).toHaveLength(2);
  for (const l of long.lines) expect(textWidth(l, long.size)).toBeLessThanOrEqual(1000);
  const huge = layoutTitle('가'.repeat(60));
  expect(huge.lines).toHaveLength(1);
  expect(huge.lines[0].endsWith('…')).toBe(true);
});

test('the picture carries the brand, kicker, title, sub and shapes; text is escaped', () => {
  const svg = ogSvg({ ...card, title: '<특제> & 찌개' });
  expect(svg).toContain('>먹픽<');
  expect(svg).toContain('한식 · 1인분 약 350kcal');
  expect(svg).toContain('&lt;특제&gt; &amp; 찌개');
  expect(svg).toContain('재료: 김치, 돼지고기');
  expect(svg.match(/<svg/g)).toHaveLength(2);
});

test('two-line titles drop the shapes so nothing overlaps', () => {
  const svg = ogSvg({ ...card, title: '아스파라거스, 베이컨으로 만드는 요리 2가지' });
  expect(svg.match(/<svg/g)).toHaveLength(1);
});

test('renders a 1200x630 png', () => {
  const png = renderOgPng(card);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(OG_W);
  expect(png.readUInt32BE(20)).toBe(OG_H);
});

test('two lines are split as evenly as possible', () => {
  expect(layoutTitle('친구의 냉장고로 만들 수 있는 메뉴').lines).toEqual(['친구의 냉장고로', '만들 수 있는 메뉴']);
});

test('natural break points win over an even split', () => {
  expect(layoutTitle('새해 떡국과 설 음식 추천 15가지').lines).toEqual(['새해 떡국과 설 음식', '추천 15가지']);
  expect(layoutTitle('아스파라거스, 베이컨으로 만드는 요리 2가지').lines[0]).toBe('아스파라거스,');
});
