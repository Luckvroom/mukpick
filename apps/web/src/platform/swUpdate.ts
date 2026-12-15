/**
 * 사이트를 새로 배포하면, 휴대폰은 처음 한 번 저장해 둔 예전 앱 화면을 먼저 보여 준다.
 * 새 앱(서비스 워커)이 받아져 이 화면을 맡는 순간 한 번 새로고침해, 그 자리에서 새 버전으로 바꾼다.
 * 처음 설치(예전 앱이 없던 경우)에는 이미 새 화면이므로 새로고침하지 않는다.
 */
export function reloadOnNewVersion(
  sw: ServiceWorkerContainer | undefined = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined,
  reload: () => void = () => window.location.reload(),
): void {
  if (!sw?.controller) return;
  let done = false;
  sw.addEventListener('controllerchange', () => {
    if (done) return;
    done = true;
    reload();
  });
}
