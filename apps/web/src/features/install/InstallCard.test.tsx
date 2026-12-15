import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { dayKey } from '../../domain/installNudge';
import { listenInstallPrompt } from '../../platform/install';
import { InstallCard, NUDGE_KEY } from './InstallCard';

listenInstallPrompt();

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const yesterday = () => dayKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
const cameBefore = () => localStorage.setItem(NUDGE_KEY, JSON.stringify({ visitDays: 1, lastDay: yesterday(), dismissedAt: null }));

function offerInstall(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => undefined),
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => { window.dispatchEvent(e); });
  return e;
}

beforeEach(() => localStorage.clear());
afterEach(() => { vi.restoreAllMocks(); act(() => { window.dispatchEvent(new Event('appinstalled')); }); });

test('first visit shows nothing but is counted', () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
  render(<InstallCard />);
  expect(screen.queryByRole('complementary', { name: '홈 화면에 추가' })).toBeNull();
  expect(JSON.parse(localStorage.getItem(NUDGE_KEY)!).visitDays).toBe(1);
});

test('on iPhone a second day shows how to add it with the share button', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
  cameBefore();
  render(<InstallCard />);
  const card = screen.getByRole('complementary', { name: '홈 화면에 추가' });
  expect(card).toHaveTextContent('공유 버튼을 누르고 홈 화면에 추가를 고르세요');
  expect(screen.queryByRole('button', { name: '홈 화면에 추가' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: '나중에' }));
  expect(screen.queryByRole('complementary', { name: '홈 화면에 추가' })).toBeNull();
  expect(JSON.parse(localStorage.getItem(NUDGE_KEY)!).dismissedAt).toBeTruthy();
});

test('a desktop browser that cannot install shows nothing', () => {
  cameBefore();
  render(<InstallCard />);
  expect(screen.queryByRole('complementary', { name: '홈 화면에 추가' })).toBeNull();
});

test('on Android the button opens the browser install prompt', async () => {
  cameBefore();
  render(<InstallCard />);
  const e = offerInstall('accepted');
  await userEvent.click(screen.getByRole('button', { name: '홈 화면에 추가' }));
  expect(e.prompt).toHaveBeenCalledTimes(1);
  expect(e.defaultPrevented).toBe(true);
  expect(screen.queryByRole('complementary', { name: '홈 화면에 추가' })).toBeNull();
});

test('opened from the home screen shows nothing', () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
  Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
  cameBefore();
  try {
    render(<InstallCard />);
    expect(screen.queryByRole('complementary', { name: '홈 화면에 추가' })).toBeNull();
  } finally {
    delete (navigator as { standalone?: boolean }).standalone;
  }
});

test('inside KakaoTalk the card offers to open Chrome', () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 17; SM-F766N; wv) AppleWebKit/537.36 Chrome/158.0 Mobile Safari/537.36 KAKAOTALK/26.10.1 (INAPP)');
  cameBefore();
  render(<InstallCard />);
  expect(screen.getByRole('complementary', { name: '홈 화면에 추가' })).toHaveTextContent('크롬에서 열어 주세요');
  expect(screen.getByRole('link', { name: '크롬에서 열기' }).getAttribute('href')).toMatch(/^kakaotalk:\/\/web\/openExternal\?url=/);
});
