import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { set } from 'idb-keyval';
import { useLocation } from 'react-router-dom';
import { localRepos } from '../../data/localRepos';
import { defaultCatalogDeps } from '../../data/catalog';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { randomDishes } from '../../domain/randomDishes';
import { byName, cat, cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { ResultsPage } from './ResultsPage';

async function stock(...names: string[]) {
  const r = localRepos();
  for (const n of names) await r.fridge.add({ kind: 'known', ingredientId: byName(n).id, name: n, addedAt: '' });
}

test('shows ready verdict and missing chips', async () => {
  await stock('김치', '돼지고기', '두부', '대파', '양파', '당근');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  const rows = await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(within(rows[0]).getByRole('heading', { name: /김치찌개/ })).toBeInTheDocument();
  expect(within(rows[0]).getByText('약 350kcal')).toBeInTheDocument();
  expect(within(rows[0]).getByText('지금 있는 재료로 만들 수 있어요')).toBeInTheDocument();
  expect(within(rows[0]).getByText('한식, 1인분 기준')).toBeInTheDocument();
  const jeyuk = rows.find((r) => within(r).queryByRole('heading', { name: /제육볶음/ }))!;
  expect(within(jeyuk).getByText('1가지만 더 있으면 돼요')).toBeInTheDocument();
  expect(within(jeyuk).getByText('고추장 없음')).toBeInTheDocument();
  expect(screen.getByText(/한식에서 \d+개, 지금 바로 만들 수 있는 메뉴 4개/)).toBeInTheDocument();
});

test('each found menu has a visible link to its detail page', async () => {
  await stock('김치', '돼지고기', '두부', '대파', '양파', '당근');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  const rows = await screen.findAllByRole('listitem', { name: /메뉴$/ });
  const jeyuk = rows.find((r) => within(r).queryByRole('heading', { name: /제육볶음/ }))!;
  const link = within(jeyuk).getByRole('link', { name: '제육볶음 자세히 보기' });
  expect(link).toHaveTextContent('레시피·칼로리 자세히');
  expect(link).toHaveAttribute('href', `/dish/${encodeURIComponent('제육볶음')}`);
  expect(link).not.toHaveAttribute('target');
});

test('more button loads next page', async () => {
  const user = userEvent.setup();
  await stock('양파', '대파', '마늘', '달걀', '감자');
  renderApp(<ResultsPage />, { route: '/results?cats=korean,western,japanese,diet,snack' });
  expect(await screen.findAllByRole('listitem', { name: /메뉴$/ })).toHaveLength(8);
  await user.click(screen.getByRole('button', { name: /메뉴 \d+개 더 보기/ }));
  expect((await screen.findAllByRole('listitem', { name: /메뉴$/ })).length).toBeGreaterThan(8);
});

test('links open in new tab with noopener', async () => {
  await stock('달걀');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  const [row] = await screen.findAllByRole('listitem', { name: /메뉴$/ });
  const link = within(row).getByRole('link', { name: '만개의레시피에서 보기' });
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(link.getAttribute('href')).toMatch(/^https:\/\/www\.10000recipe\.com\/recipe\/list\.html\?q=/);
});

test('no match shows guidance', async () => {
  await stock('초콜릿');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  expect(await screen.findByText('넣은 재료로 만들 수 있는 한식 메뉴를 찾지 못했어요. 구분을 더 고르거나 재료를 더 넣어 보세요.')).toBeInTheDocument();
});

test('empty fridge sends back to fridge', async () => {
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  expect(await screen.findByText('냉장고에 재료를 하나 이상 넣어 주세요.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: '냉장고로 가기' })).toHaveAttribute('href', '/');
});

test('offline search says results came from this device', async () => {
  await stock('김치', '돼지고기');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(screen.getByText('인터넷 연결이 없어 이 기기에서 찾았어요.')).toBeInTheDocument();
});

function Where() { const l = useLocation(); return <p data-testid="where">{l.pathname + l.search}</p>; }

const FRIDGE = ['양파', '대파', '마늘', '달걀', '감자'];
const rowNames = () => screen.getAllByRole('listitem', { name: /메뉴$/ }).map((r) => within(r).getByRole('heading').textContent);

test('random result draws from every category in a random order', async () => {
  await stock(...FRIDGE);
  renderApp(<ResultsPage />, { route: '/results?random=42' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  const expected = randomDishes(cat, FRIDGE.map((n) => byName(n).id), 42);
  expect(new Set(expected.map((m) => m.dish.categoryId)).size).toBeGreaterThan(1);
  expect(rowNames()).toHaveLength(8);
  expect(screen.getByText(`전체 음식에서 랜덤으로 뽑았어요. ${expected.length}개, 지금 바로 만들 수 있는 메뉴 ${expected.filter((m) => m.missIds.length === 0).length}개`)).toBeInTheDocument();
  expect(screen.getAllByRole('listitem', { name: /메뉴$/ }).map((r) => r.getAttribute('aria-label'))).toEqual(expected.slice(0, 8).map((m) => `${m.dish.name} 메뉴`));
});

test('random result can show more and draw again', async () => {
  const user = userEvent.setup();
  await stock(...FRIDGE);
  renderApp(<><ResultsPage /><Where /></>, { route: '/results?random=42' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  const first = rowNames();
  await user.click(screen.getByRole('button', { name: /메뉴 \d+개 더 보기/ }));
  expect(rowNames().length).toBeGreaterThan(8);
  expect(rowNames().slice(0, 8)).toEqual(first);
  await user.click(screen.getByRole('button', { name: '다시 뽑기' }));
  await waitFor(() => expect(screen.getByTestId('where').textContent).toMatch(/^\/results\?random=(?!42$)[1-9]\d*$/));
  expect(rowNames()).toHaveLength(8);
  expect(rowNames()).not.toEqual(first);
});

test('an old random link with a category still draws from the whole menu', async () => {
  await stock(...FRIDGE);
  renderApp(<ResultsPage />, { route: '/results?cats=korean&random=1' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(screen.getByText(/^전체 음식에서 랜덤으로 뽑았어요\./)).toBeInTheDocument();
});

test('random result with nothing to make says so', async () => {
  // 초콜릿이 들어가는 메뉴가 하나도 없는 카탈로그
  const choco = byName('초콜릿').id;
  await set('catalog.v1', { ...cat, dishes: cat.dishes.filter((d) => !d.keyIngredientIds.includes(choco)) });
  await stock('초콜릿');
  renderApp(<ResultsPage />, { route: '/results?random=42' });
  expect(await screen.findByText('넣은 재료로 만들 수 있는 메뉴를 찾지 못했어요. 재료를 더 넣어 보세요.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '다시 뽑기' })).not.toBeInTheDocument();
});

test('a normal search has no redraw button', async () => {
  await stock('김치', '돼지고기');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(screen.queryByRole('button', { name: '다시 뽑기' })).not.toBeInTheDocument();
  expect(screen.queryByText(/랜덤으로/)).not.toBeInTheDocument();
});

test('results have a link back to picking ingredients', async () => {
  await stock('김치', '돼지고기');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(screen.getByRole('link', { name: '재료 다시 고르기' })).toHaveAttribute('href', '/');
});

test('the link back is there when nothing matched too', async () => {
  await stock('초콜릿');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await screen.findByText(/메뉴를 찾지 못했어요/);
  expect(screen.getByRole('link', { name: '재료 다시 고르기' })).toHaveAttribute('href', '/');
});

test('rows have no save button while accounts are off', async () => {
  await stock('김치', '돼지고기');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(screen.queryByRole('button', { name: /즐겨찾기$/ })).not.toBeInTheDocument();
});

test('missing ingredients in found menus get a coupang link and one notice', async () => {
  const c = cloneCat();
  for (const i of c.ingredients) if (i.name === '고추장' || i.name === '돼지고기') i.buyUrl = `https://link.coupang.com/a/${i.name}`;
  await defaultCatalogDeps.cache.set(c);
  await stock('김치', '돼지고기', '두부', '대파', '양파', '당근');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  const rows = await screen.findAllByRole('listitem', { name: /메뉴$/ });
  const jeyuk = rows.find((r) => within(r).queryByRole('heading', { name: /제육볶음/ }))!;
  const link = await within(jeyuk).findByRole('link', { name: '고추장 쿠팡에서 보기' });
  expect(link).toHaveAttribute('href', 'https://link.coupang.com/a/고추장');
  expect(link).toHaveAttribute('rel', 'sponsored noopener noreferrer');
  expect(within(jeyuk).queryByRole('link', { name: '돼지고기 쿠팡에서 보기' })).toBeNull();
  expect(screen.getAllByText(COUPANG_NOTICE)).toHaveLength(1);
});

test('no coupang links or notice in found menus without links', async () => {
  await stock('돼지고기', '양파', '대파', '마늘');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await screen.findAllByRole('listitem', { name: /메뉴$/ });
  expect(screen.queryByRole('link', { name: /쿠팡에서 보기$/ })).toBeNull();
  expect(screen.queryByText(COUPANG_NOTICE)).toBeNull();
});

const nextBuyHeading = () => screen.findByRole('heading', { name: '하나만 더 있으면' });

test('one-more-ingredient sits below the ready menus and above the rest, sharing one notice', async () => {
  const c = cloneCat();
  for (const i of c.ingredients) if (i.name === '달걀') i.buyUrl = 'https://link.coupang.com/a/egg';
  await defaultCatalogDeps.cache.set(c);
  await stock('김치', '돼지고기', '두부', '대파', '양파', '당근');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  const rows = await screen.findAllByRole('listitem', { name: /메뉴$/ });
  const box = (await nextBuyHeading()).closest('section')!;
  const lastReady = rows.filter((r) => within(r).queryByText('지금 있는 재료로 만들 수 있어요')).at(-1)!;
  const firstShort = rows.find((r) => !within(r).queryByText('지금 있는 재료로 만들 수 있어요'))!;
  expect(lastReady.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(box.compareDocumentPosition(firstShort) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(box).getByText('달걀').closest('p')).toHaveTextContent(/^달걀만 있으면 메뉴 \d+개 더 가능해요$/);
  expect(within(box).getByRole('link', { name: '달걀 쿠팡에서 보기' })).toHaveTextContent(/^쿠팡에서 달걀 보기$/);
  expect(screen.getAllByText(COUPANG_NOTICE)).toHaveLength(1);
});

test('one-more-ingredient only counts menus in the chosen category', async () => {
  await stock('김치', '돼지고기', '두부', '대파', '양파', '당근');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  const box = (await nextBuyHeading()).closest('section')!;
  const korean = new Set(cat.dishes.filter((d) => d.categoryId === 'korean').map((d) => d.name));
  for (const a of within(box).getAllByRole('link').filter((l) => l.getAttribute('href')?.startsWith('/dish/'))) {
    expect(korean.has(a.textContent ?? '')).toBe(true);
  }
});

test('share button copies a link that carries the fridge', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await stock('김치', '돼지고기', '두부');
  renderApp(<ResultsPage />, { route: '/results?cats=korean' });
  await user.click(await screen.findByRole('button', { name: '결과 공유하기' }));
  expect(await screen.findByText('링크를 복사했어요. 카톡이나 메시지에 붙여 넣어 보내세요.')).toBeInTheDocument();
  const sent = writeText.mock.calls[0][0] as string;
  expect(sent).toMatch(/^내 냉장고\(.+\)로 /);
  const url = new URL(sent.slice(sent.indexOf('http')));
  expect(url.pathname).toBe('/share');
  expect(url.searchParams.get('i')!.split(',').sort()).toEqual(['김치', '돼지고기', '두부'].sort());
});
