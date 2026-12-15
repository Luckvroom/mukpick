import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { defaultCatalogDeps } from '../../data/catalog';
import { localRepos } from '../../data/localRepos';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { byName, cloneCat, dishByName } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { CupPage } from './CupPage';

const at = () => renderApp(<Routes><Route path="/cup" element={<CupPage />} /></Routes>, { route: '/cup' });
const picks = () => screen.getAllByRole('button', { name: / 고르기$/ });

test('plays quarter, semi and final, then shows the winner with next steps', async () => {
  const user = userEvent.setup();
  at();
  expect(await screen.findByRole('heading', { level: 1, name: '메뉴 월드컵' })).toBeInTheDocument();
  expect(screen.getByText('8강')).toBeInTheDocument();
  for (let n = 0; n < 6; n++) await user.click(picks()[0]);
  expect(screen.getByText('결승')).toBeInTheDocument();
  const final = picks()[1];
  const name = final.getAttribute('aria-label')!.replace(/ 고르기$/, '');
  await user.click(final);

  expect(screen.getByText('오늘의 우승')).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument();
  const slug = encodeURIComponent(dishByName(name).slug);
  expect(screen.getByRole('link', { name: '요리 모드로 바로 시작' })).toHaveAttribute('href', `/dish/${slug}?cook=1`);
  expect(screen.getByRole('link', { name: '재료와 만드는 순서 보기' })).toHaveAttribute('href', `/dish/${slug}`);
});

test('each match shows two different dishes and moves on after a pick', async () => {
  const user = userEvent.setup();
  at();
  await screen.findByText('8강');
  const [a, b] = picks();
  expect(a).not.toHaveAccessibleName(b.getAttribute('aria-label')!);
  expect(screen.getByText('1/4')).toBeInTheDocument();
  await user.click(a);
  expect(screen.getByText('2/4')).toBeInTheDocument();
});

test('with a fridge, cards tell how many ingredients are already there', async () => {
  await localRepos().fridge.add({ kind: 'known', ingredientId: byName('두부').id, name: '두부', addedAt: '' });
  at();
  await screen.findByText('8강');
  expect(screen.getByText(/냉장고 재료로 만들 수 있는 메뉴끼리/)).toBeInTheDocument();
  for (const card of picks()) expect(within(card).getByText(/^냉장고 재료 \d+\/\d+$/)).toBeInTheDocument();
});

test('sharing the winner copies a link when the share sheet is missing', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  at();
  await screen.findByText('8강');
  for (let n = 0; n < 7; n++) await user.click(picks()[0]);
  const name = screen.getByRole('heading', { level: 1 }).textContent!;
  await user.click(screen.getByRole('button', { name: '결과 공유하기' }));
  expect(writeText).toHaveBeenCalledWith(`오늘 저녁 메뉴 월드컵 우승: ${name} ${window.location.origin}/dish/${encodeURIComponent(dishByName(name).slug)}`);
  expect(await screen.findByRole('status')).toHaveTextContent('링크를 복사했어요');
});

test('play again starts a new bracket', async () => {
  const user = userEvent.setup();
  at();
  await screen.findByText('8강');
  for (let n = 0; n < 7; n++) await user.click(picks()[0]);
  await user.click(screen.getByRole('button', { name: '다시 하기' }));
  expect(screen.getByText('8강')).toBeInTheDocument();
  expect(screen.getByText('1/4')).toBeInTheDocument();
});

test('the winner offers coupang links for what the fridge lacks', async () => {
  const user = userEvent.setup();
  const c = cloneCat();
  for (const i of c.ingredients) i.buyUrl = `https://link.coupang.com/a/${encodeURIComponent(i.name)}`;
  await defaultCatalogDeps.cache.set(c);
  at();
  await screen.findByText('8강');
  for (let n = 0; n < 7; n++) await user.click(picks()[0]);
  const group = screen.getByRole('group', { name: '이 메뉴에 없는 재료 사기' });
  const name = screen.getByRole('heading', { level: 1 }).textContent!;
  const keys = dishByName(name).keyIngredientIds.length;
  expect(within(group).getAllByRole('link', { name: /쿠팡에서 보기$/ })).toHaveLength(keys);
  expect(within(group).getByText(COUPANG_NOTICE)).toBeInTheDocument();
});
