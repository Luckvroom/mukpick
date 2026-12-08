import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { renderApp } from '../../test/render';
import { ListPage } from './ListPage';

const at = (slug: string) => renderApp(<Routes><Route path="/list/:slug" element={<ListPage />} /></Routes>, { route: `/list/${encodeURIComponent(slug)}` });

test('lists the dishes of a collection with calories and ingredients', async () => {
  at('300kcal-이하');
  expect(await screen.findByRole('heading', { level: 1, name: /^300kcal 이하 요리 \d+가지$/ })).toBeInTheDocument();
  const list = screen.getByRole('list', { name: '메뉴' });
  const row = within(list).getByRole('link', { name: '미소시루' }).closest('li')!;
  expect(within(row).getByRole('link', { name: '미소시루' })).toHaveAttribute('href', `/dish/${encodeURIComponent('미소시루')}`);
  expect(within(row).getByText('약 50kcal')).toBeInTheDocument();
  expect(within(row).getByText('재료: 된장, 두부, 대파')).toBeInTheDocument();
  expect(within(list).queryByRole('link', { name: '김치찌개' })).toBeNull();
});

test('category collection and links to the other collections', async () => {
  at('한식');
  expect(await screen.findByRole('heading', { level: 1, name: /^한식 메뉴 \d+가지$/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '김치찌개' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /^밥 요리 \d+$/ })).toHaveAttribute('href', `/list/${encodeURIComponent('밥-요리')}`);
  expect(screen.queryByRole('link', { name: /^한식 \d+$/ })).toBeNull();
  expect(screen.getByRole('link', { name: '오늘 뭐 먹지?' })).toHaveAttribute('href', '/today');
});

test('unknown collection shows not found', async () => {
  at('없는모음');
  expect(await screen.findByText('찾는 모음이 없어요')).toBeInTheDocument();
});
