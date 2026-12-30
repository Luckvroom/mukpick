import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ACCOUNT_ENABLED } from '../../app/features';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { categoryCollection, collectionPath } from '../../domain/collections';
import { recipeLinks } from '../../domain/links';
import { withPagesForDish, withParticle, withPath } from '../../domain/withPages';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice, KitBox, NextBuyBar, OneTripLink } from '../buy/BuyLink';
import { CookMode } from '../cook/CookMode';
import { VOTE_PATH } from '../../domain/poll';
import { swapPath, swapsByIngredient, swapWord } from '../../domain/swaps';
import { useFridge } from '../fridge/useFridge';
import { useFavorites } from '../favorites/useFavorites';
import { SendErrand } from '../errand/SendErrand';
import styles from './dish.module.css';

function DishScreen() {
  const { favoriteFor } = useFavorites();
  const { slug = '' } = useParams();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const dish = catalog.dishes.find((d) => d.isActive && d.slug === decodeURIComponent(slug));
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  if (!dish) {
    return (
      <section className={styles.page}>
        <h1>찾는 메뉴가 없어요</h1>
        <p>메뉴 이름이 바뀌었거나 더 이상 제공하지 않는 메뉴예요.</p>
        <Link to="/">냉장고로 가기</Link>
      </section>
    );
  }

  const have = new Set(fridge.ingredientIds);
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const catName = catalog.categories.find((c) => c.id === dish.categoryId)?.name ?? '';
  const fav = favoriteFor(dish.id);
  const more = withPagesForDish(catalog, dish);
  const allIngredientIds = [...dish.keyIngredientIds, ...dish.optionalIngredientIds];
  const kitFirst = !!dish.kitUrl && dish.keyIngredientIds.some((id) => !have.has(id));
  const list = categoryCollection(catalog, dish.categoryId);
  // 요리 모드는 주소(?cook=1)에 남겨, 휴대폰의 뒤로 가기로도 닫히고 월드컵 결과에서 바로 열 수 있게 한다
  const steps = dish.steps ?? [];
  const cooking = params.get('cook') === '1' && steps.length > 0;
  const openCook = () => navigate({ search: '?cook=1' }, { state: { cookFromDish: true } });
  const closeCook = () => {
    if ((location.state as { cookFromDish?: boolean } | null)?.cookFromDish) navigate(-1);
    else setParams({}, { replace: true });
  };

  return (
    <article className={styles.page}>
      <p className={styles.cat}>{list ? <Link to={collectionPath(list.slug)}>{catName}</Link> : catName}</p>
      <h1>{dish.name}</h1>
      <p className={styles.kcal}><strong>약 {dish.kcalPerServing}kcal</strong> <span>1인분{dish.kcalNote ? `, ${dish.kcalNote}` : ''}</span></p>

      {/* 꼭 필요한 재료가 하나라도 없으면 밀키트를 재료 목록보다 먼저: 재료를 하나씩 사는 것보다 한 번에 끝난다 */}
      {kitFirst && <KitBox dish={dish} place="dish" />}

      <h2>재료</h2>
      <ul className={styles.ingredients} aria-label="재료">
        {allIngredientIds.map((id) => {
          const i = ing.get(id);
          if (!i) return null;
          const ok = have.has(id);
          return (
            <li key={id} className={ok ? styles.have : styles.miss}>
              <Shape kind={i.shape} color={i.color} size={30} />
              <span>{ok ? i.name : `${i.name} 없음`}</span>
              {!ok && <BuyLink compact ingredient={i} place="dish" />}
            </li>
          );
        })}
      </ul>
      {(() => {
        // 없는 재료 중 대신 쓸 재료를 정리해 둔 것: 사러 가기 전에 집에 있는 걸로 바꿀 수 있는지 먼저 보여 준다
        const swaps = swapsByIngredient(catalog);
        const ways = allIngredientIds.filter((id) => !have.has(id)).map((id) => swaps.get(id)).filter((x) => !!x);
        return ways.length > 0 && (
          <p className={styles.swaps}>
            <span>없으면 바꿔 쓰기</span>
            {ways.map((x) => <Link key={x.slug} to={swapPath(x.slug)}>{swapWord(x)} 대신</Link>)}
          </p>
        );
      })()}
      <SendErrand forWhat={dish.name} ingredients={allIngredientIds.filter((id) => !have.has(id)).map((id) => ing.get(id)).filter((i) => !!i)} />
      <OneTripLink place="dish" ingredients={allIngredientIds.filter((id) => !have.has(id)).map((id) => ing.get(id)).filter((i) => !!i)} />
      {/* 재료 쿠팡 링크 아래 고지가 이미 있으면 밀키트 상자에는 다시 붙이지 않는다 */}
      {!kitFirst && <KitBox dish={dish} place="dish" notice={!allIngredientIds.some((id) => !have.has(id) && ing.get(id)?.buyUrl)} />}
      {allIngredientIds.some((id) => !have.has(id) && ing.get(id)?.buyUrl) && <CoupangNotice />}
      <NextBuyBar place="dish" ingredients={allIngredientIds.filter((id) => !have.has(id)).map((id) => ing.get(id)).filter((i) => !!i)} />

      {dish.amounts && dish.amounts.length > 0 && (
        <>
          <h2>재료 분량 <span className={styles.serving}>2인분</span></h2>
          <ul className={styles.amounts} aria-label="2인분 재료 분량">
            {dish.amounts.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </>
      )}

      {steps.length > 0 && (
        <>
          <div className={styles.stepsHead}>
            <h2>만드는 순서{dish.amounts?.length ? <> <span className={styles.serving}>2인분 기준</span></> : null}</h2>
            <button type="button" className={styles.cookBtn} onClick={openCook}>
              <svg viewBox="0 0 20 20" width="1.1em" height="1.1em" aria-hidden="true" focusable="false">
                <path d="M3 9h14v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V9Zm-1 0h16M7 3.5c0 1.2 1 1.3 1 2.5M11 3.5c0 1.2 1 1.3 1 2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              요리 모드
            </button>
          </div>
          <ol className={styles.steps}>{steps.map((s, n) => <li key={n}>{s}</li>)}</ol>
        </>
      )}
      {cooking && (
        <CookMode dish={dish} have={have} onClose={closeCook}
          ingredients={allIngredientIds.map((id) => ing.get(id)).filter((i) => !!i)} />
      )}

      <h2>레시피 보기</h2>
      <div className={styles.links}>
        {recipeLinks(dish.name).map((l) => <a key={l.provider} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}
      </div>

      {more.length > 0 && (
        <>
          <h2>같은 재료로 만드는 다른 메뉴</h2>
          <div className={styles.more}>
            {more.map((p) => <Link key={p.slug} to={withPath(p.slug)}>{p.slug}{withParticle(p.slug)} 만드는 요리 <span>{p.dishes.length}</span></Link>)}
          </div>
        </>
      )}

      <p className={styles.askVote}>
        <Link to={`${VOTE_PATH}?d=${encodeURIComponent(dish.slug)}`}>뭐 먹을지 고민돼요? 이 메뉴로 같이 고르기 투표 만들기</Link>
      </p>

      {ACCOUNT_ENABLED && (
        <div className={styles.actions}>
          <button type="button" aria-pressed={fav.isFavorite} onClick={fav.onToggleFavorite}>
            <Shape kind="heart" color={fav.isFavorite ? '#E63946' : '#FFFFFF'} size={22} />{fav.isFavorite ? '저장됨' : '저장'}
          </button>
        </div>
      )}
    </article>
  );
}

export function DishPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <DishScreen />;
}
