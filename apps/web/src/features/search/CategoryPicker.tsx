import { useState } from 'react';
import { ALL_CATEGORIES, useUiStore } from '../../app/uiStore';
import { useCatalog } from '../../data/catalog';
import { SituationPicker } from '../situation/SituationPicker';
import { SEARCH_SECTION_ID } from './QuickSearch';
import styles from './search.module.css';
import { useMenuSearch } from './useMenuSearch';

/** 첫 화면의 메뉴 고르기 카드: 위는 음식 구분으로 찾기, 아래는 상황 버튼으로 바로 보기 */
export function CategoryPicker({ fridgeCount, now }: { fridgeCount: number; now?: Date }) {
  const { catalog } = useCatalog();
  const { cats, random, toggleCat, toggleRandom } = useUiStore();
  const [error, setError] = useState('');
  const find = useMenuSearch();
  const names = new Map(catalog.categories.map((c) => [c.id, c.name]));

  const search = () => setError(find(fridgeCount));

  return (
    <section className={styles.finder} aria-labelledby="search-title">
      {/* 휴대폰 아래 고정 버튼은 이 줄이 보일 때 숨고, 구분을 안 골랐을 때 이 줄로 데려온다 */}
      <div id={SEARCH_SECTION_ID} className={styles.search}>
        <h2 id="search-title">어떤 음식이 당기세요?</h2>
        <div className={styles.cats} role="group" aria-label="음식 구분">
          {ALL_CATEGORIES.map((id) => (
            <button key={id} type="button" className={styles.cat} aria-pressed={!random && cats.includes(id)} onClick={() => toggleCat(id)}>{names.get(id) ?? id}</button>
          ))}
          <button type="button" className={`${styles.cat} ${styles.catRandom}`} aria-pressed={random} onClick={toggleRandom}>랜덤</button>
        </div>
        <button className={styles.searchBtn} type="button" onClick={search}>메뉴 찾기</button>
        {error && <p className={styles.searchMsg} role="alert">{error}</p>}
      </div>
      <SituationPicker now={now} embedded />
    </section>
  );
}
