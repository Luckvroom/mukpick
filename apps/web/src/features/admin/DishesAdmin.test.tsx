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
