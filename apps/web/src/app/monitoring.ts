type SentryLike = { init(options: Record<string, unknown>): unknown };

/**
 * 오류 수집(Sentry 무료 구간). VITE_SENTRY_DSN 이 있을 때만 SDK 를 불러온다(없으면 묶음에도 안 들어온다).
 * 개인정보를 보내지 않고, 성능 추적은 끈다(무료 사용량 절약).
 */
export async function initMonitoring(
  dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN,
  load: () => Promise<SentryLike> = () => import('@sentry/react'),
): Promise<boolean> {
  if (!dsn) return false;
  const sentry = await load();
  sentry.init({ dsn, sendDefaultPii: false, tracesSampleRate: 0, environment: import.meta.env.MODE });
  return true;
}
