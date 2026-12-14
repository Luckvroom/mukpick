import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ACCOUNT_ENABLED } from '../../app/features';
import { parseCats } from '../../app/uiStore';
import { useCatalog } from '../../data/catalog';
import { PAGE_SIZE } from '../../data/search';
import { useSession } from '../../data/session';
import { matchDishes, type DishMatch } from '../../domain/match';
import { newSeed, parseSeed, randomDishes } from '../../domain/randomDishes';
import type { CategoryId } from '../../domain/types';
import { useFridge } from '../fridge/useFridge';
import { useFavorites } from '../favorites/useFavorites';
import { CoupangNotice } from '../buy/BuyLink';
import { DishRow } from './DishRow';
import styles from './search.module.css';
import { useSearch } from './useSearch';

function ResultsView({ summary, action, notice, empty, items, left, loadingMore, onMore }: {
  summary: string; action?: ReactNode; notice?: string; empty: string;
  items: DishMatch[]; left: number; loadingMore?: boolean; onMore(): void;
}) {
  const { favoriteFor } = useFavorites();
  const { catalog } = useCatalog();
  // 쿠팡 링크가 하나라도 보이면 목록 아래에 파트너스 고지를 한 번 붙인다
  const buyable = new Set(catalog.ingredients.filter((i) => i.buyUrl).map((i) => i.id));
  const showsBuyLink = items.some((m) => m.missIds.some((id) => buyable.has(id)));
  return (
    <section className={styles.results} aria-labelledby="results-title">
      <div className={styles.resultsHead}>
        <h2 id="results-title">찾은 메뉴</h2>
        <p>{summary}</p>
        <div className={styles.headActions}>
          <Link className={styles.backBtn} to="/">재료 다시 고르기</Link>
          {action}
        </div>
      </div>
      {notice && <p role="status" className={styles.offline}>{notice}</p>}
      {items.length === 0
        ? <p className={styles.noResult}>{empty}</p>
        : <ol className={styles.dishList}>{items.map((m) => <DishRow key={m.dish.id} m={m} favorite={ACCOUNT_ENABLED ? favoriteFor(m.dish.id) : undefined} />)}</ol>}
      {showsBuyLink && <CoupangNotice />}
      {left > 0 && (
        <button className={styles.moreBtn} type="button" disabled={loadingMore} onClick={onMore}>
          메뉴 {Math.min(left, PAGE_SIZE)}개 더 보기
        </button>
      )}
    </section>
  );
}

function Results({ ids, cats }: { ids: string[]; cats: CategoryId[] }) {
  const { catalog } = useCatalog();
  const q = useSearch(ids, cats);
  const items = q.data.pages.flatMap((p) => p.items);
  const total = q.data.pages[0]?.total ?? 0;
  const catNames = catalog.categories.filter((c) => cats.includes(c.id)).map((c) => c.name).join(', ');
  // 바로 만들 수 있는 수는 기기에서 센다(서버는 페이지만 돌려준다)
  const ready = useMemo(() => matchDishes(catalog, ids, cats).filter((m) => m.missIds.length === 0).length, [catalog, ids, cats]);

  return (
    <ResultsView
      summary={total ? `${catNames}에서 ${total}개, 지금 바로 만들 수 있는 메뉴 ${ready}개` : catNames}
      notice={q.data.pages[0]?.source === 'device' ? '인터넷 연결이 없어 이 기기에서 찾았어요.' : undefined}
      empty={`넣은 재료로 만들 수 있는 ${catNames} 메뉴를 찾지 못했어요. 구분을 더 고르거나 재료를 더 넣어 보세요.`}
      items={items}
      left={q.hasNextPage ? total - items.length : 0}
      loadingMore={q.isFetchingNextPage}
      onMore={() => q.fetchNextPage()}
    />
  );
}

/** 랜덤: 음식 구분 없이 전체 메뉴에서, 냉장고 재료가 들어가는 메뉴를 무작위 순서로 보여 준다(기기에서 계산) */
function RandomResults({ ids, seed }: { ids: string[]; seed: number }) {
  const navigate = useNavigate();
  const { catalog } = useCatalog();
  const all = useMemo(() => randomDishes(catalog, ids, seed), [catalog, ids, seed]);
  const ready = useMemo(() => all.filter((m) => m.missIds.length === 0).length, [all]);
  const [shown, setShown] = useState(PAGE_SIZE);

  return (
    <ResultsView
      summary={all.length ? `전체 음식에서 랜덤으로 뽑았어요. ${all.length}개, 지금 바로 만들 수 있는 메뉴 ${ready}개` : '전체 음식에서 랜덤으로 뽑았어요.'}
      action={all.length > 1 && (
        <button className={styles.redrawBtn} type="button" onClick={() => navigate(`/results?random=${newSeed(seed)}`, { replace: true })}>
          다시 뽑기
        </button>
      )}
      empty="넣은 재료로 만들 수 있는 메뉴를 찾지 못했어요. 재료를 더 넣어 보세요."
      items={all.slice(0, shown)}
      left={all.length - Math.min(shown, all.length)}
      onMore={() => setShown((n) => n + PAGE_SIZE)}
    />
  );
}

function ResultsScreen() {
  const [params] = useSearchParams();
  const cats = parseCats(params.get('cats'));
  const seed = parseSeed(params.get('random'));
  const fridge = useFridge();
  if (fridge.ingredientIds.length === 0 || (seed === null && cats.length === 0)) {
    return (
      <section className={styles.results}>
        <p className={styles.noResult}>{fridge.ingredientIds.length === 0 ? '냉장고에 재료를 하나 이상 넣어 주세요.' : '음식 구분을 하나 이상 골라 주세요.'}</p>
        <Link to="/">냉장고로 가기</Link>
      </section>
    );
  }
  // 다시 뽑으면(씨앗이 바뀌면) 더 보기로 늘린 개수를 처음으로 되돌린다
  return seed === null ? <Results ids={fridge.ingredientIds} cats={cats} /> : <RandomResults key={seed} ids={fridge.ingredientIds} seed={seed} />;
}

export function ResultsPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <ResultsScreen />;
}
