import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { collectionPath, collections, findCollection } from '../../domain/collections';
import { CoupangNotice, KitLink } from '../buy/BuyLink';
import styles from './list.module.css';

/** 메뉴 모음: 음식 구분, 상황(비 오는 날·술안주 …), 칼로리, 재료 수, 밥·면·국 */
export function ListPage() {
  const { slug = '' } = useParams();
  const { catalog } = useCatalog();
  const page = findCollection(catalog, decodeURIComponent(slug));

  if (!page) {
    return (
      <section className={styles.page}>
        <h1>찾는 모음이 없어요</h1>
        <p>주소가 바뀌었거나 이 조건에 맞는 메뉴가 아직 없어요.</p>
        <Link className={styles.cta} to="/today">오늘 뭐 먹지?</Link>
      </section>
    );
  }

  const nameOf = new Map(catalog.ingredients.map((i) => [i.id, i.name]));
  const catName = (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? '';
  const others = collections(catalog).filter((c) => c.slug !== page.slug);

  return (
    <article className={styles.page}>
      <h1>{page.title}</h1>
      <p className={styles.lead}>{page.lead}</p>

      <ol className={styles.dishes} aria-label="메뉴">
        {page.dishes.map((d) => (
          <li key={d.id}>
            <h2>
              <Link to={`/dish/${encodeURIComponent(d.slug)}`}>{d.name}</Link>
              <span className={styles.kcal}>약 {d.kcalPerServing}kcal</span>
            </h2>
            <p className={styles.meta}>{catName(d.categoryId)}, 1인분 기준</p>
            <p className={styles.need}>재료: {d.keyIngredientIds.map((id) => nameOf.get(id)).filter(Boolean).join(', ')}</p>
            <KitLink dish={d} place="list" label="밀키트 사기" className={styles.kit} />
          </li>
        ))}
      </ol>
      {page.dishes.some((d) => d.kitUrl) && <CoupangNotice />}

      <h2 className={styles.sub}>다른 모음</h2>
      <div className={styles.related}>
        {others.map((c) => <Link key={c.slug} to={collectionPath(c.slug)}>{c.name} <span>{c.dishes.length}</span></Link>)}
      </div>

      <div className={styles.actions}>
        <Link className={styles.cta} to="/today">오늘 뭐 먹지?</Link>
        <Link className={styles.plain} to="/">냉장고 재료로 찾기</Link>
      </div>
    </article>
  );
}
