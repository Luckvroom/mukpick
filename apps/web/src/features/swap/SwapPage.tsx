import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { findSwap, ingredientByName, josa, SWAP_PATH, swapDishes, swapPath, SWAPS, swapWord } from '../../domain/swaps';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import styles from './swap.module.css';

const SHOWN = 12;

/**
 * 대체 재료(/swap/버터-대신). 바꿔 쓸 재료·비율·맛 차이, 그 재료가 들어가는 먹픽 메뉴,
 * 그래도 그 재료가 필요할 때의 쿠팡 링크. 냉장고에 있는 대체 재료에는 표시를 붙인다
 */
export function SwapPage() {
  const { slug } = useParams();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const x = findSwap(slug);
  if (!x) {
    return (
      <section className={styles.page}>
        <h1>찾는 재료가 없어요</h1>
        <p className={styles.lead}>주소가 잘렸을 수 있어요. 대체 재료 목록에서 찾아보세요.</p>
        <Link className={styles.cta} to={SWAP_PATH}>대체 재료 목록</Link>
      </section>
    );
  }
  const word = swapWord(x);
  const have = new Set(fridge.ingredientIds);
  const original = ingredientByName(catalog, x.ing);
  const dishes = swapDishes(catalog, x);

  return (
    <article className={styles.page}>
      <p className={styles.kicker}><Link to={SWAP_PATH}>대체 재료</Link></p>
      <h1>{word} 대신 쓸 수 있는 재료</h1>
      <p className={styles.lead}>{word}{josa(word, '은', '는')} {x.role} 없으면 집에 있는 재료로 이렇게 바꿔 보세요.</p>

      <ol className={styles.options} aria-label={`${word} 대신 쓸 재료`}>
        {x.options.map((o) => {
          const ing = ingredientByName(catalog, o.ing);
          const mine = !!ing && have.has(ing.id);
          return (
            <li key={o.name} className={mine ? styles.mine : undefined}>
              <h2>
                {ing && <Shape kind={ing.shape} color={ing.color} size={26} />}
                {o.name}
                {mine && <span className={styles.badge}>내 냉장고에 있어요</span>}
              </h2>
              <dl>
                <dt>비율</dt><dd className={styles.ratio}>{o.ratio}</dd>
                <dt>맛과 쓰는 법</dt><dd>{o.note}</dd>
                <dt>어울리는 요리</dt><dd>{o.best}</dd>
              </dl>
            </li>
          );
        })}
      </ol>
      {x.tip && <p className={styles.tip}>{x.tip}</p>}
      <p className={styles.small}>비율은 집에서 흔히 쓰는 어림값이에요. 처음엔 조금 적게 넣고 맛을 보며 더해 주세요.</p>

      {dishes.length > 0 && (
        <section className={styles.dishes} aria-label={`${word}${josa(word, '이', '가')} 들어가는 메뉴`}>
          <h2>{word}{josa(word, '이', '가')} 들어가는 먹픽 메뉴 <span>{dishes.length}</span></h2>
          <ul>
            {dishes.slice(0, SHOWN).map((d) => (
              <li key={d.id}><Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link><span>약 {d.kcalPerServing}kcal</span></li>
            ))}
          </ul>
          {dishes.length > SHOWN && <p className={styles.small}>외 {dishes.length - SHOWN}개 더 있어요</p>}
        </section>
      )}

      {original?.buyUrl && (
        <section className={styles.buy} aria-label={`${word} 사기`}>
          <h2>그래도 {word}{josa(word, '이', '가')} 필요하면</h2>
          <BuyLink ingredient={original} place="swap" named />
          <CoupangNotice />
        </section>
      )}

      <nav className={styles.others} aria-label="다른 대체 재료">
        <h2>다른 재료가 없을 때</h2>
        <ul>
          {SWAPS.filter((o) => o.slug !== x.slug).map((o) => <li key={o.slug}><Link to={swapPath(o.slug)}>{swapWord(o)} 대신</Link></li>)}
        </ul>
      </nav>
    </article>
  );
}

/** 대체 재료 목록(/swap) */
export function SwapIndexPage() {
  return (
    <article className={styles.page}>
      <p className={styles.kicker}>대체 재료</p>
      <h1>없을 때 대신 쓰는 재료</h1>
      <p className={styles.lead}>요리하다 재료가 하나 없을 때, 집에 있는 재료로 바꾸는 비율과 맛 차이를 모았어요.</p>
      <ul className={styles.grid}>
        {SWAPS.map((x) => (
          <li key={x.slug}>
            <Link to={swapPath(x.slug)}>
              <strong>{swapWord(x)} 대신</strong>
              <span>{x.options.map((o) => o.name).join(' · ')}</span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
