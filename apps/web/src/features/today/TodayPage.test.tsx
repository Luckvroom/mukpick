import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultCatalogDeps } from '../../data/catalog';
import { localRepos } from '../../data/localRepos';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName, cat, cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { TodayPage } from './TodayPage';

const card = () => screen.getByRole('region', { name: '뽑힌 메뉴' });
const picked = () => within(card()).getByRole('heading', { level: 2 }).textContent!;

test('shows a dish straight away with a link to its steps', async () => {
  renderApp(<TodayPage />);
  expect(await screen.findByRole('heading', { level: 1, name: '오늘 뭐 먹지?' })).toBeInTheDocument();
  const dish = cat.dishes.find((d) => d.name === picked())!;
  expect(within(card()).getByText(`약 ${dish.kcalPerServing}kcal`)).toBeInTheDocument();
  expect(within(card()).getByRole('link', { name: '만드는 순서 보기' })).toHaveAttribute('href', `/dish/${encodeURIComponent(dish.slug)}`);
  expect(within(within(card()).getByRole('list', { name: '재료' })).getAllByRole('listitem')).toHaveLength(dish.keyIngredientIds.length);
  // 냉장고가 비어 있으면 재료 맞춤 문구는 없다
  expect(within(card()).queryByText(/냉장고에 재료/)).toBeNull();
});

test('drawing again always changes the dish', async () => {
  const user = userEvent.setup();
  renderApp(<TodayPage />);
  await screen.findByRole('heading', { level: 1, name: '오늘 뭐 먹지?' });
  for (let i = 0; i < 5; i++) {
    const before = picked();
    await user.click(screen.getByRole('button', { name: '다시 뽑기' }));
    expect(picked()).not.toBe(before);
  }
});

test('choosing a category draws only from it', async () => {
  const user = userEvent.setup();
  renderApp(<TodayPage />);
  await user.click(await screen.findByRole('button', { name: '군것질' }));
  expect(screen.getByRole('button', { name: '군것질' })).toHaveAttribute('aria-pressed', 'true');
  for (let i = 0; i < 5; i++) {
    expect(cat.dishes.find((d) => d.name === picked())!.categoryId).toBe('snack');
    await user.click(screen.getByRole('button', { name: '다시 뽑기' }));
  }
  await user.click(screen.getByRole('button', { name: '전체' }));
  expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true');
});

test('says how many ingredients the fridge already has', async () => {
  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('달걀').id, name: '달걀', addedAt: '' });
  renderApp(<TodayPage />);
  await screen.findByRole('heading', { level: 1, name: '오늘 뭐 먹지?' });
  const dish = cat.dishes.find((d) => d.name === picked())!;
  const hits = dish.keyIngredientIds.includes(byName('달걀').id) ? 1 : 0;
  expect(within(card()).getByText(`냉장고에 재료 ${hits}/${dish.keyIngredientIds.length}가지가 있어요.`)).toBeInTheDocument();
});

test('links to the collections and back to the fridge', async () => {
  renderApp(<TodayPage />);
  expect(await screen.findByRole('link', { name: /^300kcal 이하 요리 \d+$/ })).toHaveAttribute('href', `/list/${encodeURIComponent('300kcal-이하')}`);
  expect(screen.getByRole('link', { name: '냉장고 재료로 찾기' })).toHaveAttribute('href', '/');
});

test('missing ingredients of the picked dish get coupang links', async () => {
  const c = cloneCat();
  for (const i of c.ingredients) i.buyUrl = `https://link.coupang.com/a/${encodeURIComponent(i.name)}`;
  await defaultCatalogDeps.cache.set(c);
  renderApp(<TodayPage />, { route: '/today' });
  const card = await screen.findByRole('region', { name: '뽑힌 메뉴' });
  const group = within(card).getByRole('group', { name: '없는 재료 사기' });
  expect(within(group).getAllByRole('link', { name: /쿠팡에서 보기$/ }).length).toBeGreaterThan(0);
  expect(within(group).getByText(COUPANG_NOTICE)).toBeInTheDocument();
});
