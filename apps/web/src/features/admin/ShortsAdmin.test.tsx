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

test('latest daily short shows its video and lets you pick captions per platform, with the pinned comment', async () => {
  const user = userEvent.setup();
  setup();
  const card = await screen.findByRole('article', { name: '12/28(월) 활용도 TOP 5: 채소 숏츠' });
  expect(await within(card).findByLabelText('12/28(월) 활용도 TOP 5: 채소 영상')).toHaveAttribute('src', 'https://example.test/daily/2026-12-28.mp4');
  expect(within(card).queryByRole('link')).not.toBeInTheDocument();
  expect(within(card).getByLabelText('제목')).toHaveValue('장 보기 전에! 활용도 높은 채소 재료 TOP 5');
  expect(within(card).getByRole('button', { name: '유튜브' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(within(card).getByRole('button', { name: '네이버 클립' }));
  expect(within(card).getByLabelText('제목')).toHaveValue('채소 장보기 추천 | 메뉴 가장 많이 만드는 재료 TOP 5');
  await user.click(within(card).getByRole('button', { name: '인스타그램' }));
  expect(within(card).getByLabelText('해시태그')).toHaveValue('#장보기 #요리스타그램');
  expect((within(card).getByLabelText('고정 댓글') as HTMLTextAreaElement).value).toContain('쿠팡 파트너스 활동의 일환');
});

test('a recipe short links its dish and shows only the youtube captions', async () => {
  setup();
  const card = await screen.findByRole('article', { name: '12/23(수) 연근조림 숏츠' });
  // 최신 한 편만 영상을 바로 불러온다
  expect(within(card).getByRole('button', { name: '영상 보기' })).toBeInTheDocument();
  expect(within(card).getByRole('link', { name: '연근조림' })).toHaveAttribute('href', `/dish/${encodeURIComponent('연근조림')}`);
  expect(within(card).getByLabelText('제목')).toHaveValue('연근, 간장 있으면 연근조림 (재료·만드는 법)');
  expect(within(card).queryByRole('button', { name: '네이버 클립' })).not.toBeInTheDocument();
  expect(within(card).queryByLabelText('고정 댓글')).not.toBeInTheDocument();
});

test('copy button puts the caption on the clipboard', async () => {
  const user = userEvent.setup();
  setup();
  const card = await screen.findByRole('article', { name: '12/23(수) 연근조림 숏츠' });
  await user.click(within(card).getByRole('button', { name: '해시태그 복사' }));
  expect(await navigator.clipboard.readText()).toBe('#연근조림 #냉장고파먹기 #먹픽 #shorts');
  expect(within(card).getByRole('button', { name: '해시태그 복사' })).toHaveTextContent('복사했어요');
});

test('download asks for a link that saves under a readable name', async () => {
  const shortUrl = vi.fn(async (path: string, download?: string) => `https://example.test/${path}${download ? `?download=${download}` : ''}`);
  const assign = vi.fn();
  vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, assign } as Location);
  setup({ shortUrl });
  const card = await screen.findByRole('article', { name: '12/28(월) 활용도 TOP 5: 채소 숏츠' });
  await userEvent.click(within(card).getByRole('button', { name: '내려받기' }));
  expect(shortUrl).toHaveBeenCalledWith('daily/2026-12-28.mp4', 'mukpick-2026-12-28.mp4');
  expect(assign).toHaveBeenCalledWith('https://example.test/daily/2026-12-28.mp4?download=mukpick-2026-12-28.mp4');
  vi.restoreAllMocks();
});

test('older weekly shorts stay below, with their menus, until they expire', async () => {
  setup();
  const past = await screen.findByRole('region', { name: '지난 매주 숏츠' });
  const card = within(past).getByRole('article', { name: '12/14 주 숏츠' });
  expect(card).toHaveTextContent('양배추 참치덮밥');
  expect(within(card).getByLabelText('제목')).toHaveValue('이번 주 냉장고 파먹기 식단 7가지 (12/14 – 12/20)');
});

test('says when there is no video yet and hides the weekly section when empty', async () => {
  setup({ dailyShorts: async () => [], weeklyShorts: async () => [] });
  expect(await screen.findByText(/아직 만든 영상이 없어요/)).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '지난 매주 숏츠' })).not.toBeInTheDocument();
});
