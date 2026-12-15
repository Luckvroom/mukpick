import { useCatalog } from '../../data/catalog';
import { CUSTOM_GROUP } from '../../domain/fridge';
import { Shape } from '../../shapes/Shape';
import styles from './fridge.module.css';
import type { FridgeApi } from './useFridge';

export function Fridge({ fridge }: { fridge: FridgeApi }) {
  const { catalog } = useCatalog();
  const shelves = [...catalog.groups].sort((a, b) => a.sort - b.sort).map((g) => ({ id: g.id, name: g.name }));
  if (fridge.display.some((d) => d.groupId === CUSTOM_GROUP)) shelves.push({ id: CUSTOM_GROUP, name: '직접 넣은 재료' });

  return (
    <div className={styles.fridgeWrap}>
      <div className={`${styles.fridge} ${fridge.display.length === 0 ? styles.fridgeEmpty : ''}`}>
        <div className={styles.fridgeHead}>
          <h1>내 냉장고</h1>
          <span className={styles.count} aria-live="polite">{fridge.display.length}가지</span>
          {fridge.display.length > 0 && (
            <button className={styles.textBtn} type="button" onClick={fridge.clear}>비우기</button>
          )}
        </div>
        <div className={styles.shelves}>
          {shelves.map((s) => {
            const items = fridge.display.filter((d) => d.groupId === s.id);
            return (
              <section key={s.id} className={`${styles.shelf} ${items.length === 0 ? styles.shelfIsEmpty : ''}`} aria-label={s.name}>
                <div className={styles.shelfName}>{s.name}</div>
                <div className={styles.shelfItems}>
                  {items.length === 0 && <span className={styles.shelfEmpty}>비어 있음</span>}
                  {items.map((d) => (
                    <button key={d.key} type="button"
                      className={`${styles.item} ${d.key === fridge.lastAdded ? styles.pop : ''}`}
                      aria-label={`${d.name} 빼기`}
                      title={`${d.name}: ${d.kcalPer100g != null ? `100g당 약 ${d.kcalPer100g}kcal, ` : ''}눌러서 빼기`}
                      onClick={() => fridge.removeByDisplayKey(d.key)}>
                      <Shape kind={d.shape} color={d.color} />
                      <span>{d.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        {fridge.display.length === 0 && (
          <p className={styles.emptyNote}>재료를 눌러 냉장고에 넣어 주세요.<br />넣은 재료를 다시 누르면 빠집니다.</p>
        )}
      </div>
      <div className={styles.feet} aria-hidden="true"><span /><span /></div>
    </div>
  );
}
