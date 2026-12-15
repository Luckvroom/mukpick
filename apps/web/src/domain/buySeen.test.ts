import { addBuySeen, buyProgress, parseBuySeen } from './buySeen';

test('reads today and drops other days or broken data', () => {
  expect(parseBuySeen('{"day":"2026-12-15","ids":["a","b"]}', '2026-12-15')).toEqual({ day: '2026-12-15', ids: ['a', 'b'] });
  expect(parseBuySeen('{"day":"2026-12-14","ids":["a"]}', '2026-12-15')).toEqual({ day: '2026-12-15', ids: [] });
  expect(parseBuySeen('not json', '2026-12-15').ids).toEqual([]);
  expect(parseBuySeen(null, '2026-12-15').ids).toEqual([]);
  expect(parseBuySeen('{"day":"2026-12-15","ids":["a",3]}', '2026-12-15').ids).toEqual(['a']);
});

test('adds once and starts over on a new day', () => {
  const s = addBuySeen({ day: '2026-12-15', ids: ['a'] }, 'a', '2026-12-15');
  expect(s.ids).toEqual(['a']);
  expect(addBuySeen(s, 'b', '2026-12-15').ids).toEqual(['a', 'b']);
  expect(addBuySeen(s, 'b', '2026-12-16')).toEqual({ day: '2026-12-16', ids: ['b'] });
});

test('next is the first unseen item in list order', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  expect(buyProgress(items, new Set(['a', 'x']))).toEqual({ next: { id: 'b' }, seen: 1, total: 3 });
  expect(buyProgress(items, new Set(['b']))).toEqual({ next: { id: 'a' }, seen: 1, total: 3 });
  expect(buyProgress(items, new Set(['a', 'b', 'c']))).toEqual({ next: null, seen: 3, total: 3 });
});
