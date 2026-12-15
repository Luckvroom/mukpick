// 홈 화면에 추가(앱처럼 설치)하기. 안드로이드·PC 크롬은 브라우저가 주는 설치 창을, 아이폰은 공유 → 홈 화면에 추가 안내를 쓴다.

/** 크롬이 주는 설치 요청(표준이 아니라 타입이 없다) */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());

/** 앱 시작 때 한 번 부른다. 브라우저가 설치 창을 띄울 수 있게 되면 잡아 둔다 */
export function listenInstallPrompt(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // 브라우저 기본 띠 대신 먹픽 안내 카드에서 띄운다
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => { deferred = null; notify(); });
}

export function subscribeInstall(f: () => void): () => void {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

export function canPromptInstall(): boolean {
  return deferred !== null;
}

/** 설치 창을 띄운다. 설치했으면 true */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null; // 한 번 쓴 요청은 다시 못 쓴다
  notify();
  await e.prompt();
  return (await e.userChoice).outcome === 'accepted';
}

/** 홈 화면에서 앱으로 열렸는지 */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

/** 아이폰·아이패드(아이패드 사파리는 맥처럼 보이므로 터치로 가린다) */
export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/** 카카오톡·네이버·인스타그램 같은 앱 안의 브라우저(알림을 받을 수 없고 홈 화면에 추가도 안 된다) */
export function inAppBrowser(): 'kakao' | 'other' | null {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return 'kakao';
  if (/NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|; wv\)/i.test(ua)) return 'other';
  return null;
}

/** 지금 화면을 바깥 브라우저(안드로이드는 크롬, 아이폰은 사파리)로 여는 주소. 열 방법이 없으면 null */
export function externalBrowserHref(href: string): string | null {
  const app = inAppBrowser();
  if (app === 'kakao') return `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`;
  if (app && !isIos()) {
    const u = new URL(href);
    return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;end`;
  }
  return null;
}
