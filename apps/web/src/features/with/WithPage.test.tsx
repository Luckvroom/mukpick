import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { renderApp } from '../../test/render';
import { WithPage } from './WithPage';

const at = (slug: string) => renderApp(<Routes><Route path="/with/:slug" element={<WithPage />} /></Routes>, { route: `/with/${encodeURIComponent(slug)}` });

test('lists dishes for one ingredient with what else is needed', async () => {
  at('두부');
  expect(await screen.findByRole('heading', { level: 1, name: /^두부로 만드는 요리 \d+가지$/ })).toBeInTheDocument();
  const list = screen.getByRole('list', { name: '메뉴' });
  expect(within(list).getByRole('link', { name: '미소시루' })).toHaveAttribute('href', `/dish/${encodeURIComponent('미소시루')}`);
  expect(within(list).getByText('더 필요한 재료: 된장, 대파')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '내 냉장고 재료로 찾기' })).toHaveAttribute('href', '/');
});

test('single page links to pair pages, pair page links back', async () => {
  const first = at('두부');
  expect(await screen.findByRole('heading', { name: '다른 재료와 함께' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^두부 \+ 김치/ })).toHaveAttribute('href', `/with/${encodeURIComponent('두부-김치')}`);
  first.unmount();

  at('김치-두부');
  expect(await screen.findByRole('heading', { level: 1, name: '두부, 김치로 만드는 요리 3가지' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '재료 하나씩 보기' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^두부 \d+$/ })).toHaveAttribute('href', `/with/${encodeURIComponent('두부')}`);
});

test('a dish with a single ingredient says nothing else is needed', async () => {
  at('사과');
  await screen.findByRole('heading', { level: 1, name: '사과로 만드는 요리 1가지' });
  expect(screen.getByText('다른 재료 없이 만들 수 있어요')).toBeInTheDocument();
});

test('unknown ingredient shows not found', async () => {
  at('없는재료');
  expect(await screen.findByText('찾는 재료가 없어요')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '냉장고로 가기' })).toHaveAttribute('href', '/');
});
