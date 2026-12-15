import { COUPANG_SEARCH_WIDGET, extrasWithLinks, searchWidgetSrc, type ExtraLink } from '../../domain/partners';
import { CoupangNotice } from './BuyLink';
import styles from './buy.module.css';

/**
 * 장보기 목록 아래: '함께 사면 좋은 것'(주방 소모품)과 쿠팡 검색창.
 * 링크도 위젯도 없으면 아무것도 그리지 않는다. notice 를 주면 아래에 파트너스 고지를 붙인다
 * (같은 화면에 고지가 이미 있으면 부르는 쪽이 false 로 준다)
 */
export function ShopMore({ notice = true, extras = extrasWithLinks(), widget = searchWidgetSrc(COUPANG_SEARCH_WIDGET) }: {
  notice?: boolean; extras?: ExtraLink[]; widget?: string | null;
}) {
  if (extras.length === 0 && !widget) return null;
  return (
    <div className={styles.more}>
      {extras.length > 0 && (
        <section aria-label="함께 사면 좋은 것">
          <h2 className={styles.moreTitle}>함께 사면 좋은 것</h2>
          <p className={styles.moreHint}>장 볼 때 같이 떨어지기 쉬운 주방 소모품이에요.</p>
          <ul className={styles.extras}>
            {extras.map((x) => (
              <li key={x.key}>
                <span><strong>{x.name}</strong><small>{x.why}</small></span>
                <a className={styles.compact} href={x.url} target="_blank" rel="sponsored noopener noreferrer"
                  aria-label={`${x.name} 쿠팡에서 보기`}>쿠팡</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {widget && (
        <section aria-label="쿠팡에서 찾기">
          <h2 className={styles.moreTitle}>목록에 없는 것도 쿠팡에서 찾기</h2>
          <iframe className={styles.widget} src={widget} title="쿠팡 검색" loading="lazy" referrerPolicy="unsafe-url" />
        </section>
      )}
      {notice && <CoupangNotice />}
    </div>
  );
}
