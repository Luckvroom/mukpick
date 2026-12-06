import { useState } from 'react';
import { useCatalog } from '../../data/catalog';
import { Shape } from '../../shapes/Shape';
import { AddIngredientForm } from './AddIngredientForm';
import styles from './fridge.module.css';
import type { FridgeApi } from './useFridge';

export function Pantry({ fridge }: { fridge: FridgeApi }) {
  const { catalog } = useCatalog();
  const groups = [...catalog.groups].sort((a, b) => a.sort - b.sort);
  const [active, setActive] = useState(groups[0]?.id ?? '');
  const tiles = catalog.ingredients.filter((i) => i.isActive && i.groupId === active).sort((a, b) => a.sort - b.sort);

  return (
    <div className={styles.pantry}>
      <h2>재료 넣기</h2>
      <AddIngredientForm fridge={fridge} onAdded={(r) => {
        if (r.kind === 'known') { const g = catalog.ingredients.find((i) => i.id === r.ingredientId)?.groupId; if (g) setActive(g); }
      }} />
      <div className={styles.groupTabs} role="tablist" aria-label="재료 종류">
        {groups.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={g.id === active} onClick={() => setActive(g.id)}>{g.name}</button>
        ))}
      </div>
      <div className={styles.tiles} role="tabpanel">
        {tiles.map((i) => (
          <button key={i.id} type="button" className={styles.tile} aria-pressed={fridge.has(i.id)}
            aria-label={`${i.name}, 100g당 ${i.kcalPer100g ?? '?'}kcal`} onClick={() => fridge.toggle(i.id, i.name)}>
            <Shape kind={i.shape} color={i.color} size={44} />
            {i.name}
            <small>{i.kcalPer100g != null ? `${i.kcalPer100g}kcal` : '정보 없음'}</small>
          </button>
        ))}
      </div>
      <p className={styles.kcalNote}>재료 아래 숫자는 100g당 칼로리예요.</p>
    </div>
  );
}
