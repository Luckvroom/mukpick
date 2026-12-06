import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { kstWeekStart } from '../domain/week';
import { recordAgeConfirmation } from './auth';
import { localRepos } from './localRepos';
import { mergeGuestIntoAccount } from './merge';
import { remoteRepos } from './remoteRepos';
import { useSession } from './session';

export interface AfterLoginDeps {
  recordAge(userId: string): Promise<void>;
  merge(userId: string): Promise<'merged' | 'nothing'>;
}
const defaultDeps: AfterLoginDeps = {
  recordAge: recordAgeConfirmation,
  merge: (userId) => mergeGuestIntoAccount(localRepos(), remoteRepos(userId), kstWeekStart(new Date())),
};

/**
 * 로그인한 상태가 되면 한 번: 로그인 화면에서 한 14세 확인을 저장하고, 기기에 남은 비회원 데이터를 계정으로 옮긴다.
 * 어느 주소로 돌아오든 앱 셸에서 실행한다. 실패하면 기기 데이터를 그대로 두고 다음 방문 때 다시 시도한다.
 */
export function useAfterLogin(deps: AfterLoginDeps = defaultDeps) {
  const { session } = useSession();
  const qc = useQueryClient();
  const done = useRef<string | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId || done.current === userId) return;
    done.current = userId;
    void (async () => {
      await deps.recordAge(userId).catch(() => undefined);
      const r = await deps.merge(userId).catch(() => 'nothing' as const);
      if (r === 'merged') void qc.invalidateQueries();
    })();
  }, [userId, qc, deps]);
}
