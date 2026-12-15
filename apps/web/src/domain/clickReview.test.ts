import { daysOfData, reviewPlaces } from './clickReview';

const places = ['results', 'dish', 'shopping', 'cup'];

test('counts days of data including today', () => {
  expect(daysOfData(null, '2026-12-16')).toBe(0);
  expect(daysOfData('2026-12-16', '2026-12-16')).toBe(1);
  expect(daysOfData('2026-12-01', '2026-12-16')).toBe(16);
});

test('does not judge with less than two weeks of data', () => {
  const r = reviewPlaces(places, [{ place: 'dish', clicks: 50 }], [], 5);
  expect(r.every((x) => x.verdict === 'collecting')).toBe(true);
  expect(r[0]).toMatchObject({ place: 'dish', total: 50, share: 1 });
});

test('with enough data: grow, ok, low and none, kit clicks included', () => {
  const r = reviewPlaces(places,
    [{ place: 'results', clicks: 60 }, { place: 'dish', clicks: 20 }, { place: 'shopping', clicks: 3 }],
    [{ place: 'dish', clicks: 15 }, { place: 'cup', clicks: 2 }], 20);
  const by = Object.fromEntries(r.map((x) => [x.place, x]));
  expect(by.results.verdict).toBe('grow');
  expect(by.dish).toMatchObject({ buy: 20, kit: 15, total: 35, verdict: 'ok' });
  expect(by.shopping.verdict).toBe('low');
  expect(by.cup.verdict).toBe('low');
  expect(reviewPlaces([...places, 'today'], [{ place: 'results', clicks: 5 }], [], 30).find((x) => x.place === 'today')!.verdict).toBe('none');
  expect(r.map((x) => x.place)).toEqual(['results', 'dish', 'shopping', 'cup']);
});
