import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { champion, choose, cupEntrants, currentPair, matchNo, roundName, startCup, type Cup } from '../../domain/cup';
import type { Catalog, Dish } from '../../domain/types';
import { Shape } from '../../shapes/Shape';
import { MissingBuyLinks } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import styles from './cup.module.css';

const dishPath = (d: Dish) => `/dish/${encodeURIComponent(d.slug)}`;

function DishCard({ dish, catalog, have, onPick }: { dish: Dish; catalog: Catalog; have: Set<string>; onPick: () => void }) {
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const catName = catalog.categories.find((c) => c.id === dish.categoryId)?.name ?? '';
  const hits = dish.keyIngredientIds.filter((id) => have.has(id)).length;
  return (
    <button type="button" className={styles.card} onClick={onPick} aria-label={`${dish.name} 고르기`}>
      <span className={styles.cat}>{catName}</span>
      <span className={styles.name}>{dish.name}</span>
      <span className={styles.kcal}>약 {dish.kcalPerServing}kcal</span>
      <span className={styles.shapes} aria-hidden="true">
        {dish.keyIngredientIds.slice(0, 5).map((id) => {
          const i = ing.get(id);
          return i ? <Shape key={id} kind={i.shape} color={i.color} size={26} /> : null;
        })}
      </span>
      {have.size > 0 && <span className={styles.fit}>냉장고 재료 {hits}/{dish.keyIngredientIds.length}</span>}
    </button>
  );
}

/** 우승 메뉴를 다른 사람에게 보낸다. 휴대폰은 공유 창, 컴퓨터는 링크 복사 */
async function share(dish: Dish): Promise<string> {
  const url = `${window.location.origin}${dishPath(dish)}`;
  const text = `오늘 저녁 메뉴 월드컵 우승: ${dish.name}`;
  if (navigator.share) {
    try { await navigator.share({ title: `${dish.name} | 먹픽`, text, url }); return ''; } catch (e) {
      if ((e as Error).name === 'AbortError') return '';
    }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return '링크를 복사했어요. 원하는 곳에 붙여 넣어 보내세요.'; } catch {
    return '공유할 수 없어요. 주소창의 링크를 복사해 주세요.';
  }
}

/** 메뉴 월드컵: 메뉴 둘 중 하나를 계속 골라 오늘 메뉴를 정한다 */
function CupScreen() {
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const have = new Set(fridge.ingredientIds);
  const [cup, setCup] = useState<Cup>(() => startCup(cupEntrants(catalog, fridge.ingredientIds)));
  const [msg, setMsg] = useState('');
  const pair = currentPair(cup);
  const winner = champion(cup);
  const again = () => { setCup(startCup(cupEntrants(catalog, fridge.ingredientIds))); setMsg(''); };
  const lead = have.size > 0
    ? '냉장고 재료로 만들 수 있는 메뉴끼리 겨뤄요. 더 먹고 싶은 쪽을 눌러 주세요.'
    : '메뉴 두 개 중 더 먹고 싶은 쪽을 눌러 주세요. 냉장고에 재료를 넣으면 그 재료로 만들 수 있는 메뉴로 겨뤄요.';

  if (!pair && !winner) {
    return (
      <section className={styles.page}>
        <h1>메뉴 월드컵</h1>
        <p className={styles.lead}>겨룰 메뉴가 아직 모자라요.</p>
        <Link className={styles.plain} to="/today">오늘 뭐 먹지로 가기</Link>
      </section>
    );
  }

  if (winner) {
    return (
      <section className={styles.page}>
        <p className={styles.round}>오늘의 우승</p>
        <h1 className={styles.winnerName}>{winner.name}</h1>
        <p className={styles.lead}>1인분 약 {winner.kcalPerServing}kcal. 오늘 저녁은 이걸로 정했어요!</p>
        <MissingBuyLinks place="cup" title="이 메뉴에 없는 재료 사기" kit={winner}
          ingredients={winner.keyIngredientIds.filter((id) => !have.has(id)).map((id) => catalog.ingredients.find((i) => i.id === id)).filter((i) => !!i)} />
        <div className={styles.actions}>
          <Link className={styles.primary} to={`${dishPath(winner)}?cook=1`}>요리 모드로 바로 시작</Link>
          <Link className={styles.plain} to={dishPath(winner)}>재료와 만드는 순서 보기</Link>
          <button type="button" className={styles.plain} onClick={() => { void share(winner).then(setMsg); }}>결과 공유하기</button>
          <button type="button" className={styles.plain} onClick={again}>다시 하기</button>
        </div>
        <p role="status" className={styles.msg}>{msg}</p>
      </section>
    );
  }

  const [a, b] = pair!;
  return (
    <section className={styles.page}>
      <h1>메뉴 월드컵</h1>
      <p className={styles.lead}>{lead}</p>
      <p className={styles.round} aria-live="polite">{roundName(cup)} <span>{roundName(cup) === '결승' ? '' : matchNo(cup)}</span></p>
      <div className={styles.versus} key={`${a.id}-${b.id}`}>
        <DishCard dish={a} catalog={catalog} have={have} onPick={() => setCup((c) => choose(c, a))} />
        <span className={styles.vs} aria-hidden="true">VS</span>
        <DishCard dish={b} catalog={catalog} have={have} onPick={() => setCup((c) => choose(c, b))} />
      </div>
      <p className={styles.more}><button type="button" onClick={again}>메뉴 새로 뽑기</button></p>
    </section>
  );
}

export function CupPage() {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <CupScreen />;
}
