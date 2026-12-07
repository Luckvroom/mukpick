import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { renderApp } from '../../test/render';
import { ALL_CATEGORIES, useUiStore } from '../../app/uiStore';
import { matchDishes } from '../../domain/match';
import { byName, cat } from '../../test/catalog';
import { CategoryPicker } from './CategoryPicker';

function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + l.search}</p>; }
const ui = (count: number, ingredientIds?: string[]) => (
  <Routes>
    <Route path="/" element={<CategoryPicker fridgeCount={count} ingredientIds={ingredientIds} />} />
    <Route path="/results" element={<Where />} />
  </Routes>
);

beforeEach(() => { localStorage.clear(); useUiStore.setState({ cats: ALL_CATEGORIES, random: false }); });
afterEach(() => { vi.restoreAllMocks(); });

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

const CATS = ['양식', '일식', '한식', '다이어트식', '군것질'];

test('random is off by default and replaces the category choice when picked', async () => {
  const user = userEvent.setup();
  renderApp(ui(3));
  const random = await screen.findByRole('button', { name: '랜덤' });
  expect(random).toHaveAttribute('aria-pressed', 'false');
  await user.click(random);
  expect(random).toHaveAttribute('aria-pressed', 'true');
  for (const n of CATS) expect(screen.getByRole('button', { name: n })).toHaveAttribute('aria-pressed', 'false');
});

test('random search goes to one category that has a menu for the fridge', async () => {
  const user = userEvent.setup();
  const fridge = [byName('김치').id, byName('돼지고기').id];
  const withMenu = ALL_CATEGORIES.filter((id) => matchDishes(cat, fridge, [id]).length > 0);
  vi.spyOn(Math, 'random').mockReturnValue(0.999);
  renderApp(ui(2, fridge));
  await user.click(await screen.findByRole('button', { name: '랜덤' }));
  await user.click(screen.getByRole('button', { name: '메뉴 찾기' }));
  expect(screen.getByTestId('where')).toHaveTextContent(`/results?cats=${withMenu[withMenu.length - 1]}&random=1`);
});

test('random search works even when no category is selected', async () => {
  const user = userEvent.setup();
  useUiStore.setState({ cats: [], random: false });
  renderApp(ui(2));
  await user.click(await screen.findByRole('button', { name: '랜덤' }));
  await user.click(screen.getByRole('button', { name: '메뉴 찾기' }));
  expect(screen.getByTestId('where').textContent).toMatch(/^\/results\?cats=(western|japanese|korean|diet|snack)&random=1$/);
});

test('picking a category turns random off and selects just that one', async () => {
  const user = userEvent.setup();
  renderApp(ui(2));
  await user.click(await screen.findByRole('button', { name: '랜덤' }));
  await user.click(screen.getByRole('button', { name: '일식' }));
  expect(screen.getByRole('button', { name: '랜덤' })).toHaveAttribute('aria-pressed', 'false');
  for (const n of CATS) expect(screen.getByRole('button', { name: n })).toHaveAttribute('aria-pressed', n === '일식' ? 'true' : 'false');
  await user.click(screen.getByRole('button', { name: '메뉴 찾기' }));
  expect(screen.getByTestId('where')).toHaveTextContent('/results?cats=japanese');
});

test('turning random off again brings the earlier choice back', async () => {
  const user = userEvent.setup();
  renderApp(ui(2));
  await user.click(await screen.findByRole('button', { name: '군것질' }));
  await user.click(screen.getByRole('button', { name: '랜덤' }));
  await user.click(screen.getByRole('button', { name: '랜덤' }));
  for (const n of CATS) expect(screen.getByRole('button', { name: n })).toHaveAttribute('aria-pressed', n === '군것질' ? 'false' : 'true');
});
