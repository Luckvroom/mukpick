import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { suggestNextBuy } from '../../domain/nextBuy';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice } from '../buy/BuyLink';
import styles from './fridge.module.css';

const SHOWN_DISHES = 3;

/** 냉장고 재료에 하나만 더하면 바로 만들 수 있게 되는 메뉴를, 많이 열리는 재료부터 보여 준다 */
export function NextBuy({ ingredientIds }: { ingredientIds: string[] }) {
  const { catalog } = useCatalog();
  const suggestions = useMemo(() => suggestNextBuy(catalog, ingredientIds), [catalog, ingredientIds]);
  if (suggestions.length === 0) return null;

  return (
    <section className={styles.nextBuy} aria-labelledby="next-buy-title">
      <h2 id="next-buy-title">하나만 더 있으면</h2>
      <p className={styles.nextBuyLead}>지금 냉장고에 이 재료 하나만 더하면 바로 만들 수 있는 메뉴예요.</p>
      <ul className={styles.nextBuyList}>
        {suggestions.map(({ ingredient: i, dishes }) => (
          <li key={i.id}>
            <Shape kind={i.shape} color={i.color} size={40} />
            <div>
              <p className={styles.nextBuyName}><strong>{i.name}</strong> 메뉴 {dishes.length}개</p>
              <p className={styles.nextBuyDishes}>
                {dishes.slice(0, SHOWN_DISHES).map((d, n) => (
                  <span key={d.id}>{n > 0 && ', '}<Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link></span>
                ))}
                {dishes.length > SHOWN_DISHES && ` 외 ${dishes.length - SHOWN_DISHES}개`}
              </p>
              {i.buyUrl && <BuyLink url={i.buyUrl} ingredientName={i.name} />}
            </div>
          </li>
        ))}
      </ul>
      {suggestions.some((s) => s.ingredient.buyUrl) && <CoupangNotice />}
    </section>
  );
}
