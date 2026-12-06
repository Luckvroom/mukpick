import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { clear } from 'idb-keyval';
import { cleanup } from '@testing-library/react';

// 단위 테스트는 네트워크를 쓰지 않는다(오프라인처럼 동작). 필요하면 테스트에서 fetch 를 바꾼다.
beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  await clear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
