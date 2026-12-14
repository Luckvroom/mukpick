import { Link, useParams } from 'react-router-dom';
import { ACCOUNT_ENABLED } from '../../app/features';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { categoryCollection, collectionPath } from '../../domain/collections';
import { recipeLinks } from '../../domain/links';
import { withPagesForDish, withParticle, withPath } from '../../domain/withPages';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import { useFavorites } from '../favorites/useFavorites';
import styles from './dish.module.css';

function DishScreen() {
  const { favoriteFor } = useFavorites();
  const { slug = '' } = useParams();
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const dish = catalog.dishes.find((d) => d.isActive && d.slug === decodeURIComponent(slug));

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
  const list = categoryCollection(catalog, dish.categoryId);

  return (
    <article className={styles.page}>
      <p className={styles.cat}>{list ? <Link to={collectionPath(list.slug)}>{catName}</Link> : catName}</p>
      <h1>{dish.name}</h1>
      <p className={styles.kcal}><strong>약 {dish.kcalPerServing}kcal</strong> <span>1인분{dish.kcalNote ? `, ${dish.kcalNote}` : ''}</span></p>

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
              {!ok && i.buyUrl && <BuyLink compact url={i.buyUrl} ingredientName={i.name} />}
            </li>
          );
        })}
      </ul>
      {allIngredientIds.some((id) => !have.has(id) && ing.get(id)?.buyUrl) && <CoupangNotice />}

      {dish.steps && dish.steps.length > 0 && (
        <>
          <h2>만드는 순서</h2>
          <ol className={styles.steps}>{dish.steps.map((s, n) => <li key={n}>{s}</li>)}</ol>
        </>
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
