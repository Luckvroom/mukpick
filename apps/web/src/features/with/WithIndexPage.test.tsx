import { screen, within } from '@testing-library/react';
import { withIndex, withPath } from '../../domain/withPages';
import { cat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { WithIndexPage } from './WithIndexPage';

test('lists every ingredient page under its group', async () => {
  renderApp(<WithIndexPage />, { route: '/with' });
  expect(await screen.findByRole('heading', { level: 1, name: '재료별 요리 모아보기' })).toBeInTheDocument();
  const groups = withIndex(cat);
  for (const { group, pages } of groups) {
    const section = screen.getByRole('heading', { level: 2, name: group.name }).closest('section')!;
    expect(within(section).getAllByRole('link')).toHaveLength(pages.length);
  }
  const tofu = screen.getByRole('link', { name: /^두부 \d+$/ });
  expect(tofu).toHaveAttribute('href', withPath('두부'));
  expect(screen.getByRole('link', { name: '내 냉장고 재료로 찾기' })).toHaveAttribute('href', '/');
});
