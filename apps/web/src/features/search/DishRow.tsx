import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { recipeLinks } from '../../domain/links';
import type { DishMatch } from '../../domain/match';
import { Shape } from '../../shapes/Shape';
import { BuyLink } from '../buy/BuyLink';
import styles from './search.module.css';

export interface FavoriteProps { isFavorite: boolean; onToggleFavorite(): void }

export function DishRow({ m, favorite }: { m: DishMatch; favorite?: FavoriteProps }) {
  const { catalog } = useCatalog();
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const catName = catalog.categories.find((c) => c.id === m.dish.categoryId)?.name ?? '';
  const total = m.hitIds.length + m.missIds.length;
  const pct = Math.round(m.ratio * 100);
  const nameOf = (id: string) => ing.get(id)?.name ?? '';
  const detail = `/dish/${encodeURIComponent(m.dish.slug)}`;

  return (
    <li className={styles.dish} aria-label={`${m.dish.name} 메뉴`}>
      <div className={styles.plate} aria-hidden="true">
        {m.hitIds.slice(0, 6).map((id) => { const i = ing.get(id); return i ? <Shape key={id} kind={i.shape} color={i.color} size={34} /> : null; })}
      </div>
      <div className={styles.dishMain}>
        <h3>
          <Link to={detail}>{m.dish.name}</Link>
          <span className={styles.kcal}>약 {m.dish.kcalPerServing}kcal</span>
        </h3>
        <div className={styles.meta}>
          <span className={styles.dishCat}>{catName}, 1인분 기준</span>
          <Link className={styles.detail} to={detail} aria-label={`${m.dish.name} 자세히 보기`}>
            레시피·칼로리 자세히
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </Link>
        </div>
        {m.missIds.length === 0
          ? <p className={`${styles.verdict} ${styles.ready}`}>지금 있는 재료로 만들 수 있어요</p>
          : <p className={styles.verdict}>{m.missIds.length}가지만 더 있으면 돼요</p>}
        <ul className={styles.need} aria-label="필요한 재료">
          {m.hitIds.map((id) => <li key={id} className={styles.have}>{nameOf(id)}</li>)}
          {m.missIds.map((id) => {
            const url = ing.get(id)?.buyUrl;
            return (
              <li key={id} className={styles.miss}>
                {nameOf(id)} 없음
                {url && <BuyLink compact url={url} ingredientName={nameOf(id)} />}
              </li>
            );
          })}
        </ul>
      </div>
      <div className={styles.dishSide}>
        <div className={styles.meter} role="img" aria-label={`재료 ${pct}% 준비됨`}><i style={{ width: `${pct}%` }} /></div>
        <div className={styles.meterLabel}>재료 {m.hitIds.length}/{total} 준비</div>
        <div className={styles.links}>
          {recipeLinks(m.dish.name).map((l) => (
            <a key={l.provider} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.label}>
              <span className={styles.linkLong}>{l.label}</span><span className={styles.linkShort} aria-hidden="true">{l.short}</span>
            </a>
          ))}
        </div>
        {favorite && (
          <button type="button" className={styles.fav} aria-pressed={favorite.isFavorite} onClick={favorite.onToggleFavorite}
            aria-label={`${m.dish.name} 즐겨찾기`}>
            <Shape kind="heart" color={favorite.isFavorite ? '#E63946' : '#FFFFFF'} size={22} />
            {favorite.isFavorite ? '저장됨' : '저장'}
          </button>
        )}
      </div>
    </li>
  );
}
