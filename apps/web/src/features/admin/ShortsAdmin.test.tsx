import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, userAuth } from '../../test/render';
import { fakeAdminApi } from '../../test/fakeAdminApi';
import { AdminProvider } from './AdminContext';
import { ShortsAdmin } from './ShortsAdmin';
import type { AdminApi } from './adminApi';

const setup = (over: Partial<AdminApi> = {}) => {
  const f = fakeAdminApi(over);
  renderApp(<AdminProvider api={f.api}><ShortsAdmin /></AdminProvider>, { auth: userAuth({ role: 'admin' }), route: '/admin/shorts' });
  return f;
};

test('latest weekly short shows its video, menus and captions to copy', async () => {
  setup();
  const card = await screen.findByRole('article', { name: '12/14 주 숏츠' });
  expect(await within(card).findByLabelText('12/14 주 영상')).toHaveAttribute('src', 'https://example.test/2026-12-14.mp4');
  expect(card).toHaveTextContent('양배추 참치덮밥');
  expect(within(card).getByLabelText('제목')).toHaveValue('이번 주 냉장고 파먹기 식단 7가지 (12/14 – 12/20)');
  expect(within(card).getByLabelText('해시태그')).toHaveValue('#냉장고파먹기 #먹픽 #shorts');
});

test('copy button puts the caption on the clipboard', async () => {
  const user = userEvent.setup();
  setup();
  const card = await screen.findByRole('article', { name: '12/14 주 숏츠' });
  await user.click(within(card).getByRole('button', { name: '해시태그 복사' }));
  expect(await navigator.clipboard.readText()).toBe('#냉장고파먹기 #먹픽 #shorts');
  expect(within(card).getByRole('button', { name: '해시태그 복사' })).toHaveTextContent('복사했어요');
});

test('download asks for a link that saves under a readable name', async () => {
  const shortUrl = vi.fn(async (path: string, download?: string) => `https://example.test/${path}${download ? `?download=${download}` : ''}`);
  const assign = vi.fn();
  vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, assign } as Location);
  setup({ shortUrl });
  const card = await screen.findByRole('article', { name: '12/14 주 숏츠' });
  await userEvent.click(within(card).getByRole('button', { name: '내려받기' }));
  expect(shortUrl).toHaveBeenCalledWith('2026-12-14.mp4', 'mukpick-week-2026-12-14.mp4');
  expect(assign).toHaveBeenCalledWith('https://example.test/2026-12-14.mp4?download=mukpick-week-2026-12-14.mp4');
  vi.restoreAllMocks();
});

test('says when there is no video yet', async () => {
  setup({ weeklyShorts: async () => [] });
  expect(await screen.findByText(/아직 만든 영상이 없어요/)).toBeInTheDocument();
});
