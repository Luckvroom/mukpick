import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { set } from 'idb-keyval';
import { defaultCatalogDeps } from '../../data/catalog';
import { GUEST_KEYS } from '../../data/localRepos';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { shoppingList } from '../../domain/shopping';
import { planWeek } from '../../domain/weekly';
import { cat, cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { ShoppingPage } from './ShoppingPage';

const MON = new Date('2026-11-30T03:00:00Z'); // 한국 11/30(월) 12:00
const SUN = new Date('2026-12-06T03:00:00Z'); // 한국 12/6(일)
const plan = planWeek(cat, [], '2026-11-30', 'dev1:2026-11-30', {});

beforeEach(async () => { await set(GUEST_KEYS.deviceId, 'dev1'); localStorage.clear(); });

test('lists what this week needs, most used first, with the days that use it', async () => {
  renderApp(<ShoppingPage now={MON} />, { route: '/shopping' });
  const list = await screen.findByRole('list', { name: '살 재료' });
  const expected = shoppingList(cat, plan, 0);
  const rows = within(list).getAllByRole('listitem');
  expect(rows).toHaveLength(expected.length);
  expect(rows[0]).toHaveTextContent(expected[0].ingredient.name);
  expect(rows[0]).toHaveTextContent(expected[0].uses[0].dish.name);
  expect(screen.getByText(String(expected.length), { selector: 'strong' })).toBeInTheDocument();
});

test('on sunday only sunday is left', async () => {
  renderApp(<ShoppingPage now={SUN} />, { route: '/shopping' });
  const expected = shoppingList(cat, plan, 6);
  if (expected.length === 0) {
    expect(await screen.findByText('살 재료가 없어요!')).toBeInTheDocument();
    return;
  }
  const rows = within(await screen.findByRole('list', { name: '살 재료' })).getAllByRole('listitem');
  expect(rows).toHaveLength(expected.length);
  for (const r of rows) expect(r).toHaveTextContent(`일 ${plan[6].dish!.name}`);
});

test('ticking an item moves it to bought and remembers it on this device', async () => {
  const user = userEvent.setup();
  const view = renderApp(<ShoppingPage now={MON} />, { route: '/shopping' });
  const first = shoppingList(cat, plan, 0)[0].ingredient.name;
  await user.click(await screen.findByRole('button', { name: `${first} 샀어요` }));
  expect(within(screen.getByRole('list', { name: '산 재료' })).getByText(first)).toBeInTheDocument();
  expect(within(screen.getByRole('list', { name: '살 재료' })).queryByText(first)).toBeNull();
  view.unmount();
  renderApp(<ShoppingPage now={MON} />, { route: '/shopping' });
  expect(await screen.findByRole('button', { name: `${first} 안 샀어요로 되돌리기` })).toHaveAttribute('aria-pressed', 'true');
});

test('copies the remaining list as text', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  renderApp(<ShoppingPage now={MON} />, { route: '/shopping' });
  await user.click(await screen.findByRole('button', { name: '목록 복사하기' }));
  const text = writeText.mock.calls[0][0] as string;
  expect(text.startsWith('이번 주 장보기 목록\n- ')).toBe(true);
  expect(text).toContain('/shopping');
  expect(await screen.findByRole('status')).toHaveTextContent('목록을 복사했어요');
});

test('coupang links and the notice show for items that have a link', async () => {
  const c = cloneCat();
  const first = shoppingList(cat, plan, 0)[0].ingredient.name;
  for (const i of c.ingredients) if (i.name === first) i.buyUrl = 'https://link.coupang.com/a/x';
  await defaultCatalogDeps.cache.set(c);
  renderApp(<ShoppingPage now={MON} />, { route: '/shopping' });
  expect(await screen.findByRole('link', { name: `${first} 쿠팡에서 보기` })).toHaveAttribute('href', 'https://link.coupang.com/a/x');
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
});
