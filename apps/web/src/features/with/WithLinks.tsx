import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { WITH_INDEX_PATH, withPages, withPath } from '../../domain/withPages';
import styles from './with.module.css';

const SHOWN = 8;

/** 첫 화면 아래: 메뉴가 많은 재료 몇 개와 '재료 모두 보기'. 재료별 요리 페이지로 들어가는 길 */
export function WithLinks() {
  const { catalog } = useCatalog();
  const top = withPages(catalog).filter((p) => p.ingredients.length === 1)
    .sort((a, b) => b.dishes.length - a.dishes.length || a.ingredients[0].sort - b.ingredients[0].sort)
    .slice(0, SHOWN);
  if (top.length === 0) return null;
  return (
    <section className={styles.home} aria-labelledby="with-links-title">
      <h2 id="with-links-title">재료별 요리</h2>
      <div className={styles.related}>
        {top.map((p) => <Link key={p.slug} to={withPath(p.slug)}>{p.ingredients[0].name} 요리 <span>{p.dishes.length}</span></Link>)}
        <Link to={WITH_INDEX_PATH}>재료 모두 보기</Link>
      </div>
    </section>
  );
}
