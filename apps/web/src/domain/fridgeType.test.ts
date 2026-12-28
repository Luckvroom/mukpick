import { byName, cat, cloneCat } from '../test/catalog';
import { parseShare } from './share';
import {
  findFridgeType, FRIDGE_TYPES, fridgeType, FULL_FROM, FULL_SLUG, MINI_SLUG, testGroups, testResultPath, testShareText, testTypePath,
} from './fridgeType';

const pick = (...names: string[]) => names.map(byName);
const typeOf = (...names: string[]) => fridgeType(pick(...names)).slug;

test('each type has a unique slug and its showcase ingredients exist in the catalog', () => {
  expect(new Set(FRIDGE_TYPES.map((t) => t.slug)).size).toBe(FRIDGE_TYPES.length);
  for (const t of FRIDGE_TYPES) for (const n of t.showcase) expect(byName(n), `${t.slug}: ${n}`).toBeTruthy();
});

test('a typical pick lands on each type', () => {
  expect(typeOf('달걀', '두부', '우유', '양파')).toBe('계란-장인형');
  expect(typeOf('브로콜리', '애호박', '당근', '달걀')).toBe('초록-텃밭형');
  expect(typeOf('돼지고기', '소고기', '양파', '대파')).toBe('고기-진심형');
  expect(typeOf('새우', '오징어', '양파', '달걀')).toBe('바다-탐험형');
  expect(typeOf('라면', '햄', '참치캔', '달걀')).toBe('자취-생존형');
  expect(typeOf('김치', '된장', '고추장', '양파')).toBe('한식-지킴이형');
  expect(typeOf('파스타면', '치즈', '토마토소스', '양파')).toBe('양식-브런치형');
  expect(typeOf('딸기', '바나나', '사과', '양파')).toBe('달콤-간식형');
});

test('very few picks are minimal, very many are a full fridge', () => {
  expect(typeOf('달걀')).toBe(MINI_SLUG);
  expect(typeOf('달걀', '김치')).toBe(MINI_SLUG);
  const many = cat.ingredients.filter((i) => i.isActive && !i.isStaple).slice(0, FULL_FROM);
  expect(fridgeType(many).slug).toBe(FULL_SLUG);
});

test('common vegetables alone still give a type (the vegetable one)', () => {
  expect(typeOf('양파', '대파', '마늘')).toBe('초록-텃밭형');
});

test('staples are not counted', () => {
  const c = cloneCat();
  for (const n of ['달걀', '두부']) c.ingredients.find((i) => i.name === n)!.isStaple = true;
  const ings = ['달걀', '두부', '김치'].map((n) => c.ingredients.find((i) => i.name === n)!);
  expect(fridgeType(ings).slug).toBe(MINI_SLUG);
});

test('the result path carries the ingredients and reads back the same type', () => {
  const ings = pick('김치', '된장', '고추장', '두부');
  const t = fridgeType(ings);
  const path = testResultPath(t, ings);
  expect(path.startsWith(testTypePath('한식-지킴이형'))).toBe(true);
  const back = parseShare(cat, new URLSearchParams(path.split('?')[1]).get('i'));
  expect(fridgeType(back)).toBe(t);
  expect(findFridgeType(decodeURIComponent(path.split('?')[0].split('/').pop()!))).toBe(t);
});

test('share text speaks for the owner or for a friend', () => {
  const t = findFridgeType('계란-장인형')!;
  expect(testShareText(t, 7, true)).toBe('내 냉장고는 계란 장인형! 지금 바로 만들 수 있는 메뉴 7개. 너는 무슨 유형?');
  expect(testShareText(t, 0, false)).toBe('이 냉장고는 계란 장인형! 너는 무슨 유형?');
});

test('the picker lists every active ingredient once, by group', () => {
  const all = testGroups(cat).flatMap((g) => g.ingredients);
  expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
  expect(all.length).toBe(cat.ingredients.filter((i) => i.isActive && !i.isStaple).length);
});
