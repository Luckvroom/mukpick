import { useEffect, useRef } from 'react';
import { useCatalog } from '../../data/catalog';
import { recipeLinks } from '../../domain/links';
import { Shape } from '../../shapes/Shape';
import { useWeek } from './useWeek';
import styles from './week.module.css';

export function WeekStrip({ now }: { now?: Date }) {
  const { catalog } = useCatalog();
  const { days, todayWeekday, reroll } = useWeek(now);
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const have = (id: string, hits: string[]) => hits.includes(id);
  const listRef = useRef<HTMLOListElement>(null);

  // 휴대폰에서 가로로 넘기는 요일표는 오늘부터 보이게 (처음 한 번)
  useEffect(() => {
    const list = listRef.current;
    const today = list?.querySelector<HTMLElement>('[data-today="true"]');
    if (list && today && list.scrollWidth > list.clientWidth) list.scrollLeft = today.offsetLeft - list.offsetLeft;
  }, []);

  return (
    <ol className={styles.weekList} ref={listRef}>
      {days.map((d) => {
        const isToday = d.weekday === todayWeekday;
        const [, m, dd] = d.date.split('-').map(Number);
        return (
          <li key={d.weekday} className={`${styles.day} ${isToday ? styles.today : ''}`} aria-label={`${d.theme.name}요일 추천`} data-today={isToday}>
            <div className={styles.dayTop}>
              <span className={styles.dayName}>{d.theme.name}</span>
              <span className={styles.dayDate}>{m}/{dd}</span>
              {isToday && <span className={styles.todayTag}>오늘</span>}
            </div>
            <p className={styles.dayTheme}>{d.theme.theme}</p>
            {d.dish ? (
              <>
                <div className={styles.miniPlate} aria-hidden="true">
                  {d.dish.keyIngredientIds.map((id) => {
                    const i = ing.get(id);
                    return i ? <span key={id} className={have(id, d.hitIds) ? '' : styles.faded}><Shape kind={i.shape} color={i.color} size={26} /></span> : null;
                  })}
                </div>
                <h3>{d.dish.name}</h3>
                <p className={styles.dayMeta}><span>약 {d.dish.kcalPerServing}kcal</span><br /><span>재료 {d.hitIds.length}/{d.hitIds.length + d.missIds.length} 있음</span></p>
                <div className={styles.dayActions}>
                  <a href={recipeLinks(d.dish.name)[0].url} target="_blank" rel="noopener noreferrer">레시피 보기</a>
                  <button type="button" onClick={() => reroll(d)} aria-label={`${d.theme.name}요일 다른 메뉴로 바꾸기`}
                    disabled={d.candidateIds.length < 2}>다른 메뉴</button>
                </div>
              </>
            ) : (
              <p className={styles.dayMeta}>이번 주 이 요일에 추천할 메뉴가 없어요</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
