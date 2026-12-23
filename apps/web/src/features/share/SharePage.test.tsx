import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultCatalogDeps } from '../../data/catalog';
import { localRepos } from '../../data/localRepos';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { readyDishes } from '../../domain/share';
import { cloneCat, ids } from '../../test/catalog';
import { cat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { SharePage } from './SharePage';

const FRIDGE = ['김치', '돼지고기', '두부', '대파', '양파', '당근'];
const at = (raw: string) => renderApp(<SharePage />, { route: `/share?i=${encodeURIComponent(raw)}` });

test('shows the friend fridge and the menus ready right now', async () => {
  at(FRIDGE.join(','));
  const card = await screen.findByRole('region', { name: '공유받은 냉장고' });
  const ings = within(card).getByRole('list', { name: '냉장고 재료' });
  for (const n of FRIDGE) expect(within(ings).getByText(n)).toBeInTheDocument();
  const ready = readyDishes(cat, ids(...FRIDGE));
  expect(within(card).getByRole('heading', { level: 1 })).toHaveTextContent(`지금 바로 만들 수 있는 메뉴 ${ready.length}개`);
  const list = within(card).getByRole('list', { name: '바로 만들 수 있는 메뉴' });
  expect(within(list).getByRole('link', { name: '김치찌개' })).toHaveAttribute('href', `/dish/${encodeURIComponent('김치찌개')}`);
});

test('puts the shared ingredients into my fridge', async () => {
  const user = userEvent.setup();
  at('김치,두부');
  await user.click(await screen.findByRole('button', { name: '이 재료 내 냉장고에 넣기' }));
  expect(await screen.findByText(/^냉장고에 넣었어요: (김치, 두부|두부, 김치)$/)).toHaveAttribute('role', 'status');
  expect(await screen.findByRole('link', { name: '내 냉장고로 메뉴 찾기' })).toHaveAttribute('href', '/');
  const saved = await localRepos().fridge.list();
  expect(saved.map((i) => i.name).sort()).toEqual(['김치', '두부'].sort());
});

test('one-more-ingredient with coupang sits below the card and the actions', async () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.name === '달걀')!.buyUrl = 'https://link.coupang.com/a/egg';
  await defaultCatalogDeps.cache.set(c);
  at(FRIDGE.join(','));
  const card = await screen.findByRole('region', { name: '공유받은 냉장고' });
  const box = (await screen.findByRole('heading', { name: '하나만 더 있으면' })).closest('section')!;
  expect(card.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(box).getByRole('link', { name: '달걀 쿠팡에서 보기' })).toBeInTheDocument();
  expect(within(box).getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(within(card).queryByRole('link', { name: /쿠팡에서 보기$/ })).toBeNull();
});

test('a broken link explains itself and points home', async () => {
  at('없는재료,또없는재료');
  expect(await screen.findByRole('heading', { level: 1, name: '공유된 재료를 찾지 못했어요' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '내 냉장고로 찾기' })).toHaveAttribute('href', '/');
});
