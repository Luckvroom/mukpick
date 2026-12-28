import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { localRepos } from '../../data/localRepos';
import { testTypePath } from '../../domain/fridgeType';
import { readyDishes } from '../../domain/share';
import { byName, cat, ids } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { FridgeTestPage } from './FridgeTestPage';
import { FridgeTypePage } from './FridgeTypePage';

const app = (route: string) => renderApp(
  <Routes>
    <Route path="/test" element={<FridgeTestPage />} />
    <Route path="/test/:slug" element={<FridgeTypePage />} />
    <Route path="/" element={<p>첫 화면</p>} />
  </Routes>,
  { route },
);
const KOREAN = ['김치', '돼지고기', '두부', '대파', '양파', '당근'];
const resultAt = (slug: string, names: string[]) => app(`${testTypePath(slug)}?i=${encodeURIComponent(names.join(','))}`);

test('pick ingredients, see my type, share it', async () => {
  const user = userEvent.setup();
  app('/test');
  const go = await screen.findByRole('button', { name: '재료를 눌러 주세요' });
  expect(go).toBeDisabled();
  for (const n of KOREAN) await user.click(screen.getByRole('button', { name: n }));
  expect(screen.getByRole('button', { name: KOREAN[0] })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: '결과 보기 (6개)' }));

  const card = await screen.findByRole('region', { name: '내 냉장고 유형' });
  expect(within(card).getByRole('heading', { level: 1 })).toHaveTextContent('한식 지킴이형');
  const ready = readyDishes(cat, ids(...KOREAN));
  expect(card).toHaveTextContent(`재료 6개 · 지금 바로 만들 수 있는 메뉴 ${ready.length}개`);
  await user.click(screen.getByRole('button', { name: '결과 공유하기' }));
  const copied = await navigator.clipboard.readText();
  expect(copied).toContain(`내 냉장고는 한식 지킴이형! 지금 바로 만들 수 있는 메뉴 ${ready.length}개. 너는 무슨 유형?`);
  expect(copied).toContain(`/test/${encodeURIComponent('한식-지킴이형')}?i=`);
  expect(screen.getByRole('link', { name: '다시 하기' })).toHaveAttribute('href', '/test');
});

test('ingredients already in my fridge come pre-picked', async () => {
  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('달걀').id, name: '달걀', addedAt: '2026-12-28T00:00:00Z' });
  app('/test');
  expect(await screen.findByRole('button', { name: '달걀' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText(/미리 골라 뒀어요/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '결과 보기 (1개)' })).toBeEnabled();
});

test('a shared result invites the friend to take the test', async () => {
  resultAt('한식-지킴이형', KOREAN);
  const card = await screen.findByRole('region', { name: '친구의 냉장고 유형' });
  expect(within(card).getByRole('list', { name: '냉장고 재료' })).toHaveTextContent('김치');
  expect(screen.getByRole('link', { name: '나도 테스트하기' })).toHaveAttribute('href', '/test');
  const menus = screen.getByRole('region', { name: '바로 만들 수 있는 메뉴' });
  expect(within(menus).getByRole('link', { name: '김치찌개' })).toHaveAttribute('href', `/dish/${encodeURIComponent('김치찌개')}`);
});

test('a wrong type in the address moves to the type the ingredients give', async () => {
  resultAt('달콤-간식형', KOREAN);
  const card = await screen.findByRole('region', { name: '친구의 냉장고 유형' });
  expect(within(card).getByRole('heading', { level: 1 })).toHaveTextContent('한식 지킴이형');
});

test('a type page without ingredients introduces the type and lists the others', async () => {
  app(testTypePath('계란-장인형'));
  const card = await screen.findByRole('region', { name: '냉장고 유형' });
  expect(within(card).getByRole('heading', { level: 1 })).toHaveTextContent('계란 장인형');
  expect(screen.getByRole('link', { name: '테스트하기' })).toHaveAttribute('href', '/test');
  const others = screen.getByRole('navigation', { name: '다른 유형' });
  expect(within(others).getAllByRole('link')).toHaveLength(9);
  expect(screen.queryByRole('button', { name: '결과 공유하기' })).not.toBeInTheDocument();
});

test('an unknown type says so', async () => {
  app(testTypePath('없는-유형'));
  expect(await screen.findByRole('heading', { name: '모르는 유형이에요' })).toBeInTheDocument();
});

test('my result can put its ingredients into my fridge', async () => {
  const user = userEvent.setup();
  app('/test');
  for (const n of KOREAN) await user.click(await screen.findByRole('button', { name: n }));
  await user.click(screen.getByRole('button', { name: '결과 보기 (6개)' }));
  await user.click(await screen.findByRole('button', { name: '이 재료 내 냉장고에 넣기' }));
  expect(await screen.findByText(/^냉장고에 넣었어요: /)).toHaveAttribute('role', 'status');
  const saved = await localRepos().fridge.list();
  expect(saved.map((i) => i.name).sort()).toEqual([...KOREAN].sort());
});
