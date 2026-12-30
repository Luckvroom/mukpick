import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { defaultCatalogDeps } from '../../data/catalog';
import * as stats from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import { errandPath } from '../../domain/errand';
import { cloneCat, byName } from '../../test/catalog';
import { renderApp } from '../../test/render';
import { DishPage } from '../dish/DishPage';
import { ErrandPage } from './ErrandPage';

const open = (path: string) => renderApp(<Routes><Route path="/errand" element={<ErrandPage />} /></Routes>, { route: path });
const withLinks = async () => {
  const c = cloneCat();
  for (const i of c.ingredients) i.buyUrl = `https://link.coupang.com/a/${encodeURIComponent(i.name)}`;
  await defaultCatalogDeps.cache.set(c);
  return c;
};

test('the errand page lists items with coupang links and remembers what was checked', async () => {
  const user = userEvent.setup();
  await withLinks();
  const bump = vi.spyOn(stats, 'bumpBuyClick').mockImplementation(() => {});
  const path = errandPath([byName('양파'), byName('두부'), byName('대파')], '김치찌개');
  const { unmount } = open(path);
  expect(await screen.findByRole('heading', { level: 1, name: '김치찌개 장보기' })).toBeInTheDocument();
  const list = screen.getByRole('list', { name: '장보기 목록' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  await user.click(within(list).getByRole('link', { name: '양파 쿠팡에서 보기' }));
  expect(bump).toHaveBeenCalledWith(byName('양파').id, 'errand');
  expect(screen.getByText(COUPANG_NOTICE)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /재료 3개 목록 복사하고/ })).toBeInTheDocument();

  await user.click(within(list).getByRole('checkbox', { name: '양파' }));
  expect(screen.getByText(/3가지 중 2가지 남았어요/)).toBeInTheDocument();
  expect(within(list).queryByRole('link', { name: '양파 쿠팡에서 보기' })).toBeNull();
  // 남은 재료만 한 번에 다녀오기에 들어간다
  expect(screen.getByRole('link', { name: /재료 2개 목록 복사하고/ })).toBeInTheDocument();
  unmount();
  open(path);
  expect(await screen.findByRole('checkbox', { name: '양파' })).toBeChecked();
  bump.mockRestore();
});

test('an empty or broken list says so', async () => {
  open('/errand?i=없는재료');
  expect(await screen.findByRole('heading', { level: 1, name: '장보기 목록이 비어 있어요' })).toBeInTheDocument();
});

test('the dish page sends the missing ingredients as an errand link', async () => {
  const user = userEvent.setup();
  await withLinks();
  const share = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  renderApp(<Routes><Route path="/dish/:slug" element={<DishPage />} /></Routes>, { route: `/dish/${encodeURIComponent('김치찌개')}` });
  await user.click(await screen.findByRole('button', { name: '카톡으로 장보기 부탁하기' }));
  const arg = share.mock.calls[0][0] as { text: string; url: string };
  expect(arg.text).toMatch(/^장보기 부탁해요! 김치찌개 재료 \d+가지예요\./);
  expect(arg.url).toContain('/errand?i=');
  expect(decodeURIComponent(arg.url)).toContain('for=김치찌개');
  Reflect.deleteProperty(navigator, 'share');
});
