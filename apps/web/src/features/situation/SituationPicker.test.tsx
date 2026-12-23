import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as catalogData from '../../data/catalog';
import * as stats from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { collections } from '../../domain/collections';
import { situationPage, situationStart } from '../../domain/situations';
import { cloneCat } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { SituationPicker } from './SituationPicker';

const now = new Date('2026-12-18T09:00:00Z');
const withCatalog = (kit: string | null) => {
  const c = cloneCat();
  c.dishes = c.dishes.map((d) => ({ ...d, kitUrl: kit }));
  vi.spyOn(catalogData, 'useCatalog').mockReturnValue({ catalog: c } as ReturnType<typeof catalogData.useCatalog>);
  return collections(c).find((x) => x.slug === '술안주')!;
};
beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

const region = () => screen.findByRole('region', { name: '지금 어떤 상황이에요?' });

test('only buttons at first, one tap shows three dishes with kit and recipe links', async () => {
  const bump = vi.spyOn(stats, 'bumpKitClick').mockImplementation(() => undefined);
  const col = withCatalog('https://link.coupang.com/a/kit');
  renderApp(<SituationPicker now={now} />);
  const box = within(await region());
  // 8가지 상황 + 12월이라 맨 앞에 시즌 모음(크리스마스 파티)
  expect(box.getAllByRole('button').length).toBe(9);
  expect(box.getAllByRole('button')[0]).toHaveTextContent('크리스마스 파티');
  expect(box.queryByRole('list')).toBeNull();

  await userEvent.click(box.getByRole('button', { name: '술안주' }));
  expect(box.getByRole('button', { name: '술안주' })).toHaveAttribute('aria-pressed', 'true');
  const shown = situationPage(col.dishes, situationStart('2026-12-18', col.dishes.length));
  const list = within(box.getByRole('list', { name: '집에서 만드는 술안주 추천' }));
  expect(list.getAllByRole('listitem').length).toBe(3);
  const first = shown[0];
  expect(list.getAllByRole('link', { name: first.name })[0]).toHaveAttribute('href', `/dish/${encodeURIComponent(first.slug)}`);
  await userEvent.click(list.getByRole('link', { name: `${first.name} 밀키트 쿠팡에서 보기` }));
  expect(bump).toHaveBeenCalledWith(first.id, 'situation');
  expect(box.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(box.getByRole('link', { name: `집에서 만드는 술안주 ${col.dishes.length}가지 모두 보기` })).toHaveAttribute('href', `/list/${encodeURIComponent('술안주')}`);
});

test('another three on tap, kept after coming back, and the same button folds it', async () => {
  const col = withCatalog(null);
  const { unmount } = renderApp(<SituationPicker now={now} />);
  let box = within(await region());
  await userEvent.click(box.getByRole('button', { name: '술안주' }));
  const start = situationStart('2026-12-18', col.dishes.length);
  const next = situationPage(col.dishes, start + 3)[0];
  await userEvent.click(box.getByRole('button', { name: '다른 메뉴' }));
  expect(box.getAllByRole('link', { name: next.name }).length).toBeGreaterThan(0);
  expect(box.queryByText(COUPANG_NOTICE)).toBeNull(); // 밀키트가 없으면 고지도 없다

  unmount();
  renderApp(<SituationPicker now={now} />);
  box = within(await region());
  expect(box.getAllByRole('link', { name: next.name }).length).toBeGreaterThan(0);
  await userEvent.click(box.getByRole('button', { name: '술안주' }));
  expect(box.queryByRole('list')).toBeNull();
});

test('outside the season there is no seasonal button', async () => {
  withCatalog(null);
  renderApp(<SituationPicker now={new Date('2027-07-01T09:00:00Z')} />);
  const box = within(await region());
  expect(box.getAllByRole('button').length).toBe(8);
  expect(box.queryByRole('button', { name: '크리스마스 파티' })).toBeNull();
  expect(box.queryByRole('button', { name: '새해 떡국' })).toBeNull();
});
