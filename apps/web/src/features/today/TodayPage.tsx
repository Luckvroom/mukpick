import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { collectionPath, collections, pickDish } from '../../domain/collections';
import { planPath, weekPlans } from '../../domain/plans';
import type { CategoryId } from '../../domain/types';
import { Shape } from '../../shapes/Shape';
import { MissingBuyLinks } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import { DinnerAlert } from '../install/DinnerAlert';
import styles from './today.module.css';

/** "오늘 뭐 먹지": 냉장고를 채우지 않아도, 누르면 메뉴 하나를 뽑아 준다 */
function TodayScreen() {
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const [cat, setCat] = useState<CategoryId | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(() => pickDish(catalog, [])?.id ?? null);

  const cats = [...catalog.categories].sort((a, b) => a.sort - b.sort);
  const inCat = (id: string | null) => catalog.dishes.find((d) => d.isActive && d.id === id && (!cat || d.categoryId === cat));
  // 카탈로그가 새로 받아져 뽑아 둔 메뉴가 사라졌으면 그 자리에서 다시 고른다
  const dish = inCat(pickedId) ?? pickDish(catalog, cat ? [cat] : []);
  const choose = (next: CategoryId | null) => { setCat(next); setPickedId(pickDish(catalog, next ? [next] : [], dish?.id)?.id ?? null); };
  const again = () => setPickedId(pickDish(catalog, cat ? [cat] : [], dish?.id)?.id ?? null);

  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const have = new Set(fridge.ingredientIds);
  const hits = dish ? dish.keyIngredientIds.filter((id) => have.has(id)).length : 0;
  const catName = dish ? catalog.categories.find((c) => c.id === dish.categoryId)?.name ?? '' : '';

  return (
    <article className={styles.page}>
      <h1>오늘 뭐 먹지?</h1>
      <p className={styles.lead}>고민될 때 눌러 보세요. 메뉴 {catalog.dishes.filter((d) => d.isActive).length}개 중에서 하나를 뽑아 드려요.</p>

      <div className={styles.cats} role="group" aria-label="음식 구분">
        <button type="button" aria-pressed={cat === null} onClick={() => choose(null)}>전체</button>
        {cats.map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => choose(c.id)}>{c.name}</button>)}
      </div>

      {dish ? (
        <section className={styles.card} aria-live="polite" aria-label="뽑힌 메뉴">
          <p className={styles.cat}>{catName}</p>
          <h2>{dish.name}</h2>
          <p className={styles.kcal}><strong>약 {dish.kcalPerServing}kcal</strong> <span>1인분{dish.kcalNote ? `, ${dish.kcalNote}` : ''}</span></p>
          <ul className={styles.ingredients} aria-label="재료">
            {dish.keyIngredientIds.map((id) => {
              const i = ing.get(id);
              return i ? <li key={id} className={have.has(id) ? styles.have : undefined}><Shape kind={i.shape} color={i.color} size={26} /><span>{i.name}</span></li> : null;
            })}
          </ul>
          {have.size > 0 && <p className={styles.fridge}>냉장고에 재료 {hits}/{dish.keyIngredientIds.length}가지가 있어요.</p>}
          <MissingBuyLinks place="today" kit={dish}
            ingredients={dish.keyIngredientIds.filter((id) => !have.has(id)).map((id) => ing.get(id)).filter((i) => !!i)} />
          <div className={styles.actions}>
            <button type="button" className={styles.again} onClick={again}>다시 뽑기</button>
            <Link className={styles.open} to={`/dish/${encodeURIComponent(dish.slug)}`}>만드는 순서 보기</Link>
          </div>
        </section>
      ) : <p className={styles.lead}>이 구분에는 아직 메뉴가 없어요.</p>}

      <Link className={styles.cup} to="/cup">
        <strong>메뉴 월드컵</strong>
        <span>두 메뉴 중 더 끌리는 쪽을 골라 오늘 저녁을 정해요</span>
      </Link>

      <DinnerAlert place="today" />

      <h2 className={styles.sub}>일주일 식단</h2>
      <div className={styles.lists}>
        {weekPlans(catalog).map((p) => <Link key={p.slug} to={planPath(p.slug)}>{p.name}</Link>)}
      </div>

      <h2 className={styles.sub}>모아 보기</h2>
      <div className={styles.lists}>
        {collections(catalog).map((c) => <Link key={c.slug} to={collectionPath(c.slug)}>{c.name} <span>{c.dishes.length}</span></Link>)}
      </div>
      <p className={styles.more}><Link to="/">냉장고 재료로 찾기</Link></p>
    </article>
  );
}

export function TodayPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <TodayScreen />;
}
