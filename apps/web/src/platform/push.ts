// 웹 푸시(저녁 알림). 서버 공개 키(VITE_VAPID_PUBLIC_KEY)가 없으면 기능 전체가 숨는다.
// 아이폰은 홈 화면에 추가한 앱에서만 알림을 받을 수 있다(iOS 16.4 이상).

export const DINNER_HOUR_LABEL = '오후 5시';

export function vapidKey(): string {
  return import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '';
}

/** 이 브라우저에서 알림을 켤 수 있는지 */
export function pushSupported(): boolean {
  return typeof window !== 'undefined' && !!vapidKey()
    && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export function permission(): NotificationPermission {
  return typeof Notification === 'undefined' ? 'default' : Notification.permission;
}

/** base64url 공개 키 → 바이트 */
export function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export interface PushKeys { endpoint: string; p256dh: string; auth: string }

export function toKeys(sub: PushSubscription): PushKeys | null {
  const j = sub.toJSON();
  return j.endpoint && j.keys?.p256dh && j.keys.auth ? { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth } : null;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  // 서비스 워커가 아직 준비되지 않았으면(첫 방문 직후 등) 너무 오래 기다리지 않는다
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('service worker not ready')), 10000)),
  ]);
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  try {
    return await (await registration()).pushManager.getSubscription();
  } catch {
    return null;
  }
}

/** 알림 권한을 묻고 구독한다. 권한을 거절하면 null */
export async function subscribePush(): Promise<PushSubscription | null> {
  if ((await Notification.requestPermission()) !== 'granted') return null;
  const reg = await registration();
  return (await reg.pushManager.getSubscription())
    ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey()) });
}
