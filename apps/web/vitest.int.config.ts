import { defineConfig } from 'vitest/config';

// 로컬 Supabase(npx supabase start)가 필요한 통합 테스트
export default defineConfig({
  test: { globals: true, environment: 'node', include: ['src/**/*.int.test.ts'], testTimeout: 30000 },
});
