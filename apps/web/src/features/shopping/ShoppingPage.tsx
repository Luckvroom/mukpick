import { Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { useSession } from '../../data/session';
import { dayName, shoppingList, shoppingText } from '../../domain/shopping';
import { kstWeekStart } from '../../domain/week';
import { Shape } from '../../shapes/Shape';
import { BuyLink, CoupangNotice, NextBuyBar } from '../buy/BuyLink';
import { ShopMore } from '../buy/ShopMore';
import { useWeek } from '../week/useWeek';
import { SendErrand } from '../errand/SendErrand';
import styles from './shopping.module.css';

// '샀어요' 표시는 이 기기에만, 주마다 따로 둔다(다음 주가 되면 새 목록)
const boughtKey = (weekStart: string) => `shopping.bought.${weekStart}`;
function readBought(weekStart: string): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(boughtKey(weekStart)) ?? '[]') as string[]); } catch { return new Set(); }
}
function writeBought(weekStart: string, ids: Set<string>) {
  try { localStorage.setItem(boughtKey(weekStart), JSON.stringify([...ids])); } catch { /* 저장 못 해도 화면에서는 표시된다 */ }
}

function ShoppingList({ now }: { now?: Date }) {
  const { catalog } = useCatalog();
  const { days, todayWeekday } = useWeek(now);
  const weekStart = kstWeekStart(now ?? new Date());
  const [bought, setBought] = useState(() => readBought(weekStart));
  const [msg, setMsg] = useState('');
  const from = Math.max(0, days.findIndex((d) => d.weekday === todayWeekday));
  const items = shoppingList(catalog, days, from);
  const left = items.filter((x) => !bought.has(x.ingredient.id));
  const done = items.filter((x) => bought.has(x.ingredient.id));
  const anyLink = left.some((x) => x.ingredient.buyUrl);

  const toggle = (id: string) => setBought((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    writeBought(weekStart, next);
    return next;
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shoppingText(left, `${window.location.origin}/shopping`));
      setMsg('목록을 복사했어요. 카톡이나 메모에 붙여 넣으세요.');
    } catch { setMsg('복사할 수 없어요. 화면을 길게 눌러 직접 복사해 주세요.'); }
  };

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <p><strong>살 재료가 없어요!</strong> 이번 주 식단은 지금 냉장고 재료로 다 만들 수 있어요.</p>
        <Link className={styles.plain} to="/week">이번 주 식단 보기</Link>
      </div>
    );
  }

  const row = (x: (typeof items)[number], isDone: boolean) => (
    <li key={x.ingredient.id} className={isDone ? styles.done : undefined}>
      <button type="button" className={styles.check} aria-pressed={isDone} onClick={() => toggle(x.ingredient.id)}
        aria-label={`${x.ingredient.name} ${isDone ? '안 샀어요로 되돌리기' : '샀어요'}`}>
        <span aria-hidden="true" />
      </button>
      <Shape kind={x.ingredient.shape} color={x.ingredient.color} size={34} />
      <div className={styles.what}>
        <strong>{x.ingredient.name}</strong>
        <span>{x.uses.map((u) => `${dayName(u.day.weekday)} ${u.dish.name}`).join(' · ')}</span>
      </div>
      {!isDone && <BuyLink compact ingredient={x.ingredient} place="shopping" />}
    </li>
  );

  return (
    <>
      <p className={styles.count} aria-live="polite">
        살 재료 <strong>{left.length}</strong>가지{done.length > 0 && <> · 산 재료 {done.length}가지</>}
      </p>
      <SendErrand forWhat="이번 주 식단" ingredients={left.map((x) => x.ingredient)} />
      <ul className={styles.list} aria-label="살 재료">{left.map((x) => row(x, false))}</ul>
      <ShopMore notice={!anyLink} />
      {anyLink && <CoupangNotice />}
      <NextBuyBar place="shopping" ingredients={left.map((x) => x.ingredient)} />
      {done.length > 0 && (
        <>
          <h2 className={styles.sub}>샀어요</h2>
          <ul className={styles.list} aria-label="산 재료">{done.map((x) => row(x, true))}</ul>
        </>
      )}
      <div className={styles.actions}>
        {left.length > 0 && <button type="button" className={styles.primary} onClick={() => { void copy(); }}>목록 복사하기</button>}
        <Link className={styles.plain} to="/week">이번 주 식단 보기</Link>
      </div>
      <p role="status" className={styles.msg}>{msg}</p>
    </>
  );
}

/** 이번 주 장보기: 오늘부터 일요일까지 식단에 필요한데 냉장고에 없는 재료 */
export function ShoppingPage({ now }: { now?: Date }) {
  const { loading } = useSession();
  return (
    <article className={styles.page}>
      <h1>이번 주 장보기</h1>
      <p className={styles.lead}>오늘부터 일요일까지 식단에 필요한데 냉장고에 없는 재료예요. 산 재료는 눌러서 표시해요.</p>
      {loading ? <p>불러오는 중</p> : <Suspense fallback={<p>불러오는 중</p>}><ShoppingList now={now} /></Suspense>}
    </article>
  );
}
