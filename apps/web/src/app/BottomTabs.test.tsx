import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BottomTabs } from './BottomTabs';

test('bottom tabs link the four sections and mark current', () => {
  render(<MemoryRouter initialEntries={['/week']}><BottomTabs /></MemoryRouter>);
  const nav = screen.getByRole('navigation', { name: '주요 메뉴' });
  expect(nav).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '냉장고' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: '이번 주' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: '즐겨찾기' })).toHaveAttribute('href', '/favorites');
  expect(screen.getByRole('link', { name: '내 정보' })).toHaveAttribute('href', '/me');
});
