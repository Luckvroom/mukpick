import { useEffect, useState } from 'react';
import { useUiStore } from '../../app/uiStore';
import { useCatalog } from '../../data/catalog';
import styles from './search.module.css';
import { useMenuSearch } from './useMenuSearch';

export const SEARCH_SECTION_ID = 'menu-search';

/** "양파·감자·당근 외 2가지" */
function summary(names: string[]): string {
  const shown = names.slice(0, 3).join('·');
  return names.length > 3 ? `${shown} 외 ${names.length - 3}가지` : shown;
}

/**
 * 휴대폰 화면 아래에 붙는 '메뉴 찾기' 버튼. 재료를 고르다 긴 목록 아래의 찾기 버튼까지 내려가지 않아도 되게 한다.
 * 냉장고에 재료가 있을 때만 보이고, 원래의 '어떤 음식이 당기세요?' 구역이 화면에 보이는 동안은 겹치지 않게 숨는다.
 * 넓은 화면에서는 CSS 로 숨는다(찾기 구역이 가까이 있다).
 */
export function QuickSearch({ names }: { names: string[] }) {
  const { catalog } = useCatalog();
  const { cats, random } = useUiStore();
  const search = useMenuSearch();
  const [sectionVisible, setSectionVisible] = useState(false);

  useEffect(() => {
    const el = document.getElementById(SEARCH_SECTION_ID);
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSectionVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (names.length === 0) return null;
  const catNames = catalog.categories.filter((c) => cats.includes(c.id)).sort((a, b) => a.sort - b.sort).map((c) => c.name);
  const scope = random ? '랜덤' : cats.length === catalog.categories.length ? '모든 음식' : catNames.join('·') || '음식 구분 없음';

  const go = () => {
    // 구분을 하나도 안 골랐으면, 고를 수 있는 구역으로 데려가서 안내를 보게 한다
    if (search(names.length)) document.getElementById(SEARCH_SECTION_ID)?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  };

  return (
    <>
      <div className={styles.quickSpacer} aria-hidden="true" />
      <div className={`${styles.quick} ${sectionVisible ? styles.quickHidden : ''}`} aria-hidden={sectionVisible || undefined}>
        <div className={styles.quickText}>
          <strong>{summary(names)}</strong>
          <span>{scope}</span>
        </div>
        <button type="button" className={styles.quickBtn} onClick={go} tabIndex={sectionVisible ? -1 : 0}
          aria-label={`재료 ${names.length}가지로 메뉴 찾기`}>
          메뉴 찾기
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
    </>
  );
}
