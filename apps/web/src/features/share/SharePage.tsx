import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { parseShare, readyDishes, shareNames } from '../../domain/share';
import { Shape } from '../../shapes/Shape';
import { NextBuy } from '../fridge/NextBuy';
import { useFridge } from '../fridge/useFridge';
import styles from './share.module.css';

const SHOWN = 8;

/**
 * 공유받은 결과 카드(/share?i=김치,두부,달걀). 보낸 사람의 냉장고 재료로 지금 바로 만들 수 있는 메뉴를 보여 주고,
 * 받은 사람이 그 재료를 자기 냉장고에 넣거나 자기 냉장고로 찾아보게 이어 준다. 로그인 없이 바로 열린다.
 */
function ShareScreen() {
  const [params] = useSearchParams();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const [added, setAdded] = useState('');
  const raw = params.get('i');
  const ings = useMemo(() => parseShare(catalog, raw), [catalog, raw]);
  const ids = useMemo(() => ings.map((i) => i.id), [ings]);
  const ready = useMemo(() => readyDishes(catalog, ids), [catalog, ids]);

  if (ings.length === 0) {
    return (
      <section className={styles.page}>
        <h1>공유된 재료를 찾지 못했어요</h1>
        <p className={styles.lead}>링크가 잘렸거나 재료 이름이 바뀌었을 수 있어요. 내 냉장고 재료로 바로 찾아보세요.</p>
        <Link className={styles.cta} to="/">내 냉장고로 찾기</Link>
      </section>
    );
  }

  const toAdd = ings.filter((i) => !fridge.has(i.id));
  const addAll = () => {
    toAdd.forEach((i) => fridge.toggle(i.id, i.name));
    setAdded(`냉장고에 넣었어요: ${shareNames(toAdd, 5)}`);
  };

  return (
    <article className={styles.page}>
      <section className={styles.card} aria-label="공유받은 냉장고">
        <p className={styles.label}>친구의 냉장고</p>
        <ul className={styles.ings} aria-label="냉장고 재료">
          {ings.map((i) => <li key={i.id}><Shape kind={i.shape} color={i.color} size={22} />{i.name}</li>)}
        </ul>
        <h1>
          {ready.length > 0
            ? <>지금 바로 만들 수 있는 메뉴 <strong>{ready.length}개</strong></>
            : '바로 되는 메뉴는 없지만, 하나만 더 있으면 돼요'}
        </h1>
        {ready.length > 0 && (
          <ol className={styles.dishes} aria-label="바로 만들 수 있는 메뉴">
            {ready.slice(0, SHOWN).map((d) => (
              <li key={d.id}>
                <Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link>
                <span>약 {d.kcalPerServing}kcal</span>
              </li>
            ))}
          </ol>
        )}
        {ready.length > SHOWN && <p className={styles.more}>외 {ready.length - SHOWN}개 더 있어요</p>}
      </section>

      {/* 받은 사람이 자기 냉장고로 이어 가는 길: 같은 재료를 넣거나, 자기 재료로 찾기 */}
      <div className={styles.actions}>
        {toAdd.length > 0
          ? <button type="button" className={styles.cta} onClick={addAll}>이 재료 내 냉장고에 넣기</button>
          : <Link className={styles.cta} to="/">내 냉장고로 메뉴 찾기</Link>}
        {toAdd.length > 0 && <Link className={styles.plain} to="/">내 냉장고로 찾기</Link>}
        <p role="status" className={styles.added}>{added}</p>
      </div>

      <NextBuy ingredientIds={ids} />
    </article>
  );
}

export function SharePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <ShareScreen />;
}
