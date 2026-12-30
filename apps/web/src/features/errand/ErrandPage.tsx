import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { parseErrand } from '../../domain/errand';
import { BuyLink, CoupangNotice, OneTripLink } from '../buy/BuyLink';
import { Shape } from '../../shapes/Shape';
import styles from './errand.module.css';

const KEY = 'errand.done';
/** 체크한 재료는 이 기기에만, 목록(주소)마다 따로. 오래된 목록은 최근 10개만 남긴다 */
function readDone(list: string): string[] {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string[]>;
    return Array.isArray(all[list]) ? all[list] : [];
  } catch { return []; }
}
function writeDone(list: string, ids: string[]) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string[]>;
    delete all[list];
    const kept = Object.entries(all).slice(-9);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...kept, [list, ids]])));
  } catch { /* 저장 못 하면 체크가 이 화면에서만 남을 뿐 */ }
}

/** 장보기 부탁(/errand?i=…): 받은 목록을 재료마다 쿠팡 링크와 체크 칸으로 보여 준다 */
export function ErrandPage() {
  const [params] = useSearchParams();
  const { catalog } = useCatalog();
  const errand = useMemo(() => parseErrand(catalog, params), [catalog, params]);
  const list = errand.items.map((i) => i.id).join(',');
  const [done, setDone] = useState<string[]>(() => readDone(list));
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    writeDone(list, next);
  };

  if (errand.items.length === 0) {
    return (
      <article className={styles.page}>
        <h1>장보기 목록이 비어 있어요</h1>
        <p className={styles.lead}>주소가 잘렸거나 먹픽에 없는 재료예요. 보낸 사람에게 다시 보내 달라고 해 주세요.</p>
        <Link className={styles.home} to="/">먹픽에서 메뉴 찾기</Link>
      </article>
    );
  }
  const left = errand.items.filter((i) => !done.includes(i.id));
  const anyLink = errand.items.some((i) => i.buyUrl);
  return (
    <article className={styles.page}>
      <p className={styles.kicker}>장보기 부탁</p>
      <h1>{errand.forWhat ? `${errand.forWhat} 장보기` : '장보기 목록'}</h1>
      <p className={styles.lead}>
        {left.length === 0 ? '다 담았어요! 수고했어요.' : `재료 ${errand.items.length}가지 중 ${left.length}가지 남았어요. 담은 재료는 눌러서 체크해 두세요.`}
      </p>

      <OneTripLink place="errand" what="남은 재료" ingredients={left} />
      <ul className={styles.items} aria-label="장보기 목록">
        {errand.items.map((i) => {
          const ok = done.includes(i.id);
          return (
            <li key={i.id} className={ok ? styles.done : undefined}>
              <label>
                <input type="checkbox" checked={ok} onChange={() => toggle(i.id)} />
                <Shape kind={i.shape} color={i.color} size={26} />
                <span>{i.name}</span>
              </label>
              {!ok && <BuyLink compact ingredient={i} place="errand" />}
            </li>
          );
        })}
      </ul>
      {anyLink && <CoupangNotice />}

      <section className={styles.more} aria-label="먹픽 소개">
        <h2>냉장고에 있는 재료로 뭐 해 먹지?</h2>
        <p>먹픽은 냉장고 재료를 누르면 지금 만들 수 있는 메뉴를 찾아 줘요. 로그인 없이 바로 써요.</p>
        <Link className={styles.home} to="/">내 냉장고로 메뉴 찾기</Link>
      </section>
    </article>
  );
}
