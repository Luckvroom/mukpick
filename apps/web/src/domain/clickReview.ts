// 관리자 '쿠팡 클릭' 자리 점검: 화면(자리)마다 재료·밀키트 클릭을 합쳐, 키울 자리와 정리할 자리를 알려 준다.
// 데이터가 MIN_DAYS 일보다 적으면 판단하지 않는다(며칠치로는 우연이 커서).

export const MIN_DAYS = 14;

export type Verdict = 'collecting' | 'grow' | 'ok' | 'low' | 'none';

export interface PlaceReview { place: string; buy: number; kit: number; total: number; share: number; verdict: Verdict }

export const VERDICT_TEXT: Record<Verdict, string> = {
  collecting: '모으는 중',
  grow: '잘 눌림: 키우기',
  ok: '보통',
  low: '적게 눌림: 위치·문구 바꿔 보기',
  none: '안 눌림: 정리 후보',
};

/** 오늘(YYYY-MM-DD)까지 since 부터 며칠치인지(같은 날이면 1) */
export function daysOfData(since: string | null, today: string): number {
  if (!since) return 0;
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${since}T00:00:00Z`);
  return Number.isFinite(ms) && ms >= 0 ? Math.floor(ms / 86400000) + 1 : 0;
}

export function reviewPlaces(
  places: string[],
  buy: { place: string; clicks: number }[],
  kit: { place: string; clicks: number }[],
  days: number,
): PlaceReview[] {
  const sum = (rows: { place: string; clicks: number }[], p: string) => rows.filter((r) => r.place === p).reduce((s, r) => s + r.clicks, 0);
  const rows = places.map((place) => ({ place, buy: sum(buy, place), kit: sum(kit, place) }));
  const grand = rows.reduce((s, r) => s + r.buy + r.kit, 0);
  return rows
    .map((r) => {
      const total = r.buy + r.kit;
      const share = grand ? total / grand : 0;
      // 고르게 나뉘었을 때의 몫과 견준다: 두 배 이상이면 키우고, 1/4 아래면 적다
      const even = 1 / places.length;
      const verdict: Verdict = days < MIN_DAYS || grand === 0 ? 'collecting'
        : total === 0 ? 'none'
          : share >= even * 2 ? 'grow'
            : share < even / 4 ? 'low' : 'ok';
      return { ...r, total, share, verdict };
    })
    .sort((a, b) => b.total - a.total);
}
