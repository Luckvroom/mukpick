import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ACCOUNT_ENABLED } from '../../app/features';
import { parseCats } from '../../app/uiStore';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { matchDishes } from '../../domain/match';
import { pickRandomCategory } from '../../domain/randomCategory';
import type { CategoryId } from '../../domain/types';
import { useFridge } from '../fridge/useFridge';
import { useFavorites } from '../favorites/useFavorites';
import { DishRow } from './DishRow';
import styles from './search.module.css';
import { useSearch } from './useSearch';

/** 받침이 있으면 '이', 없으면 '가' (한글이 아니면 '이') */
const subjectParticle = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 === 0 ? '가' : '이';
};

function Results({ ids, cats, random }: { ids: string[]; cats: CategoryId[]; random: boolean }) {
  const navigate = useNavigate();
  const { favoriteFor } = useFavorites();
  const { catalog } = useCatalog();
  const q = useSearch(ids, cats);
  const items = q.data.pages.flatMap((p) => p.items);
  const total = q.data.pages[0]?.total ?? 0;
  const catNames = catalog.categories.filter((c) => cats.includes(c.id)).map((c) => c.name).join(', ');
  // 바로 만들 수 있는 수는 기기에서 센다(서버는 페이지만 돌려준다)
  const ready = useMemo(() => matchDishes(catalog, ids, cats).filter((m) => m.missIds.length === 0).length, [catalog, ids, cats]);
  const left = total - items.length;
  const offline = q.data.pages[0]?.source === 'device';

  return (
    <section className={styles.results} aria-labelledby="results-title">
      <div className={styles.resultsHead}>
        <h2 id="results-title">찾은 메뉴</h2>
        <p>{random
          ? `랜덤으로 ${catNames}${subjectParticle(catNames)} 나왔어요.${total ? ` ${total}개, 지금 바로 만들 수 있는 메뉴 ${ready}개` : ''}`
          : total ? `${catNames}에서 ${total}개, 지금 바로 만들 수 있는 메뉴 ${ready}개` : catNames}</p>
        <div className={styles.headActions}>
          <Link className={styles.backBtn} to="/">재료 다시 고르기</Link>
          {random && (
            <button className={styles.redrawBtn} type="button"
              onClick={() => navigate(`/results?cats=${pickRandomCategory(catalog, ids, cats[0])}&random=1`, { replace: true })}>
              다른 구분 뽑기
            </button>
          )}
        </div>
      </div>
      {offline && <p role="status" className={styles.offline}>인터넷 연결이 없어 이 기기에서 찾았어요.</p>}
      {total === 0
        ? <p className={styles.noResult}>넣은 재료로 만들 수 있는 {catNames} 메뉴를 찾지 못했어요. 구분을 더 고르거나 재료를 더 넣어 보세요.</p>
        : <ol className={styles.dishList}>{items.map((m) => <DishRow key={m.dish.id} m={m} favorite={ACCOUNT_ENABLED ? favoriteFor(m.dish.id) : undefined} />)}</ol>}
      {q.hasNextPage && (
        <button className={styles.moreBtn} type="button" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          메뉴 {Math.min(left, 8)}개 더 보기
        </button>
      )}
    </section>
  );
}

function ResultsScreen() {
  const [params] = useSearchParams();
  const cats = parseCats(params.get('cats'));
  const fridge = useFridge();
  if (fridge.ingredientIds.length === 0 || cats.length === 0) {
    return (
      <section className={styles.results}>
        <p className={styles.noResult}>{cats.length === 0 ? '음식 구분을 하나 이상 골라 주세요.' : '냉장고에 재료를 하나 이상 넣어 주세요.'}</p>
        <Link to="/">냉장고로 가기</Link>
      </section>
    );
  }
  return <Results ids={fridge.ingredientIds} cats={cats} random={params.get('random') === '1' && cats.length === 1} />;
}

export function ResultsPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <ResultsScreen />;
}
