/**
 * 오늘 쿠팡에서 본 재료(이 기기에만). 휴대폰에서 쿠팡 앱·탭을 오가다 돌아왔을 때
 * 어디까지 봤는지 보이게 하고, 다음에 볼 재료를 고른다. 날짜(한국 시간)가 바뀌면 새로 시작한다.
 */
export interface BuySeen { day: string; ids: string[] }

export const BUY_SEEN_KEY = 'buy.seen';

/** 저장된 글을 읽는다. 다른 날 기록이거나 깨졌으면 빈 기록 */
export function parseBuySeen(raw: string | null, today: string): BuySeen {
  try {
    const v = JSON.parse(raw ?? '') as Partial<BuySeen>;
    if (v && v.day === today && Array.isArray(v.ids)) return { day: today, ids: v.ids.filter((x): x is string => typeof x === 'string') };
  } catch { /* 빈 기록 */ }
  return { day: today, ids: [] };
}

/** 본 재료를 더한다(이미 있으면 그대로) */
export function addBuySeen(s: BuySeen, id: string, today: string): BuySeen {
  const base = s.day === today ? s.ids : [];
  return { day: today, ids: base.includes(id) ? base : [...base, id] };
}

export interface BuyProgress<T> {
  /** 아직 안 본 첫 재료(다 봤으면 null) */
  next: T | null;
  /** 이 목록에서 본 개수 */
  seen: number;
  total: number;
}

/** 목록 순서대로 아직 안 본 다음 재료와 진행 정도 */
export function buyProgress<T extends { id: string }>(items: T[], seenIds: ReadonlySet<string>): BuyProgress<T> {
  const seen = items.filter((i) => seenIds.has(i.id)).length;
  return { next: items.find((i) => !seenIds.has(i.id)) ?? null, seen, total: items.length };
}
