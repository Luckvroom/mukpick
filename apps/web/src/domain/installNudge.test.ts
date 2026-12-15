import { EMPTY_NUDGE, parseNudge, recordVisit, shouldNudge } from './installNudge';

const d = (s: string) => new Date(s);

test('first day never nudges, a later day does', () => {
  const day1 = recordVisit(EMPTY_NUDGE, d('2026-12-14T19:00:00'));
  expect(shouldNudge(day1, d('2026-12-14T20:00:00'))).toBe(false);
  // 같은 날 다시 와도 하루로 센다
  const again = recordVisit(day1, d('2026-12-14T22:00:00'));
  expect(again.visitDays).toBe(1);
  const day2 = recordVisit(again, d('2026-12-15T08:00:00'));
  expect(day2.visitDays).toBe(2);
  expect(shouldNudge(day2, d('2026-12-15T08:00:00'))).toBe(true);
});

test('"later" hides it for 14 days', () => {
  const s = { visitDays: 3, lastDay: '2026-12-15', dismissedAt: d('2026-12-15T08:00:00').toISOString() };
  expect(shouldNudge(s, d('2026-12-28T08:00:00'))).toBe(false);
  expect(shouldNudge(s, d('2026-12-29T08:00:01'))).toBe(true);
});

test('broken storage falls back to empty', () => {
  expect(parseNudge(null)).toEqual(EMPTY_NUDGE);
  expect(parseNudge('{oops')).toEqual(EMPTY_NUDGE);
  expect(parseNudge('{"visitDays":-3,"lastDay":5}')).toEqual(EMPTY_NUDGE);
  expect(parseNudge('{"visitDays":2,"lastDay":"2026-12-15","dismissedAt":null}')).toEqual({ visitDays: 2, lastDay: '2026-12-15', dismissedAt: null });
});
