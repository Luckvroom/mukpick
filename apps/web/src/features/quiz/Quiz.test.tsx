import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { MAX_TRIES, quizFor } from '../../domain/quiz';
import { cat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { QuizBanner } from './QuizBanner';
import { QuizPage } from './QuizPage';

const DAY = '2027-01-05';
const q = quizFor(cat, DAY)!;
const wrong = q.options.filter((d) => d.id !== q.answer.id);
const firstClue = q.clues[0].kind === 'ingredient' ? q.clues[0].ingredient.name : '';

const app = (route = '/quiz') => renderApp(
  <Routes>
    <Route path="/quiz" element={<QuizPage />} />
    <Route path="/" element={<QuizBanner />} />
    <Route path="/dish/:slug" element={<p>요리 페이지</p>} />
  </Routes>,
  { route },
);

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${DAY}T03:00:00Z`)); // 한국 시간 낮 12시
});
afterEach(() => vi.useRealTimers());

test('starts with one clue open and six options', async () => {
  app();
  expect(await screen.findByText(`오늘의 메뉴 #${q.number} · 1/5(화)`)).toBeInTheDocument();
  const clues = screen.getByRole('list', { name: '힌트' });
  expect(within(clues).getByLabelText(`힌트 1: ${firstClue}`)).toBeInTheDocument();
  expect(within(clues).getByLabelText('힌트 2: 아직 안 열렸어요')).toBeInTheDocument();
  expect(within(screen.getByRole('group', { name: '보기' })).getAllByRole('button')).toHaveLength(6);
});

test('a wrong pick opens one more clue and greys that option out', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: wrong[0].name }));
  expect(screen.getByRole('button', { name: `${wrong[0].name} (오답)` })).toBeDisabled();
  expect(screen.queryByLabelText('힌트 2: 아직 안 열렸어요')).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(`남은 기회 ${MAX_TRIES - 1}번`);
});

test('solving shows the answer, the recipe link and a share text without the answer', async () => {
  const user = userEvent.setup();
  app();
  await user.click(await screen.findByRole('button', { name: wrong[0].name }));
  await user.click(screen.getByRole('button', { name: q.answer.name }));
  const result = screen.getByRole('region', { name: '결과' });
  expect(within(result).getByText('정답! 2번 만에 맞혔어요')).toBeInTheDocument();
  expect(within(result).getByRole('heading', { name: q.answer.name })).toBeInTheDocument();
  expect(within(result).getByText(/연속/)).toHaveTextContent('연속 1일째 맞히는 중');
  expect(within(result).getByRole('link', { name: `${q.answer.name} 만드는 법 보기` }))
    .toHaveAttribute('href', `/dish/${encodeURIComponent(q.answer.slug)}`);
  expect(screen.queryByRole('group', { name: '보기' })).not.toBeInTheDocument();
  await user.click(within(result).getByRole('button', { name: '결과 자랑하기' }));
  const copied = await navigator.clipboard.readText();
  expect(copied).toContain(`먹픽 오늘의 메뉴 #${q.number} ■■□□□ 2번 만에 맞힘`);
  expect(copied).toContain('/quiz');
  expect(copied).not.toContain(q.answer.name);
});

test('running out of tries reveals the answer', async () => {
  const user = userEvent.setup();
  app();
  for (const d of wrong.slice(0, MAX_TRIES)) await user.click(await screen.findByRole('button', { name: d.name }));
  const result = screen.getByRole('region', { name: '결과' });
  expect(within(result).getByText('아쉬워요, 정답은')).toBeInTheDocument();
  expect(within(result).getByRole('heading', { name: q.answer.name })).toBeInTheDocument();
  expect(within(result).queryByText(/연속/)).not.toBeInTheDocument();
});

test('progress stays on this device, and the home banner shows today is done', async () => {
  const user = userEvent.setup();
  const first = app();
  await user.click(await screen.findByRole('button', { name: q.answer.name }));
  first.unmount();
  const again = app();
  expect(await screen.findByText('첫 힌트에 정답!')).toBeInTheDocument();
  again.unmount();
  app('/');
  expect(await screen.findByRole('link', { name: /오늘 문제를 맞혔어요/ })).toHaveAttribute('href', '/quiz');
});

test('the home banner invites you before you play', async () => {
  app('/');
  const link = await screen.findByRole('link', { name: /오늘의 메뉴 맞히기/ });
  expect(link).toHaveTextContent(`#${q.number}`);
  expect(link).toHaveTextContent('재료만 보고 무슨 메뉴인지 맞혀 보세요');
});
