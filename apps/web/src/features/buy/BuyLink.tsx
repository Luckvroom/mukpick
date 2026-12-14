import { COUPANG_NOTICE } from '../../domain/buyLink';
import styles from './buy.module.css';

/** 재료를 쿠팡에서 사러 가는 링크. 광고 링크라서 검색 엔진에 sponsored 로 알린다 */
export function BuyLink({ url, ingredientName, compact = false }: { url: string; ingredientName: string; compact?: boolean }) {
  return (
    <a className={compact ? styles.compact : styles.link} href={url} target="_blank" rel="sponsored noopener noreferrer"
      aria-label={`${ingredientName} 쿠팡에서 보기`}>
      {compact ? '쿠팡' : '쿠팡에서 보기'}
    </a>
  );
}

/** 구매 링크가 보이는 구역 아래에 붙는 파트너스 고지 */
export function CoupangNotice() {
  return <p className={styles.notice}>{COUPANG_NOTICE}</p>;
}
