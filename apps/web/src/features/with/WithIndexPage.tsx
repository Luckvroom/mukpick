import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { withIndex, withPath } from '../../domain/withPages';
import { Shape } from '../../shapes/Shape';
import styles from './with.module.css';

/** 재료 모아보기(/with): 재료를 누르면 그 재료로 만드는 요리 페이지로 간다. 검색으로 들어온 사람의 출발점 */
function WithIndexScreen() {
  const { catalog } = useCatalog();
  const groups = withIndex(catalog);
  const total = groups.reduce((n, g) => n + g.pages.length, 0);
  return (
    <article className={styles.page}>
      <h1>재료별 요리 모아보기</h1>
      <p className={styles.lead}>재료 {total}가지 중 하나를 누르면, 그 재료로 만들 수 있는 요리와 더 필요한 재료를 볼 수 있어요.</p>
      {groups.map(({ group, pages }) => (
        <section key={group.id} aria-labelledby={`with-group-${group.id}`}>
          <h2 id={`with-group-${group.id}`} className={styles.sub}>{group.name}</h2>
          <div className={styles.related}>
            {pages.map((p) => {
              const i = p.ingredients[0];
              return (
                <Link key={p.slug} className={styles.indexItem} to={withPath(p.slug)}>
                  <Shape kind={i.shape} color={i.color} size={20} />{i.name} <span>{p.dishes.length}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      <div className={styles.actions}>
        <Link className={styles.cta} to="/">내 냉장고 재료로 찾기</Link>
      </div>
    </article>
  );
}

export function WithIndexPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <WithIndexScreen />;
}
