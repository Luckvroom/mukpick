import { defineConfig } from 'vitest/config';

// 로컬 Supabase(npx supabase start)가 필요한 통합 테스트
export default defineConfig({
  test: { globals: true, environment: 'node', include: ['src/**/*.int.test.ts'], testTimeout: 30000,
    // 같은 로컬 DB를 쓰므로 파일을 하나씩 돌린다(관리자 테스트가 음식을 넣는 동안 비교 테스트가 돌면 안 된다)
    fileParallelism: false },
});
