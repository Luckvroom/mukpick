import { kstWeekday, kstWeekStart, weekDays } from './week';

test('week starts Monday KST', () => {
  expect(kstWeekStart(new Date('2026-12-06T14:59:59Z'))).toBe('2026-11-30'); // 한국 12/6(일) 23:59
  expect(kstWeekStart(new Date('2026-12-06T15:00:00Z'))).toBe('2026-12-07'); // 한국 12/7(월) 00:00
});

test('uses KST across device timezones', () => {
  const prev = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    const d = new Date('2026-12-06T16:00:00Z'); // LA 일요일 08:00, 한국 월요일 01:00
    expect(d.getDay()).toBe(0); // 기기 기준으로는 일요일
    expect(kstWeekday(d)).toBe(1);
    expect(kstWeekStart(d)).toBe('2026-12-07');
  } finally {
    process.env.TZ = prev;
  }
});

test('weekDays lists Monday to Sunday with dates', () => {
  const w = weekDays('2026-11-30');
  expect(w.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  expect(w[0].date).toBe('2026-11-30');
  expect(w[6].date).toBe('2026-12-06');
});

test('weekDays crosses month and year', () => {
  expect(weekDays('2026-12-28')[6].date).toBe('2027-01-03');
});
