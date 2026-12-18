import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Dish } from '../../domain/types';
import { byName, dishByName } from '../../test/catalog';
import { CookMode } from './CookMode';

const dish: Dish = {
  ...dishByName('김치찌개'),
  steps: ['돼지고기와 김치를 3분쯤 볶아요.', '물을 붓고 15분 끓여요.', '두부를 넣고 마무리해요.'],
};
const ingredients = ['김치', '돼지고기', '두부'].map(byName);

function setup({ have = new Set<string>(), now = () => Date.now() } = {}) {
  const onClose = vi.fn();
  render(<MemoryRouter><CookMode dish={dish} ingredients={ingredients} have={have} onClose={onClose} now={now} /></MemoryRouter>);
  return { onClose };
}

test('starts with ingredient prep, fridge ones already checked', async () => {
  const user = userEvent.setup();
  setup({ have: new Set([byName('김치').id]) });
  const dialog = screen.getByRole('dialog', { name: '김치찌개 요리 모드' });
  expect(within(dialog).getByRole('heading', { name: '재료 준비' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '김치' })).toHaveAttribute('aria-pressed', 'true');
  const pork = screen.getByRole('button', { name: '돼지고기' });
  expect(pork).toHaveAttribute('aria-pressed', 'false');
  await user.click(pork);
  expect(pork).toHaveAttribute('aria-pressed', 'true');
});

test('prep screen lists 2-serving amounts', () => {
  setup();
  const list = screen.getByRole('list', { name: '2인분 재료 분량' });
  expect(within(list).getByText('김치 300g (2컵)')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '2인분 분량' })).toBeInTheDocument();
});

test('walks through every step to the finish, and back', async () => {
  const user = userEvent.setup();
  const { onClose } = setup();
  await user.click(screen.getByRole('button', { name: '요리 시작' }));
  expect(screen.getByRole('heading', { name: '1단계' })).toBeInTheDocument();
  expect(screen.getByText('돼지고기와 김치를 3분쯤 볶아요.')).toBeInTheDocument();
  expect(screen.getByText('1 / 3단계')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '다음 단계' }));
  await user.click(screen.getByRole('button', { name: '이전' }));
  expect(screen.getByRole('heading', { name: '1단계' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '다음 단계' }));
  await user.click(screen.getByRole('button', { name: '다음 단계' }));
  await user.click(screen.getByRole('button', { name: '완성' }));
  expect(screen.getByRole('heading', { name: '다 됐어요!' })).toBeInTheDocument();
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  await user.click(screen.getByRole('button', { name: '레시피로 돌아가기' }));
  expect(onClose).toHaveBeenCalled();
});

test('arrow keys move between steps and escape closes', () => {
  const { onClose } = setup();
  fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(screen.getByRole('heading', { name: '1단계' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  expect(screen.getByRole('heading', { name: '재료 준비' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onClose).toHaveBeenCalled();
});

test('a step time becomes a timer that keeps running on other steps and rings when done', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  const vibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  let t = 1_000_000;
  setup({ now: () => t });
  fireEvent.click(screen.getByRole('button', { name: '요리 시작' }));
  fireEvent.click(screen.getByRole('button', { name: '다음 단계' }));
  fireEvent.click(screen.getByRole('button', { name: '15분 타이머' }));
  const timers = screen.getByRole('list', { name: '타이머' });
  expect(within(timers).getByText('15:00')).toBeInTheDocument();
  expect(within(timers).getByText('2단계 15분')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: '다음 단계' }));
  t += 61_000;
  act(() => { vi.advanceTimersByTime(300); });
  expect(within(timers).getByText('13:59')).toBeInTheDocument();

  t += 15 * 60_000;
  act(() => { vi.advanceTimersByTime(300); });
  expect(within(timers).getByText('끝!')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('15분 타이머가 끝났어요');
  expect(vibrate).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: '2단계 15분 타이머 지우기' }));
  expect(screen.queryByRole('list', { name: '타이머' })).toBeNull();
  vi.useRealTimers();
});

test('keeps the screen on while open and lets it go when closed', async () => {
  const release = vi.fn().mockResolvedValue(undefined);
  const request = vi.fn().mockResolvedValue({ release, addEventListener: vi.fn() });
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  const onClose = vi.fn();
  const view = render(<MemoryRouter><CookMode dish={dish} ingredients={ingredients} have={new Set()} onClose={onClose} /></MemoryRouter>);
  expect(await screen.findByText('요리하는 동안 화면이 꺼지지 않아요')).toBeInTheDocument();
  expect(request).toHaveBeenCalledWith('screen');
  view.unmount();
  expect(release).toHaveBeenCalled();
  Reflect.deleteProperty(navigator, 'wakeLock');
});

test('prep lists coupang links for ingredients not ready yet, and finishing points to the shopping list', async () => {
  const user = userEvent.setup();
  const linked = ingredients.map((i) => ({ ...i, buyUrl: `https://link.coupang.com/a/${encodeURIComponent(i.name)}` }));
  render(<MemoryRouter><CookMode dish={dish} ingredients={linked} have={new Set([byName('김치').id])} onClose={() => undefined} /></MemoryRouter>);
  const group = screen.getByRole('group', { name: '준비 안 된 재료 사기' });
  expect(within(group).queryByRole('link', { name: '김치 쿠팡에서 보기' })).toBeNull();
  expect(within(group).getByRole('link', { name: '두부 쿠팡에서 보기' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '두부' }));
  expect(within(screen.getByRole('group', { name: '준비 안 된 재료 사기' })).queryByRole('link', { name: '두부 쿠팡에서 보기' })).toBeNull();
  for (let n = 0; n < 4; n++) fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(screen.getByRole('link', { name: '이번 주 장보기 목록 보기' })).toHaveAttribute('href', '/shopping');
});
