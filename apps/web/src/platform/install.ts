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
