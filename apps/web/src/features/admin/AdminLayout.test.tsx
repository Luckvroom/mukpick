import { render, screen } from '@testing-library/react';
import { renderApp, userAuth } from '../../test/render';
import { AdminLayout } from './AdminLayout';
import { fakeAdminApi } from '../../test/fakeAdminApi';
import { UsageBanner } from './UsageBanner';

test('non admin sees notice with home link', async () => {
  renderApp(<AdminLayout api={fakeAdminApi().api} />, { auth: userAuth({ role: 'user' }), route: '/admin' });
  expect(await screen.findByText('관리자만 볼 수 있어요')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '홈으로' })).toHaveAttribute('href', '/');
});

test('admin sees sections', async () => {
  renderApp(<AdminLayout api={fakeAdminApi().api} />, { auth: userAuth({ role: 'admin' }), route: '/admin' });
  const nav = await screen.findByRole('navigation', { name: '관리 메뉴' });
  expect(nav).toHaveTextContent('재료');
  expect(nav).toHaveTextContent('음식');
  expect(nav).toHaveTextContent('직접 입력 재료');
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
