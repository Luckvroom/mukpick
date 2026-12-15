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

const B = 'https://link.coupang.com/a/bbb';

test('bulk paste previews and saves several coupang links at once', async () => {
  const f = setup(['양파']);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: '쿠팡 링크 한 번에 넣기' }));
  const panel = screen.getByRole('region', { name: '쿠팡 링크 한 번에 넣기' });
  const box = within(panel).getByLabelText('붙여 넣기');
  await user.click(box);
  await user.paste(`순위,재료,링크\n1,양파,${LINK}\n2,대파,${B}\n3,두부,\n4,없는재료,${B}`);
  const preview = within(panel).getByRole('region', { name: '미리 보기' });
  expect(preview).toHaveTextContent('저장할 링크 1개');
  expect(preview).toHaveTextContent('이미 같은 링크 1개');
  expect(preview).toHaveTextContent('링크 칸이 비어 있어 건너뜀: 두부');
  expect(within(preview).getByRole('alert')).toHaveTextContent('재료를 못 찾음: 없는재료');
  await user.click(within(panel).getByRole('button', { name: '링크 1개 저장' }));
  await waitFor(() => expect(f.calls.some((c) => c.name === 'saveBuyLinks')).toBe(true));
  const links = f.calls.find((c) => c.name === 'saveBuyLinks')!.args[0] as { id: string; buyUrl: string }[];
  expect(links).toEqual([{ id: f.catalog.ingredients.find((i) => i.name === '대파')!.id, buyUrl: B }]);
  expect(await screen.findByRole('status')).toHaveTextContent('저장했어요');
  expect(within(panel).getByLabelText('붙여 넣기')).toHaveValue('');
});

test('the save button waits until there is something to save', async () => {
  setup();
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: '쿠팡 링크 한 번에 넣기' }));
  expect(screen.getByRole('button', { name: '저장할 링크 없음' })).toBeDisabled();
});

test('filter shows only ingredients without a link, each with a coupang search link', async () => {
  setup(['양파']);
  const user = userEvent.setup();
  expect(await screen.findByRole('row', { name: '양파' })).toBeInTheDocument();
  await user.click(screen.getByLabelText('쿠팡 링크 없는 재료만 보기'));
  expect(screen.queryByRole('row', { name: '양파' })).toBeNull();
  const row = screen.getByRole('row', { name: '대파' });
  expect(within(row).getByRole('link', { name: '대파 쿠팡에서 찾기' })).toHaveAttribute('href', 'https://www.coupang.com/np/search?q=%EB%8C%80%ED%8C%8C');
});
