import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALL_CATEGORIES, useUiStore } from '../../app/uiStore';
import { useCatalog } from '../../data/catalog';
import { pickRandomCategory } from '../../domain/randomCategory';
import styles from './search.module.css';

export function CategoryPicker({ fridgeCount, ingredientIds = [] }: { fridgeCount: number; ingredientIds?: string[] }) {
  const { catalog } = useCatalog();
  const { cats, random, toggleCat, toggleRandom } = useUiStore();
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const names = new Map(catalog.categories.map((c) => [c.id, c.name]));

  const search = () => {
    if (fridgeCount === 0) return setError('냉장고에 재료를 하나 이상 넣어 주세요.');
    if (!random && cats.length === 0) return setError('음식 구분을 하나 이상 골라 주세요.');
    setError('');
    navigate(random ? `/results?cats=${pickRandomCategory(catalog, ingredientIds)}&random=1` : `/results?cats=${cats.join(',')}`);
  };

  return (
    <section className={styles.search} aria-labelledby="search-title">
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
