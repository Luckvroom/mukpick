import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, userAuth } from '../../test/render';
import { fakeAdminApi } from '../../test/fakeAdminApi';
import { AdminProvider } from './AdminContext';
import { IngredientsAdmin } from './IngredientsAdmin';
import type { IngredientInput } from './adminApi';

const LINK = 'https://link.coupang.com/a/abc';

const setup = (linked: string[] = []) => {
  const f = fakeAdminApi();
  for (const i of f.catalog.ingredients) if (linked.includes(i.name)) i.buyUrl = LINK;
  renderApp(<AdminProvider api={f.api}><IngredientsAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/ingredients' });
  return f;
};

const editForm = async (name: string) => {
  const user = userEvent.setup();
  const row = await screen.findByRole('row', { name });
  await user.click(within(row).getByRole('button', { name: '수정' }));
  return { user, form: screen.getByRole('form', { name: '재료 편집' }) };
};

const saved = (f: ReturnType<typeof fakeAdminApi>) => f.calls.find((c) => c.name === 'saveIngredient')?.args[0] as IngredientInput | undefined;

test('saves a trimmed coupang link', async () => {
  const f = setup();
  const { user, form } = await editForm('대파');
  await user.type(within(form).getByLabelText('쿠팡 링크'), `  ${LINK}  `);
  await user.click(within(form).getByRole('button', { name: '저장' }));
  await waitFor(() => expect(saved(f)?.buyUrl).toBe(LINK));
});

test('rejects a link that is not a partners link', async () => {
  const f = setup();
  const { user, form } = await editForm('대파');
  await user.type(within(form).getByLabelText('쿠팡 링크'), 'https://www.coupang.com/vp/products/1');
  await user.click(within(form).getByRole('button', { name: '저장' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('쿠팡 파트너스 링크(https://link.coupang.com/…)만 넣을 수 있어요.');
  expect(saved(f)).toBeUndefined();
});

test('clearing the link saves null', async () => {
  const f = setup(['대파']);
  const { user, form } = await editForm('대파');
  const input = within(form).getByLabelText('쿠팡 링크');
  expect(input).toHaveValue(LINK);
  await user.clear(input);
  await user.click(within(form).getByRole('button', { name: '저장' }));
  await waitFor(() => expect(saved(f)).toBeDefined());
  expect(saved(f)!.buyUrl).toBeNull();
});

test('table marks ingredients that have a link', async () => {
  setup(['대파']);
  expect(within(await screen.findByRole('row', { name: '대파' })).getByText('링크 있음')).toBeInTheDocument();
  expect(within(screen.getByRole('row', { name: '양파' })).queryByText('링크 있음')).toBeNull();
});
