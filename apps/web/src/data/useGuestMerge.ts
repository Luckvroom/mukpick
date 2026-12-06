import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { kstWeekStart } from '../domain/week';
import { localRepos } from './localRepos';
import { mergeGuestIntoAccount } from './merge';
import { remoteRepos } from './remoteRepos';
import { useSession } from './session';

/**
 * 로그인한 상태에서 기기에 비회원 데이터가 남아 있으면 계정으로 옮긴다.
 * 실패하면 기기 데이터를 그대로 두고 다음 로그인 확인(새로고침·재방문) 때 다시 시도한다.
 */
export function useGuestMerge() {
  const { session } = useSession();
  const qc = useQueryClient();
  const tried = useRef<string | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId || tried.current === userId) return;
    tried.current = userId;
    mergeGuestIntoAccount(localRepos(), remoteRepos(userId), kstWeekStart(new Date()))
      .then((r) => { if (r === 'merged') void qc.invalidateQueries(); })
      .catch(() => { /* 다음 방문 때 다시 시도 */ });
  }, [userId, qc]);
}
