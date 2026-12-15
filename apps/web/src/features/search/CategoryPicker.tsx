import { useState } from 'react';
import { ALL_CATEGORIES, useUiStore } from '../../app/uiStore';
import { useCatalog } from '../../data/catalog';
import { SEARCH_SECTION_ID } from './QuickSearch';
import styles from './search.module.css';
import { useMenuSearch } from './useMenuSearch';

export function CategoryPicker({ fridgeCount }: { fridgeCount: number }) {
  const { catalog } = useCatalog();
  const { cats, random, toggleCat, toggleRandom } = useUiStore();
  const [error, setError] = useState('');
  const find = useMenuSearch();
  const names = new Map(catalog.categories.map((c) => [c.id, c.name]));

  const search = () => setError(find(fridgeCount));

  return (
    <section id={SEARCH_SECTION_ID} className={styles.search} aria-labelledby="search-title">
      <h2 id="search-title">어떤 음식이 당기세요?</h2>
      <div className={styles.cats} role="group" aria-label="음식 구분">
        {ALL_CATEGORIES.map((id) => (
          <button key={id} type="button" className={styles.cat} aria-pressed={!random && cats.includes(id)} onClick={() => toggleCat(id)}>{names.get(id) ?? id}</button>
        ))}
        <button type="button" className={`${styles.cat} ${styles.catRandom}`} aria-pressed={random} onClick={toggleRandom}>랜덤</button>
      </div>
      <button className={styles.searchBtn} type="button" onClick={search}>메뉴 찾기</button>
      {error && <p className={styles.searchMsg} role="alert">{error}</p>}
    </section>
  );
}
