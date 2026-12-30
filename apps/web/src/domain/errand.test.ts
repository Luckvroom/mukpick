import { cat } from '../test/catalog';
import { errandPath, errandShareText, MAX_ERRAND_ITEMS, parseErrand } from './errand';

const byName = (n: string) => cat.ingredients.find((i) => i.name === n)!;

test('the path carries names and what they are for', () => {
  const p = errandPath([byName('양파'), byName('두부')], '김치찌개');
  expect(p).toBe(`/errand?i=${encodeURIComponent('양파,두부')}&for=${encodeURIComponent('김치찌개')}`);
  expect(errandPath([byName('양파')])).toBe(`/errand?i=${encodeURIComponent('양파')}`);
});

test('reading the path skips unknown and repeated names and follows aliases', () => {
  const e = parseErrand(cat, new URLSearchParams({ i: '양파, 계란,없는재료,달걀,양파', for: '  김치찌개 ' }));
  expect(e.items.map((i) => i.name)).toEqual(['양파', '달걀']);
  expect(e.forWhat).toBe('김치찌개');
  expect(parseErrand(cat, new URLSearchParams()).items).toEqual([]);
});

test('long lists are cut', () => {
  const names = cat.ingredients.filter((i) => i.isActive).map((i) => i.name);
  expect(parseErrand(cat, new URLSearchParams({ i: names.join(',') })).items).toHaveLength(Math.min(names.length, MAX_ERRAND_ITEMS));
});

test('share text lists the items', () => {
  expect(errandShareText([byName('양파'), byName('두부')], '김치찌개')).toBe('장보기 부탁해요! 김치찌개 재료 2가지예요.\n양파, 두부\n쿠팡에서 바로 담을 수 있어요:');
});
