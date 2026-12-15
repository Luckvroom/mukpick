import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DinnerAlert, HOME_DISMISS_KEY } from './DinnerAlert';

const push = vi.hoisted(() => ({
  savePushSubscription: vi.fn(async () => undefined),
  deletePushSubscription: vi.fn(async () => undefined),
}));
vi.mock('../../data/push', () => push);

const KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

function fakeSub(endpoint = 'https://fcm.googleapis.com/fcm/send/abc123') {
  return {
    endpoint,
    toJSON: () => ({ endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'authsecret12345678' } }),
    unsubscribe: vi.fn(async () => true),
  };
}

/** 알림을 켤 수 있는 브라우저처럼 꾸민다 */
function browser({ existing = null as ReturnType<typeof fakeSub> | null, perm = 'default' as NotificationPermission, grant = 'granted' as NotificationPermission } = {}) {
  let current = existing;
  const pushManager = {
    getSubscription: vi.fn(async () => current),
    subscribe: vi.fn(async () => { current = fakeSub(); return current; }),
  };
  const N = Object.assign(function Notification() {}, { permission: perm, requestPermission: vi.fn(async () => { N.permission = grant; return grant; }) });
  vi.stubGlobal('Notification', N);
  vi.stubGlobal('PushManager', function PushManager() {});
  Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve({ pushManager }) }, configurable: true });
  return { pushManager, N, current: () => current };
}

beforeEach(() => { localStorage.clear(); vi.stubEnv('VITE_VAPID_PUBLIC_KEY', KEY); push.savePushSubscription.mockClear(); push.deletePushSubscription.mockClear(); });
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  delete (navigator as { serviceWorker?: unknown }).serviceWorker;
  delete (navigator as { standalone?: boolean }).standalone;
});

const card = () => screen.queryByRole('complementary', { name: '저녁 메뉴 알림' });

test('hidden until the server key is configured', () => {
  vi.stubEnv('VITE_VAPID_PUBLIC_KEY', '');
  browser();
  render(<DinnerAlert place="today" />);
  expect(card()).toBeNull();
});

test('turning on asks permission, subscribes with the server key and saves it', async () => {
  const b = browser();
  render(<DinnerAlert place="today" />);
  await userEvent.click(await screen.findByRole('button', { name: '알림 켜기' }));
  expect(b.N.requestPermission).toHaveBeenCalled();
  const opts = b.pushManager.subscribe.mock.calls[0] as unknown as [PushSubscriptionOptionsInit];
  expect(opts[0].userVisibleOnly).toBe(true);
  expect((opts[0].applicationServerKey as Uint8Array).length).toBe(65);
  expect(push.savePushSubscription).toHaveBeenCalledWith({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc123', p256dh: 'B'.repeat(87), auth: 'authsecret12345678' });
  expect(await screen.findByRole('button', { name: '알림 끄기' })).toBeInTheDocument();
  expect(card()).toHaveTextContent('매일 오후 5시에');
});

test('saving failure rolls back the browser subscription', async () => {
  const b = browser();
  push.savePushSubscription.mockRejectedValueOnce(new Error('down'));
  render(<DinnerAlert place="today" />);
  await userEvent.click(await screen.findByRole('button', { name: '알림 켜기' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('알림을 켜지 못했어요');
  expect(b.current()?.unsubscribe).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: '알림 켜기' })).toBeEnabled();
});

test('refusing permission explains how to allow it', async () => {
  browser({ grant: 'denied' });
  render(<DinnerAlert place="today" />);
  await userEvent.click(await screen.findByRole('button', { name: '알림 켜기' }));
  expect(await screen.findByText(/설정에서 먹픽 알림을 허용하면/)).toBeInTheDocument();
  expect(push.savePushSubscription).not.toHaveBeenCalled();
});

test('already on: refreshes the server copy and can be turned off', async () => {
  const sub = fakeSub();
  browser({ existing: sub, perm: 'granted' });
  render(<DinnerAlert place="today" />);
  await userEvent.click(await screen.findByRole('button', { name: '알림 끄기' }));
  expect(push.savePushSubscription).toHaveBeenCalledTimes(1);
  expect(sub.unsubscribe).toHaveBeenCalled();
  expect(push.deletePushSubscription).toHaveBeenCalledWith('https://fcm.googleapis.com/fcm/send/abc123');
  expect(await screen.findByRole('button', { name: '알림 켜기' })).toBeInTheDocument();
});

test('iPhone Safari is told to add to the home screen first', () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
  render(<DinnerAlert place="today" />);
  expect(card()).toHaveTextContent('홈 화면에 추가한 뒤 그 앱에서 켤 수 있어요');
  expect(screen.queryByRole('button', { name: '알림 켜기' })).toBeNull();
});

test('home screen card only in the installed app, and "no thanks" remembers', async () => {
  browser();
  const { unmount } = render(<DinnerAlert place="home" />);
  await new Promise((r) => setTimeout(r, 0));
  expect(card()).toBeNull();
  unmount();

  Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
  const second = render(<DinnerAlert place="home" />);
  await userEvent.click(await screen.findByRole('button', { name: '괜찮아요' }));
  expect(card()).toBeNull();
  expect(localStorage.getItem(HOME_DISMISS_KEY)).toBe('1');
  second.unmount();
  render(<DinnerAlert place="home" />);
  await new Promise((r) => setTimeout(r, 0));
  expect(card()).toBeNull();
});

const KAKAO = 'Mozilla/5.0 (Linux; Android 17; SM-F766N Build/CP2A.260605.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/158.0.8127.94 Mobile Safari/537.36 KAKAOTALK/26.10.1 (INAPP)';

test('inside KakaoTalk it sends people to Chrome instead of offering a switch that cannot work', () => {
  const b = browser();
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(KAKAO);
  render(<DinnerAlert place="today" />);
  expect(card()).toHaveTextContent('앱 안의 브라우저라 알림을 받을 수 없어요');
  expect(screen.queryByRole('button', { name: '알림 켜기' })).toBeNull();
  const link = screen.getByRole('link', { name: '크롬에서 열기' });
  expect(link.getAttribute('href')).toBe(`kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`);
  expect(b.pushManager.getSubscription).not.toHaveBeenCalled();
});

test('a browser subscription the server does not have is not shown as on', async () => {
  const sub = fakeSub();
  browser({ existing: sub, perm: 'granted' });
  push.savePushSubscription.mockRejectedValueOnce(new Error('down'));
  render(<DinnerAlert place="today" />);
  expect(await screen.findByText(/서버에 저장되지 않아 알림이 오지 않아요/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '알림 끄기' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: '다시 켜기' }));
  expect(await screen.findByRole('button', { name: '알림 끄기' })).toBeInTheDocument();
  expect(push.savePushSubscription).toHaveBeenCalledTimes(2);
});
