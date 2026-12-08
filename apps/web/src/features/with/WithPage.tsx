import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { findWithPage, relatedWithPages, withPath, withTitle } from '../../domain/withPages';
import { Shape } from '../../shapes/Shape';
import styles from './with.module.css';

/** 재료별 페이지: 그 재료가 들어가는 메뉴 모음. 검색으로 들어온 사람이 처음 보는 화면이다 */
export function WithPage() {
  const { slug = '' } = useParams();
  const { catalog } = useCatalog();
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

  return (
    <article className={styles.page}>
      <div className={styles.shapes} aria-hidden="true">
        {page.ingredients.map((i) => <Shape key={i.id} kind={i.shape} color={i.color} size={44} />)}
      </div>
      <h1>{withTitle(page)}</h1>
      <p className={styles.lead}>더 필요한 재료와 1인분 칼로리를 함께 정리했어요. 메뉴를 누르면 만드는 순서를 볼 수 있어요.</p>

      <ol className={styles.dishes} aria-label="메뉴">
        {page.dishes.map((d) => {
          const others = d.keyIngredientIds.filter((id) => !own.has(id)).map((id) => ing.get(id)?.name).filter(Boolean);
          return (
            <li key={d.id}>
              <h2>
                <Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link>
                <span className={styles.kcal}>약 {d.kcalPerServing}kcal</span>
              </h2>
              <p className={styles.meta}>{catName(d.categoryId)}, 1인분 기준</p>
              <p className={styles.need}>{others.length ? `더 필요한 재료: ${others.join(', ')}` : '다른 재료 없이 만들 수 있어요'}</p>
            </li>
          );
        })}
      </ol>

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

      <Link className={styles.cta} to="/">내 냉장고 재료로 찾기</Link>
    </article>
  );
}
