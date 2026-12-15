import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useUiStore } from '../../app/uiStore';
import { FridgePage } from '../fridge/FridgePage';
import { renderApp } from '../../test/render';

function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname}{l.search}</p>; }
const at = () => renderApp(<Routes><Route path="/" element={<FridgePage />} /><Route path="/results" element={<Where />} /></Routes>);
const quick = (n: number) => screen.queryByRole('button', { name: `재료 ${n}가지로 메뉴 찾기` });

afterEach(() => act(() => useUiStore.setState({ cats: ['western', 'japanese', 'korean', 'diet', 'snack'], random: false })));

test('no quick search bar while the fridge is empty', async () => {
  at();
  await screen.findByRole('heading', { name: '재료 넣기' });
  expect(quick(0)).toBeNull();
});

test('after adding ingredients, the bar sums them up and searches right away', async () => {
  const user = userEvent.setup();
  at();
  for (const n of ['양파', '감자', '당근', '대파']) await user.click(await screen.findByRole('button', { name: new RegExp(`^${n},`) }));
  expect(screen.getByText('양파·감자·당근 외 1가지')).toBeInTheDocument();
  expect(screen.getByText('모든 음식')).toBeInTheDocument();
  await user.click(quick(4)!);
  expect(screen.getByTestId('where')).toHaveTextContent('/results?cats=western,japanese,korean,diet,snack');
});

test('the bar follows the chosen food kinds and random', async () => {
  const user = userEvent.setup();
  at();
  await user.click(await screen.findByRole('button', { name: /^양파,/ }));
  await user.click(screen.getByRole('button', { name: '양식' }));
  await user.click(screen.getByRole('button', { name: '일식' }));
  expect(screen.getByText('한식·다이어트식·군것질')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '랜덤' }));
  expect(screen.getByText('랜덤', { selector: 'span' })).toBeInTheDocument();
  await user.click(quick(1)!);
  expect(screen.getByTestId('where')).toHaveTextContent(/^\/results\?random=\d+$/);
});

test('with no food kind chosen, the bar stays on the page instead of searching', async () => {
  const user = userEvent.setup();
  act(() => useUiStore.setState({ cats: [], random: false }));
  at();
  await user.click(await screen.findByRole('button', { name: /^양파,/ }));
  expect(screen.getByText('음식 구분 없음')).toBeInTheDocument();
  await user.click(quick(1)!);
  expect(screen.queryByTestId('where')).toBeNull();
});
