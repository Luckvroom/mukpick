import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { guestAuth, renderApp, userAuth } from '../../test/render';
import { MePage, type AccountActions } from './MePage';

const actions = (): AccountActions & { calls: string[] } => {
  const calls: string[] = [];
  return {
    calls,
    rename: async (_id, n) => { calls.push(`rename:${n}`); },
    signOut: async () => { calls.push('signOut'); },
    deleteAccount: async () => { calls.push('delete'); },
  };
};

test('guest sees login link', async () => {
  renderApp(<MePage actions={actions()} />, { auth: guestAuth, route: '/me' });
  expect(await screen.findByRole('link', { name: '로그인하기' })).toHaveAttribute('href', '/login?next=%2Fme');
});

test('rename validates 1 to 20 chars', async () => {
  const a = actions();
  renderApp(<MePage actions={a} />, { auth: userAuth({ nickname: '먹픽러' }), route: '/me' });
  const input = await screen.findByLabelText('닉네임');
  expect(input).toHaveValue('먹픽러');
  await userEvent.clear(input);
  await userEvent.click(screen.getByRole('button', { name: '닉네임 저장' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('닉네임은 1~20자로 적어 주세요.');
  await userEvent.type(input, '냉장고요정');
  await userEvent.click(screen.getByRole('button', { name: '닉네임 저장' }));
  await waitFor(() => expect(a.calls).toContain('rename:냉장고요정'));
});

test('delete needs exact confirmation phrase', async () => {
  const a = actions();
  renderApp(<MePage actions={a} />, { auth: userAuth(), route: '/me' });
  const btn = await screen.findByRole('button', { name: '계정 삭제' });
  expect(btn).toBeDisabled();
  const box = screen.getByLabelText('확인을 위해 "삭제할게요"를 입력해 주세요');
  await userEvent.type(box, '삭제할께요');
  expect(btn).toBeDisabled();
  await userEvent.clear(box);
  await userEvent.type(box, '삭제할게요');
  expect(btn).toBeEnabled();
  await userEvent.click(btn);
  await waitFor(() => expect(a.calls).toEqual(['delete']));
});

test('sign out calls action', async () => {
  const a = actions();
  renderApp(<MePage actions={a} />, { auth: userAuth(), route: '/me' });
  await userEvent.click(await screen.findByRole('button', { name: '로그아웃' }));
  await waitFor(() => expect(a.calls).toEqual(['signOut']));
});
