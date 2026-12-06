import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { set } from 'idb-keyval';
import { GUEST_KEYS, localRepos } from '../../data/localRepos';
import { nextCandidate, planWeek } from '../../domain/weekly';
import { cat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { WeekPage } from './WeekPage';

const NOW = new Date('2026-12-06T03:00:00Z'); // 한국 12/6(일) 12:00
const SEED = 'dev1:2026-11-30';
const nameOf = (id: string | null) => cat.dishes.find((d) => d.id === id)?.name;

beforeEach(async () => { await set(GUEST_KEYS.deviceId, 'dev1'); });

test('seven days with today marked', async () => {
  renderApp(<WeekPage now={NOW} />, { route: '/week' });
  const cards = await screen.findAllByRole('listitem', { name: /요일 추천$/ });
  expect(cards).toHaveLength(7);
  expect(within(cards[0]).getByText('11/30')).toBeInTheDocument();
  const sun = screen.getByRole('listitem', { name: '일요일 추천' });
  expect(within(sun).getByText('오늘')).toBeInTheDocument();
  expect(within(screen.getByRole('listitem', { name: '월요일 추천' })).queryByText('오늘')).toBeNull();
  const expected = planWeek(cat, [], '2026-11-30', SEED, {});
  expect(within(sun).getByRole('heading')).toHaveTextContent(expected[6].dish!.name);
  expect(within(sun).getByText(`약 ${expected[6].dish!.kcalPerServing}kcal`)).toBeInTheDocument();
});

test('reroll swaps to next candidate and is saved', async () => {
  const user = userEvent.setup();
  const first = renderApp(<WeekPage now={NOW} />, { route: '/week' });
  const sun = await screen.findByRole('listitem', { name: '일요일 추천' });
  const want = nameOf(nextCandidate(planWeek(cat, [], '2026-11-30', SEED, {})[6]));
  await user.click(within(sun).getByRole('button', { name: '일요일 다른 메뉴로 바꾸기' }));
  expect(await within(screen.getByRole('listitem', { name: '일요일 추천' })).findByRole('heading', { name: want })).toBeInTheDocument();
  expect(await localRepos().weeklyPicks.get('2026-11-30')).toMatchObject({ 0: cat.dishes.find((d) => d.name === want)!.id });
  first.unmount();
  renderApp(<WeekPage now={NOW} />, { route: '/week' });
  expect(await within(await screen.findByRole('listitem', { name: '일요일 추천' })).findByRole('heading', { name: want })).toBeInTheDocument();
});

test('recipe link uses 10000recipe search', async () => {
  renderApp(<WeekPage now={NOW} />, { route: '/week' });
  const mon = await screen.findByRole('listitem', { name: '월요일 추천' });
  expect(within(mon).getByRole('link', { name: '레시피 보기' }).getAttribute('href')).toMatch(/^https:\/\/www\.10000recipe\.com\/recipe\/list\.html\?q=/);
});
