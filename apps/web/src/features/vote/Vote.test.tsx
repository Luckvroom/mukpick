import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { localPolls, PollApiContext, type PollApi } from '../../data/polls';
import { votePath } from '../../domain/poll';
import { dishByName } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { VoteNewPage } from './VoteNewPage';
import { VotePage } from './VotePage';

const app = (route: string, api: PollApi) => renderApp(
  <PollApiContext.Provider value={api}>
    <Routes>
      <Route path="/vote" element={<VoteNewPage />} />
      <Route path="/vote/:id" element={<VotePage />} />
      <Route path="/dish/:slug" element={<p>요리 페이지</p>} />
    </Routes>
  </PollApiContext.Provider>,
  { route },
);

beforeEach(() => localStorage.clear());

test('pick a question and menus, make the link, then vote and see the result', async () => {
  const user = userEvent.setup();
  const api = localPolls();
  app('/vote', api);
  const make = await screen.findByRole('button', { name: '메뉴를 2개 더 골라 주세요' });
  expect(make).toBeDisabled();
  await user.click(screen.getByRole('button', { name: '야식 뭐 먹을까?' }));
  await user.click(screen.getByRole('button', { name: '김치찌개' }));
  await user.click(screen.getByRole('button', { name: '된장찌개' }));
  expect(within(screen.getByRole('region', { name: '고른 메뉴' })).getAllByRole('listitem')).toHaveLength(2);
  await user.click(screen.getByRole('button', { name: '투표 링크 만들기 (2개)' }));

  expect(await screen.findByRole('heading', { name: '야식 뭐 먹을까?' })).toBeInTheDocument();
  expect(screen.getByText('투표 링크를 만들었어요!')).toBeInTheDocument();
  // 투표 전에는 다른 사람 표를 가린다
  expect(screen.queryByText(/표 ·/)).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /김치찌개/ }));
  const kimchi = await screen.findByRole('button', { name: /김치찌개.*내 선택/ });
  expect(kimchi).toHaveAttribute('aria-pressed', 'true');
  expect(kimchi).toHaveTextContent('1표 · 100%');
  const top = screen.getByRole('region', { name: '지금 1등' });
  expect(within(top).getByRole('link', { name: '김치찌개 만드는 법 보기' })).toHaveAttribute('href', `/dish/${encodeURIComponent('김치찌개')}`);

  // 다시 누르면 표가 옮겨 간다
  await user.click(screen.getByRole('button', { name: /된장찌개/ }));
  expect(await screen.findByRole('button', { name: /된장찌개.*내 선택/ })).toHaveTextContent('1표 · 100%');
  expect(screen.getByRole('button', { name: /김치찌개/ })).toHaveTextContent('0표 · 0%');

  await user.click(screen.getByRole('button', { name: '투표 링크 보내기' }));
  const copied = await navigator.clipboard.readText();
  expect(copied).toContain('야식 뭐 먹을까? 투표해 줘!\n김치찌개 / 된장찌개');
  expect(copied).toMatch(/\/vote\/[0-9a-f-]{36}$/);
});

test('a menu page link starts the poll with that menu, and at most four can be picked', async () => {
  const user = userEvent.setup();
  app(`/vote?d=${encodeURIComponent('김치찌개')}`, localPolls());
  const picked = await screen.findByRole('region', { name: '고른 메뉴' });
  expect(within(picked).getByText('김치찌개')).toBeInTheDocument();
  for (const n of ['된장찌개', '제육볶음', '김치볶음밥']) await user.click(screen.getByRole('button', { name: n }));
  expect(screen.getByRole('button', { name: '불고기' })).toBeDisabled();
  await user.click(within(picked).getByRole('button', { name: '김치찌개 빼기' }));
  expect(screen.getByRole('button', { name: '불고기' })).toBeEnabled();
});

test('someone opening a shared link sees the menus and can vote', async () => {
  const user = userEvent.setup();
  const api = localPolls();
  const [a, b] = ['김치찌개', '된장찌개'].map(dishByName);
  const id = await api.create('오늘 저녁 뭐 먹지?', [a.id, b.id]);
  await api.vote(id, '00000000-0000-4000-8000-00000000000a', b.id); // 먼저 투표한 사람
  app(votePath(id), api);
  expect(await screen.findByText('먹고 싶은 메뉴를 눌러 주세요. 누르면 결과가 보여요.')).toBeInTheDocument();
  expect(screen.queryByText('투표 링크를 만들었어요!')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /김치찌개/ }));
  expect(await screen.findByText('2명 투표했어요. 다른 메뉴를 누르면 바꿀 수 있어요.')).toBeInTheDocument();
  expect(screen.getByText('김치찌개, 된장찌개 동점이에요!')).toBeInTheDocument();
});

test('a closed poll shows the decision and takes no more votes', async () => {
  let now = Date.parse('2027-01-01T00:00:00Z');
  const api = localPolls(localStorage, () => now);
  const [a, b] = ['김치찌개', '된장찌개'].map(dishByName);
  const id = await api.create('오늘 저녁 뭐 먹지?', [a.id, b.id]);
  await api.vote(id, '00000000-0000-4000-8000-00000000000a', a.id);
  now += 4 * 24 * 3600 * 1000;
  app(votePath(id), api);
  expect(await screen.findByText('투표가 끝났어요. 1명이 투표했어요.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /된장찌개/ })).toBeDisabled();
  expect(screen.getByRole('region', { name: '결정된 메뉴' })).toHaveTextContent('결정! 김치찌개');
});

test('a broken or unknown link says so', async () => {
  app('/vote/nope', localPolls());
  expect(await screen.findByRole('heading', { name: '투표를 찾을 수 없어요' })).toBeInTheDocument();
});
