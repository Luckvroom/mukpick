import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { suggestNextBuy } from '../../domain/nextBuy';
import type { CategoryId } from '../../domain/types';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice } from '../buy/BuyLink';
import styles from './fridge.module.css';

const SHOWN_DISHES = 3;

/**
 * 냉장고 재료에 하나만 더하면 바로 만들 수 있게 되는 메뉴를, 많이 열리는 재료부터 보여 준다.
 * "대파만 있으면 메뉴 5개 더" 처럼 살 이유를 먼저 말하고, 쿠팡 버튼은 그 아래에 둔다.
 * 찾은 메뉴 화면에서는 고른 음식 구분(categoryIds)의 메뉴만 세고, 고지는 화면 아래 하나로 모은다(notice=false).
 */
export function NextBuy({ ingredientIds, categoryIds, notice = true, heading = 'h2' }: {
  ingredientIds: string[]; categoryIds?: CategoryId[]; notice?: boolean; heading?: 'h2' | 'h3';
}) {
  const { catalog } = useCatalog();
  const suggestions = useMemo(() => suggestNextBuy(catalog, ingredientIds, 3, categoryIds), [catalog, ingredientIds, categoryIds]);
  if (suggestions.length === 0) return null;
  const H = heading;
  const titleId = `next-buy-title-${heading}`;

  return (
    <section className={styles.nextBuy} aria-labelledby={titleId}>
      <H id={titleId}>하나만 더 있으면</H>
      <p className={styles.nextBuyLead}>지금 냉장고에 이 재료 하나만 더하면 바로 만들 수 있는 메뉴예요.</p>
      <ul className={styles.nextBuyList}>
        {suggestions.map(({ ingredient: i, dishes }) => (
          <li key={i.id}>
            <Shape kind={i.shape} color={i.color} size={40} />
            <div>
              <p className={styles.nextBuyName}><strong>{i.name}</strong>만 있으면 메뉴 {dishes.length}개 더 가능해요</p>
              <p className={styles.nextBuyDishes}>
                {dishes.slice(0, SHOWN_DISHES).map((d, n) => (
                  <span key={d.id}>{n > 0 && ', '}<Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link></span>
                ))}
                {dishes.length > SHOWN_DISHES && ` 외 ${dishes.length - SHOWN_DISHES}개`}
              </p>
              <BuyLink ingredient={i} place="nextbuy" named />
            </div>
          </li>
        ))}
      </ul>
      {notice && suggestions.some((s) => s.ingredient.buyUrl) && <CoupangNotice />}
    </section>
  );
}
