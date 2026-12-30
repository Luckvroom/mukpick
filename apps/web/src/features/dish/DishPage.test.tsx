import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { localRepos } from '../../data/localRepos';
import { defaultCatalogDeps } from '../../data/catalog';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName, cloneCat, dishByName } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { DishPage } from './DishPage';

const at = (slug: string) => renderApp(<Routes><Route path="/dish/:slug" element={<DishPage />} /></Routes>, { route: `/dish/${encodeURIComponent(slug)}` });

test('shows have and missing ingredients from fridge', async () => {
  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('김치').id, name: '김치', addedAt: '' });
  at('김치찌개');
  expect(await screen.findByRole('heading', { level: 1, name: '김치찌개' })).toBeInTheDocument();
  expect(screen.getByText('약 350kcal')).toBeInTheDocument();
  expect(screen.getByText('1인분, 밥 제외')).toBeInTheDocument();
  const list = screen.getByRole('list', { name: '재료' });
  expect(within(list).getByText('김치')).toBeInTheDocument();
  expect(within(list).getByText('돼지고기 없음')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '유튜브 영상 레시피' })).toHaveAttribute('target', '_blank');
});

test('shows cooking steps in order', async () => {
  at('김치찌개');
  expect(await screen.findByRole('heading', { name: '만드는 순서 2인분 기준' })).toBeInTheDocument();
  const steps = screen.getAllByRole('list').find((l) => l.tagName === 'OL')!;
  expect(within(steps).getAllByRole('listitem')).toHaveLength(dishByName('김치찌개').steps!.length);
  expect(within(steps).getAllByRole('listitem')[0]).toHaveTextContent(dishByName('김치찌개').steps![0]);
});

test('shows 2-serving amounts before the steps', async () => {
  at('김치찌개');
  expect(await screen.findByRole('heading', { name: '재료 분량 2인분' })).toBeInTheDocument();
  const list = screen.getByRole('list', { name: '2인분 재료 분량' });
  const items = within(list).getAllByRole('listitem').map((li) => li.textContent);
  expect(items).toEqual(dishByName('김치찌개').amounts);
  expect(items).toContain('김치 300g (2컵)');
});

test('links to ingredient pages that have other dishes', async () => {
  at('김치찌개');
  expect(await screen.findByRole('heading', { name: '같은 재료로 만드는 다른 메뉴' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^두부로 만드는 요리 \d+$/ })).toHaveAttribute('href', `/with/${encodeURIComponent('두부')}`);
});

test('unknown slug shows not found', async () => {
  at('없는-메뉴');
  expect(await screen.findByText('찾는 메뉴가 없어요')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '냉장고로 가기' })).toHaveAttribute('href', '/');
});

test('no save or share button', async () => {
  at('김치찌개');
  await screen.findByRole('heading', { level: 1, name: '김치찌개' });
  expect(screen.queryByRole('button', { name: /저장/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '공유하기' })).not.toBeInTheDocument();
});

test('missing ingredients with a link get a coupang link and the notice', async () => {
  const c = cloneCat();
  for (const i of c.ingredients) if (i.name === '대파' || i.name === '돼지고기') i.buyUrl = `https://link.coupang.com/a/${i.name}`;
  await defaultCatalogDeps.cache.set(c);
  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('대파').id, name: '대파', addedAt: '' });
  at('김치찌개');
  const list = await screen.findByRole('list', { name: '재료' });
  expect(await within(list).findByRole('link', { name: '돼지고기 쿠팡에서 보기' })).toHaveTextContent(/^쿠팡$/);
  expect(within(list).queryByRole('link', { name: '대파 쿠팡에서 보기' })).toBeNull();
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
});

test('no coupang links or notice without links', async () => {
  at('김치찌개');
  expect(await screen.findByRole('list', { name: '재료' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /쿠팡에서 보기$/ })).toBeNull();
  expect(screen.queryByText(COUPANG_NOTICE)).toBeNull();
});

test('cooking mode opens from the steps and closes back to the recipe', async () => {
  const user = userEvent.setup();
  at('김치찌개');
  await user.click(await screen.findByRole('button', { name: '요리 모드' }));
  expect(screen.getByRole('dialog', { name: '김치찌개 요리 모드' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '닫기' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('heading', { level: 1, name: '김치찌개' })).toBeInTheDocument();
});

test('a link with ?cook=1 opens cooking mode right away, and closing stays on the recipe', async () => {
  const user = userEvent.setup();
  renderApp(<Routes><Route path="/dish/:slug" element={<DishPage />} /></Routes>, { route: `/dish/${encodeURIComponent('김치찌개')}?cook=1` });
  expect(await screen.findByRole('dialog', { name: '김치찌개 요리 모드' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '닫기' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('heading', { level: 1, name: '김치찌개' })).toBeInTheDocument();
});

test('the meal kit comes before the ingredient list while a main ingredient is missing', async () => {
  const c = cloneCat();
  c.dishes = c.dishes.map((d) => (d.name === '김치찌개' ? { ...d, kitUrl: 'https://link.coupang.com/a/kit' } : d));
  await defaultCatalogDeps.cache.set(c);
  at('김치찌개');
  const list = await screen.findByRole('list', { name: '재료' });
  const kit = await screen.findByRole('group', { name: '밀키트로 사기' });
  expect(kit.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(kit).getByText(COUPANG_NOTICE)).toBeInTheDocument();
});

test('with every main ingredient at home the meal kit stays below the list', async () => {
  const c = cloneCat();
  c.dishes = c.dishes.map((d) => (d.name === '김치찌개' ? { ...d, kitUrl: 'https://link.coupang.com/a/kit' } : d));
  await defaultCatalogDeps.cache.set(c);
  for (const id of dishByName('김치찌개').keyIngredientIds) {
    await localRepos().fridge.add({ kind: 'known', ingredientId: id, name: c.ingredients.find((i) => i.id === id)!.name, addedAt: '' });
  }
  at('김치찌개');
  const list = await screen.findByRole('list', { name: '재료' });
  const kit = await screen.findByRole('group', { name: '밀키트로 사기' });
  expect(list.compareDocumentPosition(kit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
