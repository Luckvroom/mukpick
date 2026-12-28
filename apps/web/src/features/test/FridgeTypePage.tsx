import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { findFridgeType, FRIDGE_TYPES, fridgeType, TEST_PATH, testResultPath, testShareText, testTypePath } from '../../domain/fridgeType';
import { parseShare, readyDishes, shareNames } from '../../domain/share';
import { Shape } from '../../shapes/Shape';
import { NextBuy } from '../fridge/NextBuy';
import { useFridge } from '../fridge/useFridge';
import { shareLink } from '../share/shareLink';
import styles from './test.module.css';

const SHOWN = 6;

/**
 * 냉장고 유형 결과(/test/계란-장인형?i=달걀,두부). 테스트를 막 마친 사람에게는 "내 냉장고 유형"과 공유 버튼을,
 * 공유받은 사람에게는 "친구의 냉장고 유형"과 "나도 테스트하기"를 먼저 보여 준다. 재료가 없으면 유형 소개만.
 */
function TypeScreen() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const [msg, setMsg] = useState('');
  const raw = params.get('i');
  const ings = useMemo(() => parseShare(catalog, raw), [catalog, raw]);
  const ids = useMemo(() => ings.map((i) => i.id), [ings]);
  const ready = useMemo(() => readyDishes(catalog, ids), [catalog, ids]);
  const mine = (location.state as { mine?: boolean } | null)?.mine === true;
  const named = findFridgeType(slug);

  if (ings.length > 0) {
    // 재료가 정하는 유형과 주소의 유형이 다르면(주소를 고쳤거나 유형 규칙이 바뀜) 맞는 주소로 옮긴다
    const actual = fridgeType(ings);
    if (actual.slug !== slug) return <Navigate to={testResultPath(actual, ings)} replace state={location.state} />;
  }
  if (!named) {
    return (
      <section className={styles.page}>
        <h1>모르는 유형이에요</h1>
        <p className={styles.lead}>링크가 잘렸을 수 있어요. 테스트를 직접 해 보세요.</p>
        <Link className={styles.cta} to={TEST_PATH}>테스트하기</Link>
      </section>
    );
  }
  const type = named;
  const share = async () => setMsg(await shareLink({
    title: '냉장고 유형 테스트 | 먹픽', text: testShareText(type, ready.length, mine),
    url: `${window.location.origin}${testResultPath(type, ings)}`,
  }));
  const toAdd = ings.filter((i) => !fridge.has(i.id));
  const addAll = () => {
    toAdd.forEach((i) => fridge.toggle(i.id, i.name));
    setMsg(`냉장고에 넣었어요: ${shareNames(toAdd, 5)}`);
  };
  const label = ings.length === 0 ? '냉장고 유형' : mine ? '내 냉장고 유형' : '친구의 냉장고 유형';

  return (
    <article className={styles.page}>
      <section className={styles.result} aria-label={label}>
        <p className={styles.kicker}>{label}</p>
        <div className={styles.badge} aria-hidden="true"><Shape kind={type.shape} color={type.color} size={72} /></div>
        <h1>{type.name}</h1>
        <p className={styles.short}>{type.short}</p>
        <p>{type.desc}</p>
        {ings.length > 0 && (
          <>
            <p className={styles.stats}>
              재료 <strong>{ings.length}개</strong> · 지금 바로 만들 수 있는 메뉴 <strong>{ready.length}개</strong>
            </p>
            <ul className={styles.ings} aria-label="냉장고 재료">
              {ings.map((i) => <li key={i.id}><Shape kind={i.shape} color={i.color} size={18} />{i.name}</li>)}
            </ul>
          </>
        )}
        <p className={styles.tip}>{type.tip}</p>
      </section>

      <div className={styles.actions}>
        {mine || ings.length === 0
          ? <>
              {ings.length > 0 && <button type="button" className={styles.cta} onClick={share}>결과 공유하기</button>}
              <Link className={ings.length > 0 ? styles.plain : styles.cta} to={TEST_PATH}>{ings.length > 0 ? '다시 하기' : '테스트하기'}</Link>
            </>
          : <>
              <Link className={styles.cta} to={TEST_PATH}>나도 테스트하기</Link>
              <button type="button" className={styles.plainBtn} onClick={share}>이 결과 공유하기</button>
            </>}
        <p role="status" className={styles.msg}>{msg}</p>
      </div>

      {ready.length > 0 && (
        <section className={styles.menus} aria-label="바로 만들 수 있는 메뉴">
          <h2>이 냉장고로 지금 바로 만들 수 있는 메뉴</h2>
          <ol className={styles.dishes}>
            {ready.slice(0, SHOWN).map((d) => (
              <li key={d.id}><Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link><span>약 {d.kcalPerServing}kcal</span></li>
            ))}
          </ol>
          {ready.length > SHOWN && <p className={styles.more}>외 {ready.length - SHOWN}개 더 있어요</p>}
          {mine && toAdd.length > 0 && <button type="button" className={styles.plainBtn} onClick={addAll}>이 재료 내 냉장고에 넣기</button>}
        </section>
      )}

      {ings.length > 0 && <NextBuy ingredientIds={ids} />}

      <nav className={styles.others} aria-label="다른 유형">
        <h2>다른 유형</h2>
        <ul>
          {FRIDGE_TYPES.filter((t) => t.slug !== type.slug).map((t) => (
            <li key={t.slug}><Link to={testTypePath(t.slug)}><Shape kind={t.shape} color={t.color} size={18} />{t.name}</Link></li>
          ))}
        </ul>
      </nav>
    </article>
  );
}

export function FridgeTypePage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <TypeScreen />;
}
