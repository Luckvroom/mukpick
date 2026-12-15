import { bumpBuyClick, bumpKitClick, type BuyPlace, type KitPlace } from '../../data/stats';
import { COUPANG_NOTICE } from '../../domain/buyLink';
import type { Dish, Ingredient } from '../../domain/types';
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

/** 메뉴의 밀키트를 쿠팡에서 보는 링크. 링크가 없는 메뉴면 아무것도 그리지 않는다 */
export function KitLink({ dish, place }: { dish: Dish; place: KitPlace }) {
  const url = dish.kitUrl;
  if (!url) return null;
  return (
    <a className={styles.link} href={url} target="_blank" rel="sponsored noopener noreferrer"
      aria-label={`${dish.name} 밀키트 쿠팡에서 보기`} onClick={() => bumpKitClick(dish.id, place)}>
      밀키트 보기
      <ExternalIcon />
    </a>
  );
}

/** "밀키트로 한 번에" 한 줄(재료를 따로 사는 것과 나란히 보여 준다) */
export function KitOffer({ dish, place }: { dish: Dish; place: KitPlace }) {
  if (!dish.kitUrl) return null;
  return (
    <div className={styles.kit}>
      <p><strong>밀키트로 한 번에</strong><span>재료를 따로 살 필요 없이 {dish.name} 한 끼가 한 상자에</span></p>
      <KitLink dish={dish} place={place} />
    </div>
  );
}

/** 메뉴 화면처럼 재료 링크가 따로 있는 곳에 붙는 밀키트 상자(고지 포함 여부는 부르는 쪽이 정한다) */
export function KitBox({ dish, place, notice = true }: { dish: Dish; place: KitPlace; notice?: boolean }) {
  if (!dish.kitUrl) return null;
  return (
    <div className={styles.missing} role="group" aria-label="밀키트로 사기">
      <KitOffer dish={dish} place={place} />
      {notice && <CoupangNotice />}
    </div>
  );
}

/** 구매 링크가 보이는 구역 아래에 붙는 파트너스 고지 */
export function CoupangNotice() {
  return <p className={styles.notice}>{COUPANG_NOTICE}</p>;
}

/**
 * '없는 재료 사기' 한 줄: 링크가 있는 재료만 이름 + 쿠팡 버튼으로 늘어놓고, 아래에 파트너스 고지를 붙인다.
 * kit 에 밀키트 링크가 있는 메뉴를 주면 "밀키트로 한 번에 / 재료 따로 사기" 두 가지를 함께 보여 준다.
 * 링크 있는 재료도 밀키트도 없으면 아무것도 그리지 않는다
 */
export function MissingBuyLinks({ ingredients, place, title = '없는 재료 사기', kit }: {
  ingredients: Ingredient[]; place: BuyPlace; title?: string; kit?: Dish;
}) {
  const linked = ingredients.filter((i) => i.buyUrl);
  const kitPlace = KIT_PLACES.has(place) ? place as KitPlace : null;
  const showKit = !!(kit?.kitUrl && kitPlace);
  if (linked.length === 0 && !showKit) return null;
  return (
    <div className={styles.missing} role="group" aria-label={title}>
      <p className={styles.missingTitle}>{title}</p>
      {showKit && kit && kitPlace && <KitOffer dish={kit} place={kitPlace} />}
      {linked.length > 0 && (
        <>
          {showKit && <p className={styles.separate}>재료 따로 사기</p>}
          <ul>
            {linked.map((i) => <li key={i.id}>{i.name}<BuyLink compact ingredient={i} place={place} /></li>)}
          </ul>
        </>
      )}
      <CoupangNotice />
    </div>
  );
}

const KIT_PLACES = new Set<string>(['dish', 'cook', 'cup', 'today', 'plan']);
