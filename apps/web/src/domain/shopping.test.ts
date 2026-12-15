import { cat, ids } from '../test/catalog';
import { shoppingList, shoppingText } from './shopping';
import { planWeek } from './weekly';

const days = planWeek(cat, ids('두부', '김치'), '2026-12-14', 'seed', {});

test('collects what this week needs but the fridge does not have, most used first', () => {
  const list = shoppingList(cat, days);
  const needed = new Set(days.flatMap((d) => d.missIds));
  expect(new Set(list.map((x) => x.ingredient.id))).toEqual(needed);
  for (let i = 1; i < list.length; i++) expect(list[i - 1].uses.length).toBeGreaterThanOrEqual(list[i].uses.length);
  const fridge = new Set(ids('두부', '김치'));
  expect(list.some((x) => fridge.has(x.ingredient.id))).toBe(false);
  expect(list.some((x) => x.ingredient.isStaple)).toBe(false);
});

test('days already past are left out', () => {
  const fromSunday = shoppingList(cat, days, 6);
  expect(new Set(fromSunday.map((x) => x.ingredient.id))).toEqual(new Set(days[6].missIds));
  expect(fromSunday.every((x) => x.uses.every((u) => u.day.weekday === 0))).toBe(true);
});

test('text to share lists items with their days and dishes', () => {
  const list = shoppingList(cat, days);
  const text = shoppingText(list, 'https://x.test/shopping');
  expect(text.split('\n')[0]).toBe('이번 주 장보기 목록');
  const first = list[0];
  expect(text).toContain(`- ${first.ingredient.name} (`);
  expect(text).toContain(first.uses[0].dish.name);
  expect(text.endsWith('https://x.test/shopping')).toBe(true);
});
