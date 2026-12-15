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

test('shows totals by place and by ingredient for the last 30 days', async () => {
  const f = setup();
  expect(await screen.findByText('12', { selector: 'strong' })).toBeInTheDocument();
  const places = screen.getByRole('table', { name: '화면별' });
  const rows = within(places).getAllByRole('row').slice(1).map((r) => r.textContent);
  expect(rows).toEqual(['찾은 메뉴542%', '요리 페이지433%', '장보기 목록325%']);
  const ings = within(screen.getByRole('table', { name: '재료별' })).getAllByRole('row').slice(1).map((r) => r.textContent);
  expect(ings).toEqual(['양파867%', '대파433%']);
  expect(f.calls.find((c) => c.name === 'buyClicks')?.args).toEqual([30]);
});

test('switching the period asks again', async () => {
  const f = setup();
  const user = userEvent.setup();
  await screen.findByText('12', { selector: 'strong' });
  await user.click(screen.getByRole('button', { name: '최근 7일' }));
  expect(await screen.findByText('2', { selector: 'strong' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '최근 7일' })).toHaveAttribute('aria-pressed', 'true');
  expect(f.calls.filter((c) => c.name === 'buyClicks').map((c) => c.args[0])).toEqual([30, 7]);
});

test('says so when nothing was clicked yet', async () => {
  const f = fakeAdminApi({ buyClicks: async () => [] });
  renderApp(<AdminProvider api={f.api}><BuyClicksAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/clicks' });
  expect(await screen.findByText('이 기간에는 아직 눌린 적이 없어요.')).toBeInTheDocument();
});
