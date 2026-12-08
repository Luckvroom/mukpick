import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BottomTabs } from './BottomTabs';

test('bottom tabs link the sections and mark current', () => {
  render(<MemoryRouter initialEntries={['/week']}><BottomTabs /></MemoryRouter>);
  const nav = screen.getByRole('navigation', { name: '주요 메뉴' });
  expect(nav).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '냉장고' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: '이번 주' })).toHaveAttribute('aria-current', 'page');
});

// 로그인을 붙이기 전까지 계정 기능(즐겨찾기·내 정보)은 화면에서 뺀다(app/features.ts)
test('account tabs are hidden while accounts are off', () => {
  render(<MemoryRouter><BottomTabs /></MemoryRouter>);
  expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual(['냉장고', '오늘 뭐 먹지', '이번 주']);
});
