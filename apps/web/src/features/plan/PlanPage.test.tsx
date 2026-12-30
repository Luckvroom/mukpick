import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultCatalogDeps } from '../../data/catalog';
import { cloneCat } from '../../test/catalog';
import { Route, Routes } from 'react-router-dom';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { findPlan } from '../../domain/plans';
import { cat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { PlanPage } from './PlanPage';

const show = (slug: string) => renderApp(<Routes><Route path="/plan/:slug" element={<PlanPage />} /></Routes>, { route: `/plan/${encodeURIComponent(slug)}` });

test('shows seven dinners, the calorie total and the shopping list', async () => {
  const plan = findPlan(cat, '다이어트-일주일-식단')!;
  show(plan.slug);
  expect(await screen.findByRole('heading', { level: 1, name: plan.title })).toBeInTheDocument();
  const days = within(screen.getByRole('list', { name: '요일별 저녁' })).getAllByRole('listitem');
  expect(days).toHaveLength(7);
  expect(days[0]).toHaveTextContent(`월${plan.days[0].dish.name}`);
  expect(within(days[0]).getByRole('link', { name: plan.days[0].dish.name })).toHaveAttribute('href', `/dish/${encodeURIComponent(plan.days[0].dish.slug)}`);
  expect(screen.getByText((_, el) => el?.tagName === 'P' && !!el.textContent?.startsWith('일주일 합계'))).toHaveTextContent(`약 ${plan.totalKcal.toLocaleString('ko-KR')}kcal`);
  const shop = screen.getByRole('region', { name: '장보기 목록' });
  expect(within(shop).getByRole('heading', { name: `장보기 목록 ${plan.shopping.length}가지` })).toBeInTheDocument();
  expect(within(shop).getAllByRole('listitem')).toHaveLength(plan.shopping.length);
  // 번들 카탈로그에는 재료 쿠팡 링크가 없지만 '함께 사면 좋은 것' 링크가 있어 고지는 한 번 보인다
  expect(screen.getAllByText(COUPANG_NOTICE)).toHaveLength(1);
  expect(screen.getByRole('region', { name: '함께 사면 좋은 것' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '자취 일주일 식단' })).toHaveAttribute('href', `/plan/${encodeURIComponent('자취-일주일-식단')}`);
});

test('an unknown plan says so', async () => {
  show('없는-식단');
  expect(await screen.findByRole('heading', { level: 1, name: '찾는 식단이 없어요' })).toBeInTheDocument();
});

test('the whole shopping list goes to coupang in one trip', async () => {
  const user = userEvent.setup();
  const c = cloneCat();
  for (const i of c.ingredients) i.buyUrl = `https://link.coupang.com/a/${encodeURIComponent(i.name)}`;
  await defaultCatalogDeps.cache.set(c);
  const plan = findPlan(c, '자취-일주일-식단')!;
  show(plan.slug);
  const shop = await screen.findByRole('region', { name: '장보기 목록' });
  const first = plan.shopping[0].ingredient;
  const go = await within(shop).findByRole('link', { name: `재료 ${plan.shopping.length}개 목록 복사하고 쿠팡에서 ${first.name}부터 보기` });
  expect(go).toHaveAttribute('href', first.buyUrl);
  expect(within(shop).getByText(new RegExp(`살 재료 ${plan.shopping.length}개 이름을 복사하고`))).toBeInTheDocument();
  // 버튼이 긴 목록보다 먼저 보인다
  expect(go.compareDocumentPosition(within(shop).getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await user.click(go);
  expect(await navigator.clipboard.readText()).toBe(plan.shopping.map((x) => x.ingredient.name).join(', '));
});
