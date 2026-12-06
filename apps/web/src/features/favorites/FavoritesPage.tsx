import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { ratioOf } from '../../domain/match';
import { useFridge } from '../fridge/useFridge';
import { DishRow } from '../search/DishRow';
import styles from '../search/search.module.css';
import { useFavorites } from './useFavorites';

function Saved() {
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const fav = useFavorites();
  const rows = useMemo(() => {
    const have = new Set(fridge.ingredientIds);
    const byId = new Map(catalog.dishes.map((d) => [d.id, d]));
    // 최근에 저장한 것부터
    return [...fav.order].reverse().map((id) => byId.get(id)).filter((d) => d?.isActive)
      .map((d) => ({ dish: d!, ...ratioOf(catalog, d!, have) }));
  }, [catalog, fridge.ingredientIds, fav.order]);

  if (!fav.signedIn) {
    return (
      <>
        <p className={styles.noResult}>로그인하면 마음에 드는 메뉴를 저장해 두고 휴대폰과 PC에서 함께 볼 수 있어요.</p>
        <Link to="/login?next=%2Ffavorites">로그인하기</Link>
      </>
    );
  }
  if (!rows.length) return <p className={styles.noResult}>아직 저장한 메뉴가 없어요. 검색 결과에서 하트를 눌러 저장해 보세요.</p>;
  return <ol className={styles.dishList}>{rows.map((m) => <DishRow key={m.dish.id} m={m} favorite={fav.favoriteFor(m.dish.id)} />)}</ol>;
}

export function FavoritesPage() {
  const { loading } = useSession();
  return (
    <section className={styles.results} aria-labelledby="fav-title">
      <div className={styles.resultsHead}><h2 id="fav-title">저장한 메뉴</h2></div>
      {loading ? <p>불러오는 중</p> : <Saved />}
    </section>
  );
}
