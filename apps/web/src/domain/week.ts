import type { Weekday } from './types';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000; // 한국은 일광 절약 시간이 없다
const DAY_MS = 24 * 60 * 60 * 1000;

const kst = (now: Date) => new Date(now.getTime() + KST_OFFSET_MS); // UTC 필드로 한국 시각을 읽는다
const ymd = (d: Date) => d.toISOString().slice(0, 10);

export function kstWeekday(now: Date): Weekday {
  return kst(now).getUTCDay() as Weekday;
}

export function kstWeekStart(now: Date): string {
  const k = kst(now);
  const sinceMonday = (k.getUTCDay() + 6) % 7;
  return ymd(new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - sinceMonday * DAY_MS));
}

export function kstToday(now: Date): string {
  return ymd(kst(now));
}

export function weekDays(weekStart: string): { weekday: Weekday; date: string }[] {
  const start = Date.parse(`${weekStart}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => ({ weekday: ((i + 1) % 7) as Weekday, date: ymd(new Date(start + i * DAY_MS)) }));
}
