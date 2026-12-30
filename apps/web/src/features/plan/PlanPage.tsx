import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { findPlan, planPath, weekPlans } from '../../domain/plans';
import { BuyLink, CoupangNotice, KitLink, NextBuyBar, OneTripLink } from '../buy/BuyLink';
import { ShopMore } from '../buy/ShopMore';
import { SendErrand } from '../errand/SendErrand';
import { useFridge } from '../fridge/useFridge';
import styles from './plan.module.css';

/** 일주일 식단: 월~일 저녁 메뉴, 칼로리 합계, 장보기 목록(쿠팡), 밀키트 */
function PlanScreen() {
  const { slug = '' } = useParams();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const plan = findPlan(catalog, decodeURIComponent(slug));

  if (!plan) {
    return (
      <section className={styles.page}>
        <h1>찾는 식단이 없어요</h1>
        <p>주소가 바뀌었거나 아직 이 식단을 짤 메뉴가 모자라요.</p>
        <Link className={styles.cta} to="/today">오늘 뭐 먹지?</Link>
      </section>
    );
  }

  const nameOf = new Map(catalog.ingredients.map((i) => [i.id, i.name]));
  const have = new Set(fridge.ingredientIds);
  const toBuy = plan.shopping.filter((x) => !have.has(x.ingredient.id));
  const anyLink = toBuy.some((x) => x.ingredient.buyUrl) || plan.kits.length > 0;
  const others = weekPlans(catalog).filter((p) => p.slug !== plan.slug);

  return (
    <article className={styles.page}>
      <h1>{plan.title}</h1>
      <p className={styles.lead}>{plan.lead}</p>

      <ol className={styles.days} aria-label="요일별 저녁">
        {plan.days.map(({ dayName, dish }) => (
          <li key={dayName}>
            <span className={styles.day}>{dayName}</span>
            <div>
              <h2><Link to={`/dish/${encodeURIComponent(dish.slug)}`}>{dish.name}</Link><span className={styles.kcal}>약 {dish.kcalPerServing}kcal</span></h2>
              <p className={styles.need}>재료: {dish.keyIngredientIds.map((id) => nameOf.get(id)).filter(Boolean).join(', ')}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className={styles.total}>일주일 합계 <strong>약 {plan.totalKcal.toLocaleString('ko-KR')}kcal</strong>, 하루 평균 <strong>약 {plan.avgKcal}kcal</strong> (1인분, 저녁 기준)</p>

      <section className={styles.box} aria-label="장보기 목록">
        <h2>장보기 목록 {plan.shopping.length}가지</h2>
        <p className={styles.hint}>
          {have.size > 0 && toBuy.length < plan.shopping.length
            ? `냉장고에 있는 ${plan.shopping.length - toBuy.length}가지는 빼고 ${toBuy.length}가지만 사면 돼요.`
            : '기본 양념(소금, 간장, 기름 등)은 빼고 적었어요.'}
        </p>
        {/* 재료마다 쿠팡을 오가지 않게: 살 재료 이름을 한 번에 복사하고 첫 재료부터 연다 */}
        <OneTripLink place="plan" what="살 재료" ingredients={toBuy.map((x) => x.ingredient)} />
        <SendErrand forWhat={plan.name} ingredients={toBuy.map((x) => x.ingredient)} />
        <ul className={styles.shop}>
          {plan.shopping.map(({ ingredient, uses }) => {
            const owned = have.has(ingredient.id);
            return (
              <li key={ingredient.id} className={owned ? styles.owned : undefined}>
                <span className={styles.ing}>{ingredient.name}</span>
                <span className={styles.uses}>{owned ? '냉장고에 있음' : uses > 1 ? `${uses}번 써요` : '1번 써요'}</span>
                {!owned && <BuyLink compact ingredient={ingredient} place="plan" />}
              </li>
            );
          })}
        </ul>
      </section>

      {plan.kits.length > 0 && (
        <section className={styles.box} aria-label="밀키트로 한 번에">
          <h2>밀키트로 한 번에</h2>
          <p className={styles.hint}>장보기가 번거로운 날은 그 메뉴만 밀키트로 사도 돼요.</p>
          <ul className={styles.shop}>
            {plan.kits.map((d) => (
              <li key={d.id}>
                <span className={styles.ing}>{d.name}</span>
                <span className={styles.uses}>{plan.days.find((x) => x.dish.id === d.id)?.dayName}요일</span>
                <KitLink dish={d} place="plan" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ShopMore notice={!anyLink} />
      {anyLink && <CoupangNotice />}
      <NextBuyBar place="plan" ingredients={toBuy.map((x) => x.ingredient)} />

      {others.length > 0 && (
        <>
          <h2 className={styles.sub}>다른 일주일 식단</h2>
          <div className={styles.related}>{others.map((p) => <Link key={p.slug} to={planPath(p.slug)}>{p.name}</Link>)}</div>
        </>
      )}

      <div className={styles.actions}>
        <Link className={styles.cta} to="/week">내 냉장고 재료로 이번 주 식단 짜기</Link>
        <Link className={styles.plain} to="/today">오늘 뭐 먹지?</Link>
      </div>
    </article>
  );
}

export function PlanPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <PlanScreen />;
}
