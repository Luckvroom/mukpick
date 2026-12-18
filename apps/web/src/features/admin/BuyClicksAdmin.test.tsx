import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeAdminApi } from '../../test/fakeAdminApi';
import { renderApp, userAuth } from '../../test/render';
import { AdminProvider } from './AdminContext';
import { BuyClicksAdmin } from './BuyClicksAdmin';

const setup = () => {
  const f = fakeAdminApi();
  renderApp(<AdminProvider api={f.api}><BuyClicksAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/clicks' });
  return f;
};

test('shows a place review (ingredient + meal kit), ingredients and meal kits for the last 30 days', async () => {
  const f = setup();
  // 재료 12 + 밀키트 6
  expect(await screen.findByText('18', { selector: 'strong' })).toBeInTheDocument();
  const review = within(screen.getByRole('table', { name: '자리 점검' })).getAllByRole('row').slice(1).map((r) => r.textContent);
  expect(review.slice(0, 4)).toEqual(['메뉴 월드컵0633%잘 눌림: 키우기', '찾은 메뉴5028%잘 눌림: 키우기', '요리 페이지4022%잘 눌림: 키우기', '장보기 목록3017%잘 눌림: 키우기']);
  expect(review).toHaveLength(12);
  expect(review.at(-1)).toMatch(/0%?안 눌림: 정리 후보$/);
  const ings = within(screen.getByRole('table', { name: '재료별' })).getAllByRole('row').slice(1).map((r) => r.textContent);
  expect(ings).toEqual(['양파844%', '대파422%']);
  const kits = within(screen.getByRole('table', { name: '밀키트별' })).getAllByRole('row').slice(1).map((r) => r.textContent);
  expect(kits).toEqual([`${f.catalog.dishes[0].name}633%`]);
  expect(screen.getByText(/2026-12-01부터/)).toBeInTheDocument();
  expect(f.calls.find((c) => c.name === 'buyClicks')?.args).toEqual([30]);
  expect(f.calls.find((c) => c.name === 'kitClicks')?.args).toEqual([30]);
});

test('with too few days it keeps collecting instead of judging', async () => {
  const f = fakeAdminApi({ clicksSince: async () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10) });
  renderApp(<AdminProvider api={f.api}><BuyClicksAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/clicks' });
  await screen.findByText('18', { selector: 'strong' });
  const review = within(screen.getByRole('table', { name: '자리 점검' })).getAllByRole('row').slice(1).map((r) => r.textContent);
  expect(review.every((r) => r?.endsWith('모으는 중'))).toBe(true);
  expect(screen.getByText(/1일째 쌓이고 있어요/)).toHaveTextContent('14일치 이상 쌓이면 자리 점검 결과가 나와요');
});

test('switching the period asks again', async () => {
  const f = setup();
  const user = userEvent.setup();
  await screen.findByText('18', { selector: 'strong' });
  await user.click(screen.getByRole('button', { name: '최근 7일' }));
  expect(await screen.findByText('2', { selector: 'strong' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '최근 7일' })).toHaveAttribute('aria-pressed', 'true');
  expect(f.calls.filter((c) => c.name === 'buyClicks').map((c) => c.args[0])).toEqual([30, 7]);
});

test('says so when nothing was clicked yet', async () => {
  const f = fakeAdminApi({ buyClicks: async () => [], kitClicks: async () => [] });
  renderApp(<AdminProvider api={f.api}><BuyClicksAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/clicks' });
  expect(await screen.findByText('이 기간에는 아직 눌린 적이 없어요.')).toBeInTheDocument();
});
