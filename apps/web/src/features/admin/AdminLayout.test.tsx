import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, userAuth } from '../../test/render';
import { AdminLayout } from './AdminLayout';
import { fakeAdminApi } from '../../test/fakeAdminApi';
import { UsageBanner } from './UsageBanner';

test('non admin sees notice with home link', async () => {
  renderApp(<AdminLayout api={fakeAdminApi().api} />, { auth: userAuth({ role: 'user' }), route: '/admin' });
  expect(await screen.findByText('관리자만 볼 수 있어요')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '홈으로' })).toHaveAttribute('href', '/');
});

test('guest sees admin email login and signs in with email and password', async () => {
  const signIn = vi.fn().mockResolvedValue(undefined);
  renderApp(<AdminLayout api={fakeAdminApi().api} signIn={signIn} />, { route: '/admin' });
  expect(await screen.findByRole('heading', { name: '관리자 로그인' })).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('이메일'), 'admin@example.com');
  await userEvent.type(screen.getByLabelText('비밀번호'), 'secret-pass');
  await userEvent.click(screen.getByRole('button', { name: '로그인' }));
  expect(signIn).toHaveBeenCalledWith('admin@example.com', 'secret-pass');
});

test('failed admin login shows an error', async () => {
  const signIn = vi.fn().mockRejectedValue(new Error('Invalid login credentials'));
  renderApp(<AdminLayout api={fakeAdminApi().api} signIn={signIn} />, { route: '/admin' });
  await userEvent.type(await screen.findByLabelText('이메일'), 'admin@example.com');
  await userEvent.type(screen.getByLabelText('비밀번호'), 'wrong');
  await userEvent.click(screen.getByRole('button', { name: '로그인' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('이메일이나 비밀번호가 맞지 않아요.');
});

test('signed in non admin can sign out', async () => {
  const signOut = vi.fn().mockResolvedValue(undefined);
  renderApp(<AdminLayout api={fakeAdminApi().api} signOut={signOut} />, { auth: userAuth({ role: 'user' }), route: '/admin' });
  await userEvent.click(await screen.findByRole('button', { name: '로그아웃' }));
  expect(signOut).toHaveBeenCalled();
});

test('admin can sign out', async () => {
  const signOut = vi.fn().mockResolvedValue(undefined);
  renderApp(<AdminLayout api={fakeAdminApi().api} signOut={signOut} />, { auth: userAuth({ role: 'admin' }), route: '/admin' });
  await userEvent.click(await screen.findByRole('button', { name: '로그아웃' }));
  expect(signOut).toHaveBeenCalled();
});

test('admin sees sections', async () => {
  renderApp(<AdminLayout api={fakeAdminApi().api} />, { auth: userAuth({ role: 'admin' }), route: '/admin' });
  const nav = await screen.findByRole('navigation', { name: '관리 메뉴' });
  expect(nav).toHaveTextContent('재료');
  expect(nav).toHaveTextContent('음식');
  expect(nav).toHaveTextContent('직접 입력 재료');
  expect(nav).toHaveTextContent('숏츠');
});

test('usage banner shows at 400MB', () => {
  render(<UsageBanner usage={{ dbBytes: 419_430_400, monthlyActiveUsers: 10 }} />);
  expect(screen.getByRole('alert')).toHaveTextContent('무료 구간 한도에 가까워요: DB 400MB/500MB, 활성 사용자 10명/50,000명');
});

test('usage banner shows at 40000 users', () => {
  render(<UsageBanner usage={{ dbBytes: 1024 * 1024, monthlyActiveUsers: 40_000 }} />);
  expect(screen.getByRole('alert')).toHaveTextContent('활성 사용자 40,000명/50,000명');
});

test('usage banner hidden below limits', () => {
  const { container } = render(<UsageBanner usage={{ dbBytes: 419_430_399, monthlyActiveUsers: 39_999 }} />);
  expect(container).toBeEmptyDOMElement();
});
