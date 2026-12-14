import { COUPANG_NOTICE } from '../../domain/buyLink';
import styles from './buy.module.css';

/** 다른 사이트로 나간다는 표시(새 탭). 링크 문구가 이미 말하므로 화면 읽기에서는 숨긴다 */
function ExternalIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d="M6 3h7v7M13 3 5.5 10.5M11 9.5V13H3V5h3.5" fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 재료를 쿠팡에서 사러 가는 링크. 광고 링크라서 검색 엔진에 sponsored 로 알린다.
 *  앱 안의 다른 버튼(남색 테두리)과 한눈에 구분되도록 빨간 바탕 + 바깥 링크 아이콘으로 보여 준다 */
export function BuyLink({ url, ingredientName, compact = false }: { url: string; ingredientName: string; compact?: boolean }) {
  return (
    <a className={compact ? styles.compact : styles.link} href={url} target="_blank" rel="sponsored noopener noreferrer"
      aria-label={`${ingredientName} 쿠팡에서 보기`}>
      {compact ? '쿠팡' : '쿠팡에서 보기'}
      <ExternalIcon />
    </a>
  );
}

/** 구매 링크가 보이는 구역 아래에 붙는 파트너스 고지 */
export function CoupangNotice() {
  return <p className={styles.notice}>{COUPANG_NOTICE}</p>;
}
