import type { Usage } from './adminApi';
import styles from './admin.module.css';

// 설계 0장: Supabase 무료 구간(DB 500MB, 월 활성 사용자 50,000명)의 80%에서 경고
export const DB_WARN_BYTES = 419_430_400;
export const MAU_WARN = 40_000;
const MB = 1024 * 1024;
const n = (x: number) => x.toLocaleString('ko-KR');

export function UsageBanner({ usage }: { usage: Usage }) {
  if (usage.dbBytes < DB_WARN_BYTES && usage.monthlyActiveUsers < MAU_WARN) return null;
  return (
    <p role="alert" className={styles.warn}>
      무료 구간 한도에 가까워요: DB {n(Math.floor(usage.dbBytes / MB))}MB/500MB, 활성 사용자 {n(usage.monthlyActiveUsers)}명/50,000명
    </p>
  );
}

export function UsageLine({ usage }: { usage: Usage }) {
  return <p className={styles.usage}>DB {n(Math.floor(usage.dbBytes / MB))}MB 사용 중, 최근 30일 활성 사용자 {n(usage.monthlyActiveUsers)}명</p>;
}
