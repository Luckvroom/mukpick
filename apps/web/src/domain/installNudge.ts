// 홈 화면 추가 안내를 언제 보일지 정한다(순수 함수: 저장은 부르는 쪽이 한다).
// 처음 온 날에는 보이지 않고, 다른 날 다시 왔을 때부터 보인다. "나중에" 를 누르면 14일 동안 숨긴다.

export interface NudgeState { visitDays: number; lastDay: string | null; dismissedAt: string | null }

export const EMPTY_NUDGE: NudgeState = { visitDays: 0, lastDay: null, dismissedAt: null };
export const MIN_VISIT_DAYS = 2;
export const SNOOZE_DAYS = 14;

/** 기기 시간대 기준 날짜 YYYY-MM-DD */
export function dayKey(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** 오늘 방문을 센다(같은 날 여러 번 와도 하루) */
export function recordVisit(s: NudgeState, now: Date): NudgeState {
  const today = dayKey(now);
  return s.lastDay === today ? s : { ...s, visitDays: s.visitDays + 1, lastDay: today };
}

export function shouldNudge(s: NudgeState, now: Date): boolean {
  if (s.visitDays < MIN_VISIT_DAYS) return false;
  if (!s.dismissedAt) return true;
  const since = now.getTime() - new Date(s.dismissedAt).getTime();
  return !(since >= 0 && since < SNOOZE_DAYS * 24 * 60 * 60 * 1000);
}

export function parseNudge(raw: string | null): NudgeState {
  try {
    const v = JSON.parse(raw ?? '') as Partial<NudgeState>;
    return {
      visitDays: Number.isInteger(v.visitDays) && (v.visitDays as number) > 0 ? v.visitDays as number : 0,
      lastDay: typeof v.lastDay === 'string' ? v.lastDay : null,
      dismissedAt: typeof v.dismissedAt === 'string' ? v.dismissedAt : null,
    };
  } catch {
    return EMPTY_NUDGE;
  }
}
