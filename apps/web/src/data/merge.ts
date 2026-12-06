import { clearGuestData } from './localRepos';
import type { Repos } from './repos';

/**
 * 로그인 직후: 비회원으로 넣은 냉장고·즐겨찾기·이번 주 선택을 계정에 더한다.
 * 모두 성공한 뒤에만 기기 데이터를 지운다. 실패하면 던지고 기기 데이터는 그대로(다음 로그인 확인 때 다시 시도).
 * 같은 요일 선택은 계정 쪽을 유지한다.
 */
export async function mergeGuestIntoAccount(local: Repos, remote: Repos, weekStart: string,
  clearLocal: () => Promise<void> = clearGuestData): Promise<'merged' | 'nothing'> {
  const [fridge, favorites, picks] = await Promise.all([local.fridge.list(), local.favorites.list(), local.weeklyPicks.get(weekStart)]);
  const pickEntries = Object.entries(picks).filter((e): e is [string, string] => typeof e[1] === 'string');
  if (!fridge.length && !favorites.length && !pickEntries.length) return 'nothing';

  for (const item of fridge) await remote.fridge.add(item);
  for (const id of favorites) await remote.favorites.add(id);
  if (pickEntries.length) {
    const existing = await remote.weeklyPicks.get(weekStart);
    for (const [day, dishId] of pickEntries) if (!existing[Number(day)]) await remote.weeklyPicks.set(weekStart, Number(day), dishId);
  }
  await clearLocal();
  return 'merged';
}
