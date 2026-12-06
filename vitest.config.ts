import { defineConfig } from 'vitest/config';

// scripts/ 테스트 전용 (앱 테스트는 apps/web/vite.config.ts)
export default defineConfig({
  test: { globals: true, environment: 'node', include: ['scripts/**/*.test.ts'] },
});
