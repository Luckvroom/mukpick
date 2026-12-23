import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { defaultCatalogDeps } from '../../data/catalog';
import { localRepos } from '../../data/localRepos';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName, cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { WithPage } from './WithPage';

const at = (slug: string) => renderApp(<Routes><Route path="/with/:slug" element={<WithPage />} /></Routes>, { route: `/with/${encodeURIComponent(slug)}` });

test('lists dishes for one ingredient with what else is needed', async () => {
  at('두부');
  expect(await screen.findByRole('heading', { level: 1, name: /^두부로 만드는 요리 \d+가지$/ })).toBeInTheDocument();
  const list = screen.getByRole('list', { name: '메뉴' });
  expect(within(list).getByRole('link', { name: '미소시루' })).toHaveAttribute('href', `/dish/${encodeURIComponent('미소시루')}`);
  expect(within(list).getByRole('link', { name: '미소시루' }).closest('li')).toHaveTextContent('더 필요한 재료: 된장, 대파');
  expect(screen.queryByText(COUPANG_NOTICE)).toBeNull();
  expect(screen.getByRole('link', { name: '냉장고로 가기' })).toHaveAttribute('href', '/');
});

test('adds the page ingredients to the fridge, then offers to search with it', async () => {
  const user = userEvent.setup();
  at('김치-두부');
  await user.click(await screen.findByRole('button', { name: '두부, 김치 냉장고에 넣기' }));
  expect(await screen.findByRole('status')).toHaveTextContent('냉장고에 넣었어요: 두부, 김치');
  expect(await screen.findByRole('link', { name: '내 냉장고 재료로 찾기' })).toHaveAttribute('href', '/');
  expect(screen.queryByRole('button', { name: /냉장고에 넣기/ })).toBeNull();
  const saved = await localRepos().fridge.list();
  expect(saved.map((i) => i.name).sort()).toEqual(['김치', '두부']);
});

test('only offers what is not in the fridge yet', async () => {
  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('두부').id, name: '두부', addedAt: '' });
  const first = at('김치-두부');
  expect(await screen.findByRole('button', { name: '김치 냉장고에 넣기' })).toBeInTheDocument();
  first.unmount();

  at('두부');
  expect(await screen.findByRole('link', { name: '내 냉장고 재료로 찾기' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('이미 냉장고에 있어요: 두부');
});

test('single page links to pair pages, pair page links back', async () => {
  const first = at('두부');
  expect(await screen.findByRole('heading', { name: '다른 재료와 함께' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^두부 \+ 김치/ })).toHaveAttribute('href', `/with/${encodeURIComponent('두부-김치')}`);
  first.unmount();

  at('김치-두부');
  expect(await screen.findByRole('heading', { level: 1, name: '두부, 김치로 만드는 요리 4가지' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '재료 하나씩 보기' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^두부 \d+$/ })).toHaveAttribute('href', `/with/${encodeURIComponent('두부')}`);
});

test('an ingredient with one dish still gets a page', async () => {
  at('레몬');
  await screen.findByRole('heading', { level: 1, name: '레몬으로 만드는 요리 1가지' });
  expect(screen.getByRole('list', { name: '메뉴' })).toHaveTextContent('더 필요한 재료: 연어, 버터, 브로콜리');
});

test('a dish made from this ingredient alone says so', async () => {
  at('만두');
  await screen.findByRole('heading', { level: 1, name: '만두로 만드는 요리 2가지' });
  expect(screen.getByText('다른 재료 없이 만들 수 있어요')).toBeInTheDocument();
});

test('unknown ingredient shows not found', async () => {
  at('없는재료');
  expect(await screen.findByText('찾는 재료가 없어요')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '냉장고로 가기' })).toHaveAttribute('href', '/');
});

test('needed ingredients with a link get a coupang link and the notice', async () => {
  const c = cloneCat();
  for (const i of c.ingredients) if (i.name === '된장') i.buyUrl = 'https://link.coupang.com/a/doenjang';
  await defaultCatalogDeps.cache.set(c);
  at('두부');
  const list = await screen.findByRole('list', { name: '메뉴' });
  const links = await within(list).findAllByRole('link', { name: '된장 쿠팡에서 보기' });
  expect(links[0]).toHaveAttribute('href', 'https://link.coupang.com/a/doenjang');
  expect(links[0]).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  expect(within(list).queryByRole('link', { name: '대파 쿠팡에서 보기' })).toBeNull();
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
});

test('offers the page ingredient itself on coupang below the menus, unless it is in the fridge', async () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.name === '두부')!.buyUrl = 'https://link.coupang.com/a/tofu';
  await defaultCatalogDeps.cache.set(c);
  const first = at('두부');
  const buy = await screen.findByRole('link', { name: '두부 쿠팡에서 보기' });
  expect(buy).toHaveTextContent(/^쿠팡에서 두부 보기$/);
  expect(buy.closest('p')).toHaveTextContent(/^냉장고에 두부 없나요\?/);
  const list = screen.getByRole('list', { name: '메뉴' });
  expect(list.compareDocumentPosition(buy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  first.unmount();

  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('두부').id, name: '두부', addedAt: '' });
  at('두부');
  await screen.findByRole('list', { name: '메뉴' });
  expect(screen.queryByText(/냉장고에 두부 없나요/)).toBeNull();
});

test('links to every other ingredient', async () => {
  at('두부');
  expect(await screen.findByRole('link', { name: '다른 재료 모두 보기' })).toHaveAttribute('href', '/with');
});
