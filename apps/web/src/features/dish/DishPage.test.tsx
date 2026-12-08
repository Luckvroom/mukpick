import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { localRepos } from '../../data/localRepos';
import { byName, dishByName } from '../../test/catalog';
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
  expect(await screen.findByRole('heading', { name: '만드는 순서' })).toBeInTheDocument();
  const steps = screen.getAllByRole('list').find((l) => l.tagName === 'OL')!;
  expect(within(steps).getAllByRole('listitem')).toHaveLength(dishByName('김치찌개').steps!.length);
  expect(within(steps).getAllByRole('listitem')[0]).toHaveTextContent(dishByName('김치찌개').steps![0]);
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

test('no save button while accounts are off, share stays', async () => {
  at('김치찌개');
  await screen.findByRole('heading', { level: 1, name: '김치찌개' });
  expect(screen.queryByRole('button', { name: /저장/ })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: '공유하기' })).toBeInTheDocument();
});
