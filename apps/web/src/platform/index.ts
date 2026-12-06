// 웹/앱 차이는 이 파일에서만 다룬다. (지금은 웹만, 스토어 앱은 보류 — 설계 0장)
export function isNativeApp(): boolean {
  return false;
}

/** 공유 창을 열고, 지원하지 않으면 주소를 복사한다. */
export async function share(data: { title: string; url: string }): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (typeof navigator.share === 'function') { await navigator.share(data); return 'shared'; }
    await navigator.clipboard.writeText(data.url);
    return 'copied';
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'shared'; // 사용자가 공유 창을 닫음
    return 'failed';
  }
}
