import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../test/render';
import { LoginPage } from './LoginPage';

test('login buttons disabled until age confirmed', async () => {
  const user = userEvent.setup();
  const signIn = vi.fn(async () => undefined);
  renderApp(<LoginPage signIn={signIn} />, { route: '/login?next=/favorites' });
  const kakao = await screen.findByRole('button', { name: '카카오로 계속하기' });
  const google = screen.getByRole('button', { name: '구글로 계속하기' });
  expect(kakao).toBeDisabled();
  expect(google).toBeDisabled();
  await user.click(screen.getByRole('checkbox', { name: '만 14세 이상이에요' }));
  await user.click(kakao);
  expect(signIn).toHaveBeenCalledWith('kakao', '/favorites');
});

test('next only allows same-site paths', async () => {
  const user = userEvent.setup();
  const signIn = vi.fn(async () => undefined);
  renderApp(<LoginPage signIn={signIn} />, { route: '/login?next=https://evil.example' });
  await user.click(await screen.findByRole('checkbox', { name: '만 14세 이상이에요' }));
  await user.click(screen.getByRole('button', { name: '구글로 계속하기' }));
  expect(signIn).toHaveBeenCalledWith('google', '/');
});

test('shows error when sign in fails', async () => {
  const user = userEvent.setup();
  renderApp(<LoginPage signIn={async () => { throw new Error('x'); }} />, { route: '/login' });
  await user.click(await screen.findByRole('checkbox', { name: '만 14세 이상이에요' }));
  await user.click(screen.getByRole('button', { name: '카카오로 계속하기' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('로그인 화면을 열지 못했어요. 잠시 뒤에 다시 시도해 주세요.');
});
