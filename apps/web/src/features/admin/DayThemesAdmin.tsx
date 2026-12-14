import { useState, type FormEvent } from 'react';
import type { CategoryId, DayTheme } from '../../domain/types';
import { SaveMessage, useAdminApi, useAdminCatalog, useSaver } from './AdminContext';
import styles from './admin.module.css';

const DAY = ['일', '월', '화', '수', '목', '금', '토'];

function ThemeForm({ initial }: { initial: DayTheme }) {
  const catalog = useAdminCatalog();
  const api = useAdminApi();
  const { msg, setMsg, run } = useSaver();
  const [t, setT] = useState(initial);
  const set = (p: Partial<DayTheme>) => setT((x) => ({ ...x, ...p }));
  const toggle = (id: CategoryId) => set({ categoryIds: t.categoryIds.includes(id) ? t.categoryIds.filter((x) => x !== id) : [...t.categoryIds, id] });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!t.theme.trim() || t.categoryIds.length === 0) { setMsg({ ok: false, text: '테마 이름과 음식 구분을 하나 이상 골라 주세요.' }); return; }
    await run(() => api.saveDayTheme({ ...t, theme: t.theme.trim() }));
  };
  return (
    <form className={styles.form} aria-label={`${DAY[t.weekday]}요일 테마`} onSubmit={submit} noValidate>
      <div className={styles.grid}>
        <label>{DAY[t.weekday]}요일 테마<input value={t.theme} onChange={(e) => set({ theme: e.target.value })} /></label>
        <label>최대 kcal<input type="number" min={0} value={t.maxKcal ?? ''} placeholder="제한 없음"
          onChange={(e) => set({ maxKcal: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })} /></label>
      </div>
      <fieldset className={styles.checks}>
        <legend>음식 구분</legend>
        {catalog.categories.map((c) => (
          <label key={c.id} className={styles.inline}><input type="checkbox" checked={t.categoryIds.includes(c.id)} onChange={() => toggle(c.id)} />{c.name}</label>
        ))}
      </fieldset>
      <div className={styles.bar}><button type="submit" className={`${styles.btn} ${styles.primary}`}>저장</button><SaveMessage msg={msg} className={styles.msg} /></div>
    </form>
  );
}

export function DayThemesAdmin() {
  const catalog = useAdminCatalog();
  return (
    <div>
      <h2>요일 테마</h2>
      <p className={styles.hint}>이번 주 추천이 요일마다 어느 구분에서 메뉴를 고를지 정해요.</p>
      {catalog.dayThemes.map((t) => <ThemeForm key={t.weekday} initial={t} />)}
    </div>
  );
}
