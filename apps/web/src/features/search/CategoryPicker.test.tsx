import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { renderApp } from '../../test/render';
import { ALL_CATEGORIES, useUiStore } from '../../app/uiStore';
import { CategoryPicker } from './CategoryPicker';

function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + l.search}</p>; }
const ui = (count: number) => (
  <Routes>
    <Route path="/" element={<CategoryPicker fridgeCount={count} />} />
    <Route path="/results" element={<Where />} />
  </Routes>
);

beforeEach(() => { localStorage.clear(); useUiStore.setState({ cats: ALL_CATEGORIES }); });

test('all categories selected by default and search navigates', async () => {
  const user = userEvent.setup();
  renderApp(ui(3));
  await screen.findByRole('button', { name: '메뉴 찾기' });
  for (const n of ['양식', '일식', '한식', '다이어트식', '군것질']) expect(screen.getByRole('button', { name: n })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: '한식' }));
  await user.click(screen.getByRole('button', { name: '메뉴 찾기' }));
  expect(screen.getByTestId('where')).toHaveTextContent('/results?cats=western,japanese,diet,snack');
});

test('empty fridge shows error', async () => {
  const user = userEvent.setup();
  renderApp(ui(0));
  await user.click(await screen.findByRole('button', { name: '메뉴 찾기' }));
  expect(screen.getByRole('alert')).toHaveTextContent('냉장고에 재료를 하나 이상 넣어 주세요.');
});

test('no category shows error', async () => {
  const user = userEvent.setup();
  renderApp(ui(2));
  await screen.findByRole('button', { name: '메뉴 찾기' });
  for (const n of ['양식', '일식', '한식', '다이어트식', '군것질']) await user.click(screen.getByRole('button', { name: n }));
  await user.click(screen.getByRole('button', { name: '메뉴 찾기' }));
  expect(screen.getByRole('alert')).toHaveTextContent('음식 구분을 하나 이상 골라 주세요.');
});

test('selection persists to storage', async () => {
  const user = userEvent.setup();
  renderApp(ui(1));
  await user.click(await screen.findByRole('button', { name: '군것질' }));
  expect(screen.getByRole('button', { name: '군것질' })).toHaveAttribute('aria-pressed', 'false');
  expect(JSON.parse(localStorage.getItem('ui.cats')!).state.cats).toEqual(['western', 'japanese', 'korean', 'diet']);
});
