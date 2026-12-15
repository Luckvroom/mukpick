import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { dishByName, ids } from '../../test/catalog';
import { renderApp, userAuth } from '../../test/render';
import { AdminProvider } from './AdminContext';
import { DishesAdmin } from './DishesAdmin';
import { fakeAdminApi } from '../../test/fakeAdminApi';
import type { DishInput } from './adminApi';

const setup = () => {
  const f = fakeAdminApi();
  renderApp(<AdminProvider api={f.api}><DishesAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/dishes' });
  return f;
};

test('edit dish ingredients and see catalog version', async () => {
  const user = userEvent.setup();
  const f = setup();
  const kimchi = dishByName('김치찌개');
  const row = await screen.findByRole('row', { name: '김치찌개' });
  await user.click(within(row).getByRole('button', { name: '수정' }));
  const form = screen.getByRole('form', { name: '음식 편집' });
  // 애호박을 있으면 좋은 재료로 추가
  await user.selectOptions(within(form).getByLabelText('재료 추가'), ids('애호박')[0]);
  await user.click(within(form).getByRole('button', { name: '추가' }));
  await user.click(within(form).getByRole('button', { name: '애호박 핵심 재료' }));  // 핵심 ↔ 있으면 좋은
  await user.click(within(form).getByRole('button', { name: '저장' }));
  await waitFor(() => expect(f.calls.some((c) => c.name === 'saveDish')).toBe(true));
  const saved = f.calls.find((c) => c.name === 'saveDish')!.args[0] as DishInput;
  expect(saved.id).toBe(kimchi.id);
  expect(saved.keyIngredientIds).toEqual(kimchi.keyIngredientIds);
  expect(saved.optionalIngredientIds).toEqual(ids('애호박'));
  expect(await screen.findByRole('status')).toHaveTextContent(`저장했어요. 카탈로그 버전 ${f.catalog.version}`);
});

test('deactivate instead of delete', async () => {
  const user = userEvent.setup();
  const f = setup();
  const row = await screen.findByRole('row', { name: '김치찌개' });
  await user.click(within(row).getByRole('button', { name: '수정' }));
  const form = screen.getByRole('form', { name: '음식 편집' });
  await user.click(within(form).getByLabelText('사용'));
  await user.click(within(form).getByRole('button', { name: '저장' }));
  await waitFor(() => expect((f.calls.find((c) => c.name === 'saveDish')?.args[0] as DishInput)?.isActive).toBe(false));
  expect(screen.queryByRole('button', { name: /삭제/ })).toBeNull();
});

test('new dish requires name and a key ingredient', async () => {
  const user = userEvent.setup();
  const f = setup();
  await user.click(await screen.findByRole('button', { name: '새 음식' }));
  await user.click(within(screen.getByRole('form', { name: '음식 편집' })).getByRole('button', { name: '저장' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('이름과 핵심 재료를 하나 이상 넣어 주세요.');
  expect(f.calls.some((c) => c.name === 'saveDish')).toBe(false);
});

test('a meal kit link is saved with the dish, and only a partners link is accepted', async () => {
  const user = userEvent.setup();
  const f = setup();
  const kimchi = dishByName('김치찌개');
  await user.click(within(await screen.findByRole('row', { name: '김치찌개' })).getByRole('button', { name: '수정' }));
  const form = screen.getByRole('form', { name: '음식 편집' });
  const field = within(form).getByLabelText('밀키트 쿠팡 링크');
  await user.type(field, 'https://www.coupang.com/vp/products/1');
  await user.click(within(form).getByRole('button', { name: '저장' }));
  expect(within(form).getByRole('alert')).toHaveTextContent('쿠팡 파트너스 링크');
  await user.clear(field);
  await user.type(field, 'https://link.coupang.com/a/kimchikit');
  await user.click(within(form).getByRole('button', { name: '저장' }));
  await waitFor(() => expect(f.calls.some((c) => c.name === 'saveKitLinks')).toBe(true));
  expect(f.calls.find((c) => c.name === 'saveKitLinks')!.args[0]).toEqual([{ id: kimchi.id, kitUrl: 'https://link.coupang.com/a/kimchikit' }]);
  expect(f.calls.find((c) => c.name === 'saveDish')!.args[0]).not.toHaveProperty('kitUrl');
});

test('saving a dish without touching the kit link does not write it', async () => {
  const user = userEvent.setup();
  const f = setup();
  await user.click(within(await screen.findByRole('row', { name: '김치찌개' })).getByRole('button', { name: '수정' }));
  await user.click(within(screen.getByRole('form', { name: '음식 편집' })).getByRole('button', { name: '저장' }));
  await waitFor(() => expect(f.calls.some((c) => c.name === 'saveDish')).toBe(true));
  expect(f.calls.some((c) => c.name === 'saveKitLinks')).toBe(false);
});

test('meal kit links can be pasted for many dishes at once, and dishes without one can be filtered', async () => {
  const user = userEvent.setup();
  const f = setup();
  await screen.findByRole('row', { name: '김치찌개' });
  expect(screen.getByRole('link', { name: '김치찌개 밀키트 쿠팡에서 찾기' }).getAttribute('href')).toContain(encodeURIComponent('김치찌개 밀키트'));
  await user.click(screen.getByRole('button', { name: '밀키트 링크 한 번에 넣기' }));
  const bulk = screen.getByRole('region', { name: '밀키트 링크 한 번에 넣기' });
  await user.click(within(bulk).getByLabelText('붙여 넣기'));
  await user.paste('김치찌개 밀키트, https://link.coupang.com/a/k1\n없는메뉴, https://link.coupang.com/a/k2');
  expect(within(bulk).getByText('저장할 링크 1개')).toBeInTheDocument();
  expect(within(bulk).getByRole('alert')).toHaveTextContent('메뉴를 못 찾음: 없는메뉴');
  await user.click(within(bulk).getByRole('button', { name: '링크 1개 저장' }));
  await waitFor(() => expect(f.calls.some((c) => c.name === 'saveKitLinks')).toBe(true));
  expect(f.calls.find((c) => c.name === 'saveKitLinks')!.args[0]).toEqual([{ id: dishByName('김치찌개').id, kitUrl: 'https://link.coupang.com/a/k1' }]);
  await user.click(screen.getByLabelText('밀키트 링크 없는 음식만 보기'));
  expect(await screen.findByRole('row', { name: '된장찌개' })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('row', { name: '김치찌개' })).toBeNull());
});
