import { reloadOnNewVersion } from './swUpdate';

function fakeSw(controller: object | null) {
  const target = new EventTarget();
  return Object.assign(target, { controller }) as unknown as ServiceWorkerContainer;
}

test('reloads once when a new version takes over an old one', () => {
  const sw = fakeSw({});
  const reload = vi.fn();
  reloadOnNewVersion(sw, reload);
  sw.dispatchEvent(new Event('controllerchange'));
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).toHaveBeenCalledTimes(1);
});

test('first install does not reload', () => {
  const sw = fakeSw(null);
  const reload = vi.fn();
  reloadOnNewVersion(sw, reload);
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).not.toHaveBeenCalled();
});

test('no service worker support is fine', () => {
  expect(() => reloadOnNewVersion(undefined, vi.fn())).not.toThrow();
});
