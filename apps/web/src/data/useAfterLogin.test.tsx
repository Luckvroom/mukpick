import { waitFor } from '@testing-library/react';
import { guestAuth, renderApp, userAuth } from '../test/render';
import { useAfterLogin, type AfterLoginDeps } from './useAfterLogin';

const deps = () => {
  const calls: string[] = [];
  const d: AfterLoginDeps = {
    recordAge: async (id) => { calls.push(`age:${id}`); },
    merge: async (id) => { calls.push(`merge:${id}`); return 'nothing'; },
  };
  return { d, calls };
};
function Probe({ d }: { d: AfterLoginDeps }) { useAfterLogin(d); return null; }

// 로그인 뒤 어느 주소로 돌아오든(콜백 화면을 거치지 않아도) 14세 확인 저장과 합치기가 실행된다
test('signed in user: records age confirmation and merges once', async () => {
  const { d, calls } = deps();
  renderApp(<Probe d={d} />, { auth: userAuth({ id: 'u9' }), route: '/' });
  await waitFor(() => expect(calls).toEqual(['age:u9', 'merge:u9']));
});

test('guest: nothing runs', async () => {
  const { d, calls } = deps();
  renderApp(<Probe d={d} />, { auth: guestAuth, route: '/' });
  await new Promise((r) => setTimeout(r, 50));
  expect(calls).toEqual([]);
});
