import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { planPath, weekPlans } from '../../domain/plans';
import styles from './planPicks.module.css';

/**
 * 첫 화면 위쪽의 일주일 식단 고르기: 한 번 장을 봐서 일주일 저녁을 해결하는 길.
 * 장보기 가짓수는 냉장고에 이미 있는 재료를 뺀 수로 보여 준다(식단 화면의 장보기 목록과 같은 기준).
 */
export function PlanPicks({ ingredientIds }: { ingredientIds: string[] }) {
  const { catalog } = useCatalog();
  const plans = useMemo(() => weekPlans(catalog), [catalog]);
  if (plans.length === 0) return null;
  const have = new Set(ingredientIds);
  return (
    <section className={styles.picks} aria-labelledby="plan-picks-title">
      <div className={styles.head}>
        <p className={styles.label}>일주일 식단</p>
        <h2 id="plan-picks-title">이번 주 저녁, 장보기 한 번에</h2>
        <p className={styles.hint}>월~일 저녁 메뉴와 장보기 목록, 밀키트까지 한 화면에 모았어요.</p>
      </div>
      <ul className={styles.list}>
        {plans.map((p) => {
          const toBuy = p.shopping.filter((s) => !have.has(s.ingredient.id)).length;
          return (
            <li key={p.slug}>
              <Link className={styles.card} to={planPath(p.slug)}>
                <strong>{p.name}</strong>
                <span>저녁 7끼 · 하루 약 {p.avgKcal}kcal</span>
                <span className={styles.buy}>장보기 {toBuy}가지{p.kits.length > 0 ? ` · 밀키트 ${p.kits.length}개` : ''}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
