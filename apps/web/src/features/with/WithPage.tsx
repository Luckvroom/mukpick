import { Fragment, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { findWithPage, relatedWithPages, WITH_INDEX_PATH, withPath, withTitle } from '../../domain/withPages';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import styles from './with.module.css';

/** 재료별 페이지: 그 재료가 들어가는 메뉴 모음. 검색으로 들어온 사람이 처음 보는 화면이다 */
function WithScreen() {
  const { slug = '' } = useParams();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const [added, setAdded] = useState('');
  const page = findWithPage(catalog, decodeURIComponent(slug));

  if (!page) {
    return (
      <section className={styles.page}>
        <h1>찾는 재료가 없어요</h1>
        <p>재료 이름이 바뀌었거나, 이 재료로 만드는 메뉴가 아직 없어요.</p>
        <Link className={styles.cta} to="/">냉장고로 가기</Link>
      </section>
    );
  }

  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const own = new Set(page.ingredients.map((i) => i.id));
  const catName = (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? '';
  const related = relatedWithPages(catalog, page);
  const othersOf = (keyIds: string[]) => keyIds.filter((id) => !own.has(id)).map((id) => ing.get(id)).filter((i) => !!i);
  // 더 필요한 재료 중 쿠팡 링크가 하나라도 보이면 목록 아래에 파트너스 고지를 한 번 붙인다
  // 이 페이지 재료 자체도 없을 수 있다: 메뉴 목록 아래에 "냉장고에 두부 없나요?" 로 한 줄 둔다(이미 냉장고에 있으면 숨긴다)
  const ownBuy = page.ingredients.filter((i) => i.buyUrl && !fridge.has(i.id));
  const anyBuy = ownBuy.length > 0 || page.dishes.some((d) => othersOf(d.keyIngredientIds).some((i) => i.buyUrl));
  const toAdd = page.ingredients.filter((i) => !fridge.has(i.id));
  const names = page.ingredients.map((i) => i.name).join(', ');
  const addAll = () => {
    toAdd.forEach((i) => fridge.toggle(i.id, i.name));
    setAdded(`냉장고에 넣었어요: ${toAdd.map((i) => i.name).join(', ')}`);
  };

  return (
    <article className={styles.page}>
      <div className={styles.shapes} aria-hidden="true">
        {page.ingredients.map((i) => <Shape key={i.id} kind={i.shape} color={i.color} size={44} />)}
      </div>
      <h1>{withTitle(page)}</h1>
      <p className={styles.lead}>더 필요한 재료와 1인분 칼로리를 함께 정리했어요. 메뉴를 누르면 만드는 순서를 볼 수 있어요.</p>

      <ol className={styles.dishes} aria-label="메뉴">
        {page.dishes.map((d) => {
          const others = othersOf(d.keyIngredientIds);
          return (
            <li key={d.id}>
              <h2>
                <Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link>
                <span className={styles.kcal}>약 {d.kcalPerServing}kcal</span>
              </h2>
              <p className={styles.meta}>{catName(d.categoryId)}, 1인분 기준</p>
              {others.length
                ? (
                  <p className={styles.need}>
                    더 필요한 재료:{' '}
                    {others.map((i, n) => (
                      <Fragment key={i.id}>
                        <span className={styles.needItem}>
                          {i.name}
                          <BuyLink compact ingredient={i} place="with" />
                        </span>
                        {n < others.length - 1 && ', '}
                      </Fragment>
                    ))}
                  </p>
                )
                : <p className={styles.need}>다른 재료 없이 만들 수 있어요</p>}
            </li>
          );
        })}
      </ol>
      {ownBuy.map((i) => (
        <p key={i.id} className={styles.own}>냉장고에 {i.name} 없나요? <BuyLink ingredient={i} place="with" named /></p>
      ))}
      {anyBuy && <CoupangNotice />}

      {related.length > 0 && (
        <>
          <h2 className={styles.sub}>{page.ingredients.length === 1 ? '다른 재료와 함께' : '재료 하나씩 보기'}</h2>
          <div className={styles.related}>
            {related.map((p) => (
              <Link key={p.slug} to={withPath(p.slug)}>{p.ingredients.map((i) => i.name).join(' + ')} <span>{p.dishes.length}</span></Link>
            ))}
          </div>
        </>
      )}
      <Link className={styles.allLink} to={WITH_INDEX_PATH}>다른 재료 모두 보기</Link>

      {/* 검색으로 들어온 사람이 이 재료를 냉장고에 넣고 바로 자기 재료로 찾아보게 한다 */}
      <div className={styles.actions}>
        {toAdd.length > 0
          ? <button type="button" className={styles.cta} onClick={addAll}>{toAdd.map((i) => i.name).join(', ')} 냉장고에 넣기</button>
          : <Link className={styles.cta} to="/">내 냉장고 재료로 찾기</Link>}
        {toAdd.length > 0 && <Link className={styles.plain} to="/">냉장고로 가기</Link>}
        <p role="status" className={styles.added}>{added || (toAdd.length === 0 ? `이미 냉장고에 있어요: ${names}` : '')}</p>
      </div>
    </article>
  );
}

export function WithPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <WithScreen />;
}
