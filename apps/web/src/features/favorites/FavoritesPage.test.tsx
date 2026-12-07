import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { dishByName } from '../../test/catalog';
import { memoryRepos } from '../../test/memoryRepos';
import { guestAuth, renderApp, userAuth } from '../../test/render';
import { DishPage } from '../dish/DishPage';
import { FavoritesPage } from './FavoritesPage';

// 이 파일은 계정 기능이 켜졌을 때의 동작을 본다(지금 앱에서는 꺼져 있다: app/features.ts)
vi.mock('../../app/features', () => ({ ACCOUNT_ENABLED: true }));

function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + l.search}</p>; }

const app = (route: string, opts: Parameters<typeof renderApp>[1] = {}) => renderApp(
  <>
    <Routes>
      <Route path="/favorites" element={<FavoritesPage />} />
      <Route path="/dish/:slug" element={<DishPage />} />
      <Route path="/login" element={<p>로그인 화면</p>} />
    </Routes>
    <Where />
  </>, { route, ...opts });

const kimchi = dishByName('김치찌개');

test('guest heart sends to login with return path', async () => {
  app(`/dish/${encodeURIComponent(kimchi.slug)}`, { auth: guestAuth });
  await userEvent.click(await screen.findByRole('button', { name: /저장/ }));
  expect(await screen.findByText('로그인 화면')).toBeInTheDocument();
  expect(screen.getByTestId('where').textContent).toBe(`/login?next=${encodeURIComponent(`/dish/${encodeURIComponent(kimchi.slug)}`)}`);
});

test('guest favorites page asks to log in', async () => {
  app('/favorites', { auth: guestAuth });
  const link = await screen.findByRole('link', { name: '로그인하기' });
  expect(link).toHaveAttribute('href', '/login?next=%2Ffavorites');
});

test('member saves a dish and sees it listed', async () => {
  const { repos, state } = memoryRepos();
  app(`/dish/${encodeURIComponent(kimchi.slug)}`, { auth: userAuth(), remote: () => repos });
  const btn = await screen.findByRole('button', { name: /저장/ });
  expect(btn).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(btn);
  await waitFor(() => expect(state.favorites).toEqual([kimchi.id]));
  expect(screen.getByRole('button', { name: /저장됨/ })).toHaveAttribute('aria-pressed', 'true');
});

test('member list shows saved dish and removes it', async () => {
  const { repos, state } = memoryRepos();
  state.favorites.push(kimchi.id);
  app('/favorites', { auth: userAuth(), remote: () => repos });
  expect(await screen.findByRole('listitem', { name: '김치찌개 메뉴' })).toBeInTheDocument();
  const heart = screen.getByRole('button', { name: '김치찌개 즐겨찾기' });
  expect(heart).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(heart);
  expect(await screen.findByText('아직 저장한 메뉴가 없어요. 검색 결과에서 하트를 눌러 저장해 보세요.')).toBeInTheDocument();
  expect(state.favorites).toEqual([]);
});
