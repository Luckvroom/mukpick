import { useSyncExternalStore } from 'react';
import { addBuySeen, BUY_SEEN_KEY, parseBuySeen } from '../../domain/buySeen';
import { kstToday } from '../../domain/week';

// 한 화면의 여러 쿠팡 버튼과 '다음 재료' 막대가 같은 기록을 보도록 하나의 저장소로 둔다
const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cacheDay = '';
let cacheIds: ReadonlySet<string> = new Set();

function readRaw(): string | null {
  try { return localStorage.getItem(BUY_SEEN_KEY); } catch { return null; }
}

function snapshot(): ReadonlySet<string> {
  const raw = readRaw();
  const today = kstToday(new Date());
  if (raw !== cacheRaw || today !== cacheDay) {
    cacheRaw = raw;
    cacheDay = today;
    cacheIds = new Set(parseBuySeen(raw, today).ids);
  }
  return cacheIds;
}

const notify = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  if (listeners.size === 1) {
    // 다른 탭에서 본 것, 쿠팡에서 돌아온 순간(날짜가 바뀌었을 수도 있다)을 다시 읽는다
    window.addEventListener('storage', notify);
    window.addEventListener('pageshow', notify);
    document.addEventListener('visibilitychange', notify);
  }
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) {
      window.removeEventListener('storage', notify);
      window.removeEventListener('pageshow', notify);
      document.removeEventListener('visibilitychange', notify);
    }
  };
}

/** 오늘 쿠팡에서 본 재료로 표시한다 */
export function markBuySeen(id: string): void {
  const today = kstToday(new Date());
  const next = addBuySeen(parseBuySeen(readRaw(), today), id, today);
  try { localStorage.setItem(BUY_SEEN_KEY, JSON.stringify(next)); } catch { /* 저장 못 하면 표시만 안 남는다 */ }
  notify();
}

/** 오늘 쿠팡에서 본 재료 id */
export function useBuySeen(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, snapshot, () => cacheIds);
}
