import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { collectionPath, situationCollections } from '../../domain/collections';
import { situationPage, situationStart } from '../../domain/situations';
import { kstToday } from '../../domain/week';
import { Shape } from '../../shapes/Shape';
import { CoupangNotice, KitLink } from '../buy/BuyLink';
import styles from './situation.module.css';

// 고른 상황과 넘긴 자리는 이 탭에서만 기억한다: 메뉴나 쿠팡을 보고 돌아와도 같은 화면이 보이게
const KEY = 'situation.pick';
interface Pick { day: string; slug: string; start: number }
function readPick(day: string): Pick | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<Pick> | null;
    return v?.day === day && typeof v.slug === 'string' && typeof v.start === 'number' ? (v as Pick) : null;
  } catch { return null; }
}
function writePick(p: Pick | null) {
  try { if (p) sessionStorage.setItem(KEY, JSON.stringify(p)); else sessionStorage.removeItem(KEY); } catch { /* 기억 못 해도 쓰는 데는 문제없다 */ }
}

/**
 * 상황 버튼 하나를 누르면 어울리는 메뉴 3개가 밀키트·만드는 법과 함께 바로 나온다.
 * embedded: 첫 화면의 '어떤 음식이 당기세요?' 카드 안에 들어가 소제목과 어두운 바탕용 버튼으로 그린다.
 */
export function SituationPicker({ now, embedded = false }: { now?: Date; embedded?: boolean }) {
  const { catalog } = useCatalog();
  const [day] = useState(() => kstToday(now ?? new Date()));
  const [pick, setPick] = useState<Pick | null>(() => readPick(day));
  const lists = situationCollections(catalog, day);
  if (lists.length === 0) return null;

  const current = lists.find((x) => x.slug === pick?.slug) ?? null;
  const update = (p: Pick | null) => { setPick(p); writePick(p); };
  const choose = (slug: string) => {
    if (slug === current?.slug) { update(null); return; } // 같은 버튼을 다시 누르면 접는다
    const n = lists.find((x) => x.slug === slug)?.dishes.length ?? 0;
    update({ day, slug, start: situationStart(day, n) });
  };
  const shown = current && pick ? situationPage(current.dishes, pick.start) : [];
  const more = () => { if (current && pick) update({ ...pick, start: (pick.start + shown.length) % current.dishes.length }); };
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));

  return (
    <section className={`${styles.box} ${embedded ? styles.embedded : ''}`} aria-labelledby="situation-title">
      {embedded
        ? <h3 id="situation-title" className={styles.title}>지금 어떤 상황이에요?</h3>
        : <h2 id="situation-title" className={styles.title}>지금 어떤 상황이에요?</h2>}
      <div className={styles.chips}>
        {lists.map((x) => (
          <button key={x.slug} type="button" className={x.season ? `${styles.chip} ${styles.seasonChip}` : styles.chip} aria-pressed={x.slug === current?.slug} onClick={() => choose(x.slug)}>
            {x.situation}
          </button>
        ))}
      </div>

      {current && (
        <div aria-live="polite">
          <ul className={styles.dishes} aria-label={`${current.name} 추천`}>
            {shown.map((d) => (
              <li key={d.id}>
                <div className={styles.head}>
                  <Link className={styles.name} to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link>
                  <span className={styles.kcal}>약 {d.kcalPerServing}kcal</span>
                </div>
                <p className={styles.needs}>
                  {d.keyIngredientIds.map((id) => ing.get(id)).filter((i) => !!i).map((i) => (
                    <span key={i.id}><Shape kind={i.shape} color={i.color} size={20} />{i.name}</span>
                  ))}
                </p>
                <div className={styles.actions}>
                  <KitLink dish={d} place="situation" label="밀키트 사기" className={styles.kit} />
                  <Link className={styles.cook} to={`/dish/${encodeURIComponent(d.slug)}`}>만드는 법</Link>
                </div>
              </li>
            ))}
          </ul>
          <div className={styles.foot}>
            {current.dishes.length > shown.length && <button type="button" className={styles.more} onClick={more}>다른 메뉴</button>}
            <Link className={styles.all} to={collectionPath(current.slug)}>{current.name} {current.dishes.length}가지 모두 보기</Link>
          </div>
          {shown.some((d) => d.kitUrl) && <CoupangNotice />}
        </div>
      )}
    </section>
  );
}
