import { initMonitoring } from './monitoring';

test('no dsn means sentry is never loaded', async () => {
  const load = vi.fn();
  expect(await initMonitoring('', load)).toBe(false);
  expect(load).not.toHaveBeenCalled();
});

test('dsn initializes without pii or tracing', async () => {
  const init = vi.fn();
  expect(await initMonitoring('https://k@o0.ingest.sentry.io/1', async () => ({ init }))).toBe(true);
  expect(init).toHaveBeenCalledWith(expect.objectContaining({ dsn: 'https://k@o0.ingest.sentry.io/1', sendDefaultPii: false, tracesSampleRate: 0 }));
});
