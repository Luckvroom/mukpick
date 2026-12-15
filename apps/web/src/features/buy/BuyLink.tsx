import { bumpBuyClick, type BuyPlace } from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import type { Ingredient } from '../../domain/types';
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
 *  앱 안의 다른 버튼(남색 테두리)과 한눈에 구분되도록 빨간 바탕 + 바깥 링크 아이콘으로 보여 준다.
 *  누르면 어느 화면(place)에서 눌렸는지 익명으로 센다. 링크가 없는 재료면 아무것도 그리지 않는다 */
export function BuyLink({ ingredient, place, compact = false }: { ingredient: Ingredient; place: BuyPlace; compact?: boolean }) {
  const url = ingredient.buyUrl;
  if (!url) return null;
  return (
    <a className={compact ? styles.compact : styles.link} href={url} target="_blank" rel="sponsored noopener noreferrer"
      aria-label={`${ingredient.name} 쿠팡에서 보기`} onClick={() => bumpBuyClick(ingredient.id, place)}>
      {compact ? '쿠팡' : '쿠팡에서 보기'}
      <ExternalIcon />
    </a>
  );
}

/** 구매 링크가 보이는 구역 아래에 붙는 파트너스 고지 */
export function CoupangNotice() {
  return <p className={styles.notice}>{COUPANG_NOTICE}</p>;
}

/**
 * '없는 재료 사기' 한 줄: 링크가 있는 재료만 이름 + 쿠팡 버튼으로 늘어놓고, 아래에 파트너스 고지를 붙인다.
 * 링크 있는 재료가 하나도 없으면 아무것도 그리지 않는다
 */
export function MissingBuyLinks({ ingredients, place, title = '없는 재료 사기' }: { ingredients: Ingredient[]; place: BuyPlace; title?: string }) {
  const linked = ingredients.filter((i) => i.buyUrl);
  if (linked.length === 0) return null;
  return (
    <div className={styles.missing} role="group" aria-label={title}>
      <p className={styles.missingTitle}>{title}</p>
      <ul>
        {linked.map((i) => <li key={i.id}>{i.name}<BuyLink compact ingredient={i} place={place} /></li>)}
      </ul>
      <CoupangNotice />
    </div>
  );
}
