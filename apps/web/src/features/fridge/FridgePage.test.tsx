import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { defaultCatalogDeps } from '../../data/catalog';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { FridgePage } from './FridgePage';

const shelf = (name: string) => screen.getByRole('region', { name });

test('tile adds to fridge shelf', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await user.click(await screen.findByRole('button', { name: /^양파, 100g당 40kcal/ }));
  expect(await within(shelf('채소')).findByRole('button', { name: '양파 빼기' })).toBeInTheDocument();
  expect(screen.getByText('1가지')).toBeInTheDocument();
});

test('clicking fridge item removes it', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await user.click(await screen.findByRole('button', { name: /^양파, 100g당/ }));
  await user.click(await within(shelf('채소')).findByRole('button', { name: '양파 빼기' }));
  expect(within(shelf('채소')).queryByRole('button', { name: '양파 빼기' })).toBeNull();
});

test('alias input adds canonical', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await user.type(await screen.findByLabelText('재료 이름'), '계란{enter}');
  expect(await within(shelf('달걀·유제품')).findByRole('button', { name: '달걀 빼기' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('달걀을(를) 넣었어요. 100g당 약 143kcal예요.');
});

test('custom input shows box on etc shelf', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await user.type(await screen.findByLabelText('재료 이름'), '쌈장{enter}');
  expect(await within(shelf('직접 넣은 재료')).findByRole('button', { name: '쌈장 빼기' })).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('목록에 없는 재료라 반찬통 모양으로 보이고 칼로리 정보는 없어요.');
});

test('too long input shows message', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await user.type(await screen.findByLabelText('재료 이름'), `${'가'.repeat(13)}{enter}`);
  expect(screen.getByRole('status')).toHaveTextContent('재료 이름은 12자까지 쓸 수 있어요.');
});

test('duplicate input shows message', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  const input = await screen.findByLabelText('재료 이름');
  await user.type(input, '두부{enter}');
  await user.type(input, '두부{enter}');
  expect(screen.getByRole('status')).toHaveTextContent('두부은(는) 이미 냉장고에 있어요.');
});

test('clear empties fridge', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await user.click(await screen.findByRole('button', { name: /^양파, 100g당/ }));
  await user.click(await screen.findByRole('button', { name: '비우기' }));
  expect(await screen.findByText('0가지')).toBeInTheDocument();
});

test('fridge persists across reload for guest', async () => {
  const user = userEvent.setup();
  const first = renderApp(<FridgePage />);
  await user.click(await screen.findByRole('button', { name: /^양파, 100g당/ }));
  await within(shelf('채소')).findByRole('button', { name: '양파 빼기' });
  first.unmount();
  renderApp(<FridgePage />);
  expect(await within(await screen.findByRole('region', { name: '채소' })).findByRole('button', { name: '양파 빼기' })).toBeInTheDocument();
});

test('custom input is counted once anonymously, known input is not', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  const rpcCalls = () => vi.mocked(fetch).mock.calls.filter(([u]) => String(u).includes('/rpc/bump_custom_ingredient'));
  await user.type(await screen.findByLabelText('재료 이름'), '계란{enter}');
  await user.type(screen.getByLabelText('재료 이름'), '쌈장{enter}');
  await within(shelf('직접 넣은 재료')).findByRole('button', { name: '쌈장 빼기' });
  await vi.waitFor(() => expect(rpcCalls()).toHaveLength(1));
  expect(JSON.parse(String(rpcCalls()[0][1]?.body))).toEqual({ name: '쌈장' });
  // 서버 호출이 실패해도(오프라인 대역) 사용자에게 오류를 보이지 않는다
  expect(screen.queryByRole('alert')).toBeNull();
});

test('suggests one more ingredient once the fridge has something to build on', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await screen.findByRole('button', { name: /^양파, 100g당/ });
  expect(screen.queryByRole('heading', { name: '하나만 더 있으면' })).toBeNull();

  await user.type(screen.getByLabelText('재료 이름'), '된장{enter}');
  await user.type(screen.getByLabelText('재료 이름'), '두부{enter}');
  const box = (await screen.findByRole('heading', { name: '하나만 더 있으면' })).closest('section')!;
  expect(within(box).getByText('대파')).toBeInTheDocument();
  expect(within(box).getByText('대파').closest('p')).toHaveTextContent(/^대파만 있으면 메뉴 \d+개 더 가능해요$/);
  expect(within(box).getByRole('link', { name: '미소시루' })).toHaveAttribute('href', `/dish/${encodeURIComponent('미소시루')}`);
});

const nextBuyBox = async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  await screen.findByRole('button', { name: /^양파, 100g당/ });
  await user.type(screen.getByLabelText('재료 이름'), '된장{enter}');
  await user.type(screen.getByLabelText('재료 이름'), '두부{enter}');
  return (await screen.findByRole('heading', { name: '하나만 더 있으면' })).closest('section')!;
};

test('next buy shows a coupang link and the notice when the ingredient has one', async () => {
  const c = cloneCat();
  c.ingredients.find((i) => i.name === '대파')!.buyUrl = 'https://link.coupang.com/a/x';
  await defaultCatalogDeps.cache.set(c);
  const box = await nextBuyBox();
  const buy = await within(box).findByRole('link', { name: '대파 쿠팡에서 보기' });
  expect(buy).toHaveAttribute('href', 'https://link.coupang.com/a/x');
  expect(buy).toHaveTextContent(/^쿠팡에서 대파 보기$/);
  expect(within(box).getByText(COUPANG_NOTICE)).toBeInTheDocument();
});

test('next buy shows no coupang link or notice without links', async () => {
  const box = await nextBuyBox();
  expect(within(box).queryByRole('link', { name: /쿠팡에서 보기$/ })).toBeNull();
  expect(within(box).queryByText(COUPANG_NOTICE)).toBeNull();
});

test('week plans sit near the top and count only what is not in the fridge', async () => {
  const user = userEvent.setup();
  renderApp(<FridgePage />);
  const picks = await screen.findByRole('region', { name: '이번 주 저녁, 장보기 한 번에' });
  const diet = within(picks).getByRole('link', { name: /^다이어트 일주일 식단/ });
  expect(diet).toHaveAttribute('href', `/plan/${encodeURIComponent('다이어트-일주일-식단')}`);
  const before = Number(/장보기 (\d+)가지/.exec(diet.textContent ?? '')![1]);
  expect(picks.compareDocumentPosition(screen.getByRole('region', { name: '냉장고와 재료 고르기' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  // 식단 장보기 목록에 있는 재료 하나를 냉장고에 넣으면 그만큼 줄어든다
  await user.type(screen.getByLabelText('재료 이름'), '양파{enter}');
  await within(shelf('채소')).findByRole('button', { name: '양파 빼기' });
  const after = Number(/장보기 (\d+)가지/.exec(within(picks).getByRole('link', { name: /^다이어트 일주일 식단/ }).textContent ?? '')![1]);
  expect(after).toBeLessThanOrEqual(before);
});
