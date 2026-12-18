import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as catalogData from '../../data/catalog';
import * as stats from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { tonightDishes } from '../../domain/tonight';
import { cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { TonightCard } from './TonightCard';

const now = new Date('2026-12-16T09:00:00Z');
const withCatalog = (kit: string | null) => {
  const c = cloneCat();
  c.dishes = c.dishes.map((d) => ({ ...d, kitUrl: kit }));
  vi.spyOn(catalogData, 'useCatalog').mockReturnValue({ catalog: c } as ReturnType<typeof catalogData.useCatalog>);
  return c;
};

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

const card = () => screen.findByRole('region', { name: '오늘 저녁 바로 해결' });

test('shows a dinner with no input: kit link, recipe link, notice', async () => {
  const bump = vi.spyOn(stats, 'bumpKitClick').mockImplementation(() => undefined);
  const first = tonightDishes(withCatalog('https://link.coupang.com/a/kit'), '2026-12-16', [])[0];
  renderApp(<TonightCard ingredientIds={[]} now={now} />);
  const box = within(await card());
  expect(box.getByRole('heading', { name: first.name })).toBeInTheDocument();
  const kit = box.getByRole('link', { name: `${first.name} 밀키트 쿠팡에서 보기` });
  expect(kit).toHaveTextContent('밀키트로 바로 사기');
  expect(box.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(box.getByRole('link', { name: '재료 사서 만들기' })).toHaveAttribute('href', `/dish/${encodeURIComponent(first.slug)}`);
  await userEvent.click(kit);
  expect(bump).toHaveBeenCalledWith(first.id, 'home');
});

test('another dish on tap, and it is still there after coming back', async () => {
  const second = tonightDishes(withCatalog(null), '2026-12-16', [])[1];
  const { unmount } = renderApp(<TonightCard ingredientIds={[]} now={now} />);
  await userEvent.click(within(await card()).getByRole('button', { name: '다른 메뉴' }));
  expect(screen.getByRole('heading', { name: second.name })).toBeInTheDocument();
  unmount();
  renderApp(<TonightCard ingredientIds={[]} now={now} />);
  expect(within(await card()).getByRole('heading', { name: second.name })).toBeInTheDocument();
});

test('without a kit there is no buy button or notice; all ingredients at home changes the label', async () => {
  const c = withCatalog(null);
  renderApp(<TonightCard ingredientIds={c.ingredients.map((i) => i.id)} now={now} />);
  const box = within(await card());
  expect(box.getByRole('link', { name: '있는 재료로 만들기' })).toBeInTheDocument();
  expect(box.queryByText('밀키트로 바로 사기')).toBeNull();
  expect(box.queryByText(COUPANG_NOTICE)).toBeNull();
});

test('making it comes before the kit, and a ready dinner has no kit button', async () => {
  const c = withCatalog('https://link.coupang.com/a/kit');
  const { unmount } = renderApp(<TonightCard ingredientIds={[]} now={now} />);
  const links = within(await card()).getAllByRole('link').map((a) => a.textContent);
  expect(links.indexOf('재료 사서 만들기')).toBeLessThan(links.findIndex((t) => t?.startsWith('밀키트로 바로 사기')));
  unmount();
  sessionStorage.clear();
  renderApp(<TonightCard ingredientIds={c.ingredients.map((i) => i.id)} now={now} />);
  const box = within(await card());
  expect(box.getByRole('link', { name: '있는 재료로 만들기' })).toBeInTheDocument();
  expect(box.queryByText('밀키트로 바로 사기')).toBeNull();
  expect(box.queryByText(COUPANG_NOTICE)).toBeNull();
});
