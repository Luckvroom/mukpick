import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { tonightDishes } from '../../domain/tonight';
import { kstToday } from '../../domain/week';
import { Shape } from '../../shapes/Shape';
import { CoupangNotice, KitLink } from '../buy/BuyLink';
import styles from './tonight.module.css';

// 보던 메뉴는 이 탭에서만 기억한다: 레시피나 쿠팡을 보고 돌아와도 같은 메뉴가 보이게
const KEY = 'tonight.dish';
function readDish(day: string): string | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { day?: string; id?: string } | null;
    return v?.day === day && typeof v.id === 'string' ? v.id : null;
  } catch { return null; }
}
function writeDish(day: string, id: string) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ day, id })); } catch { /* 저장 못 하면 첫 메뉴부터 보일 뿐 */ }
}

/** 첫 화면 맨 위: 재료를 고르지 않아도 오늘 저녁 메뉴 하나와 만들기·밀키트 버튼을 바로 보여 준다 */
export function TonightCard({ ingredientIds, now }: { ingredientIds: string[]; now?: Date }) {
  const { catalog } = useCatalog();
  const [day] = useState(() => kstToday(now ?? new Date()));
  // 차례는 열 때 한 번 정한다: 아래에서 재료를 넣는 동안 카드 메뉴가 저절로 바뀌지 않게
  const [order] = useState(() => tonightDishes(catalog, day, ingredientIds).map((d) => d.id));
  const [pickedId, setPickedId] = useState(() => readDish(day) ?? order[0]);

  const byId = new Map(catalog.dishes.filter((d) => d.isActive).map((d) => [d.id, d]));
  const live = order.filter((id) => byId.has(id));
  const dish = byId.get(pickedId) ?? byId.get(live[0]);
  if (!dish) return null;

  const next = () => {
    const id = live[(live.indexOf(dish.id) + 1) % live.length] ?? dish.id;
    setPickedId(id);
    writeDish(day, id);
  };
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const have = new Set(ingredientIds);
  const needs = dish.keyIngredientIds.map((id) => ing.get(id)).filter((i) => !!i);
  const ready = needs.length > 0 && needs.every((i) => have.has(i.id));

  return (
    <section className={styles.card} aria-label="오늘 저녁 바로 해결">
      <div aria-live="polite">
        <p className={styles.label}>오늘 저녁 바로 해결</p>
        <h2>{dish.name}</h2>
        <p className={styles.kcal}><strong>약 {dish.kcalPerServing}kcal</strong> <span>1인분{dish.kcalNote ? `, ${dish.kcalNote}` : ''}</span></p>
        <ul className={styles.needs} aria-label="오늘 저녁 재료">
          {needs.map((i) => <li key={i.id}><Shape kind={i.shape} color={i.color} size={22} />{i.name}</li>)}
        </ul>
      </div>
      {/* 만들기가 먼저, 밀키트는 그다음. 재료가 다 있으면 살 필요가 없으니 밀키트 버튼도 고지도 없다 */}
      <div className={styles.actions}>
        <Link className={styles.cook} to={`/dish/${encodeURIComponent(dish.slug)}`}>{ready ? '있는 재료로 만들기' : '재료 사서 만들기'}</Link>
        {!ready && <KitLink dish={dish} place="home" label="밀키트로 바로 사기" className={styles.kit} />}
        <button type="button" className={styles.next} onClick={next}>다른 메뉴</button>
      </div>
      {!ready && dish.kitUrl && <CoupangNotice />}
    </section>
  );
}
