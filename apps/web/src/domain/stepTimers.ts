// 요리 모드: 만드는 순서 글에서 "15분", "2~3분", "30초", "1시간" 같은 시간을 찾아 타이머로 만든다.
// "달걀물의 3분의 1" 처럼 나누기를 뜻하는 '분의' 는 시간이 아니므로 뺀다. "2인분" 은 숫자 바로 뒤가 '분' 이 아니라서 걸리지 않는다.

export interface StepTimer {
  /** 타이머 길이(초). 범위("2~3분")는 긴 쪽을 쓴다(덜 익는 것보다 낫다) */
  seconds: number;
  /** 버튼에 쓰는 글: "15분", "2~3분", "30초" */
  label: string;
}

const TIME = /(\d+)(?:\s*[~-]\s*(\d+))?\s*(시간|분|초)(?!의)/g;
const UNIT: Record<string, number> = { 시간: 3600, 분: 60, 초: 1 };
/** 너무 길거나 0 인 값은 타이머로 쓰지 않는다(재우기 "하룻밤" 같은 건 글로만 둔다) */
const MAX_SECONDS = 3 * 3600;

export function stepTimers(text: string): StepTimer[] {
  const out: StepTimer[] = [];
  for (const m of text.matchAll(TIME)) {
    const [, a, b, unit] = m;
    const seconds = Math.max(Number(a), Number(b ?? a)) * UNIT[unit];
    if (seconds <= 0 || seconds > MAX_SECONDS) continue;
    const label = b ? `${a}~${b}${unit}` : `${a}${unit}`;
    if (!out.some((t) => t.label === label)) out.push({ seconds, label });
  }
  return out;
}

/** 남은 시간 "12:05", 한 시간이 넘으면 "1:02:05" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
