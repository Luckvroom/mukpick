import { useMemo, useState, type FormEvent } from 'react';
import type { CategoryId, Dish } from '../../domain/types';
import { SaveMessage, useAdminApi, useAdminCatalog, useSaver } from './AdminContext';
import type { DishInput } from './adminApi';
import styles from './admin.module.css';

const blank = (cat: CategoryId): DishInput => ({
  id: null, name: '', slug: '', categoryId: cat, kcalPerServing: 0, kcalNote: null, isActive: true, keyIngredientIds: [], optionalIngredientIds: [],
});
const fromDish = (d: Dish): DishInput => ({
  id: d.id, name: d.name, slug: d.slug, categoryId: d.categoryId, kcalPerServing: d.kcalPerServing, kcalNote: d.kcalNote,
  isActive: d.isActive, keyIngredientIds: [...d.keyIngredientIds], optionalIngredientIds: [...d.optionalIngredientIds],
});

function DishForm({ initial, onSave, onCancel }: { initial: DishInput; onSave(d: DishInput): Promise<boolean>; onCancel(): void }) {
  const catalog = useAdminCatalog();
  const [d, setD] = useState(initial);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');
  const ing = useMemo(() => new Map(catalog.ingredients.map((i) => [i.id, i])), [catalog]);
  const chosen = new Set([...d.keyIngredientIds, ...d.optionalIngredientIds]);
  const options = catalog.ingredients.filter((i) => i.isActive && !chosen.has(i.id));
  const set = (p: Partial<DishInput>) => setD((x) => ({ ...x, ...p }));

  const add = () => { if (pick) { set({ keyIngredientIds: [...d.keyIngredientIds, pick] }); setPick(''); } };
  const flip = (id: string) => (d.keyIngredientIds.includes(id)
    ? set({ keyIngredientIds: d.keyIngredientIds.filter((x) => x !== id), optionalIngredientIds: [...d.optionalIngredientIds, id] })
    : set({ optionalIngredientIds: d.optionalIngredientIds.filter((x) => x !== id), keyIngredientIds: [...d.keyIngredientIds, id] }));
  const drop = (id: string) => set({ keyIngredientIds: d.keyIngredientIds.filter((x) => x !== id), optionalIngredientIds: d.optionalIngredientIds.filter((x) => x !== id) });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = d.name.trim();
    if (!name || d.keyIngredientIds.length === 0) { setError('이름과 핵심 재료를 하나 이상 넣어 주세요.'); return; }
    setError('');
    await onSave({ ...d, name, slug: d.slug.trim() || name.replace(/\s+/g, '-'), kcalNote: d.kcalNote?.trim() || null });
  };

  const chip = (id: string, isKey: boolean) => {
    const name = ing.get(id)?.name ?? id;
    const state = isKey ? '핵심 재료' : '있으면 좋은 재료';
    return (
      <li key={id}>
        {name}
        <button type="button" className={isKey ? styles.key : undefined} aria-label={`${name} ${state}`} title="눌러서 바꾸기" onClick={() => flip(id)}>
          {isKey ? '핵심' : '있으면 좋은'}
        </button>
        <button type="button" aria-label={`${name} 빼기`} onClick={() => drop(id)}>빼기</button>
      </li>
    );
  };

  return (
    <form className={styles.form} aria-label="음식 편집" onSubmit={submit} noValidate>
      <div className={styles.grid}>
        <label>이름<input value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>주소 이름<input value={d.slug} placeholder="비우면 이름으로" onChange={(e) => set({ slug: e.target.value })} /></label>
        <label>구분
          <select value={d.categoryId} onChange={(e) => set({ categoryId: e.target.value as CategoryId })}>
            {catalog.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>1인분 kcal<input type="number" min={0} value={d.kcalPerServing} onChange={(e) => set({ kcalPerServing: Math.max(0, Number(e.target.value) || 0) })} /></label>
        <label>kcal 메모<input value={d.kcalNote ?? ''} placeholder="예: 밥 제외" onChange={(e) => set({ kcalNote: e.target.value })} /></label>
      </div>
      <div className={styles.checks}>
        <label className={styles.inline}><input type="checkbox" checked={d.isActive} onChange={(e) => set({ isActive: e.target.checked })} />사용</label>
      </div>
      <div>
        <p className={styles.hint}>핵심 재료로 검색하고, 있으면 좋은 재료는 참고로만 보여요. 버튼을 누르면 둘 사이를 바꿔요.</p>
        <ul className={styles.chips}>
          {d.keyIngredientIds.map((id) => chip(id, true))}
          {d.optionalIngredientIds.map((id) => chip(id, false))}
        </ul>
      </div>
      <div className={styles.addRow}>
        <label>재료 추가
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">재료 고르기</option>
            {options.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </label>
        <button type="button" className={styles.btn} onClick={add}>추가</button>
      </div>
      {error && <p role="alert" className={styles.msg}>{error}</p>}
      <div className={styles.bar}>
        <button type="submit" className={`${styles.btn} ${styles.primary}`}>저장</button>
        <button type="button" className={styles.btn} onClick={onCancel}>닫기</button>
      </div>
    </form>
  );
}

export function DishesAdmin() {
  const catalog = useAdminCatalog();
  const api = useAdminApi();
  const { msg, setMsg, run } = useSaver();
  const [editing, setEditing] = useState<DishInput | null>(null);
  const catName = new Map(catalog.categories.map((c) => [c.id, c.name]));
  const dishes = [...catalog.dishes].sort((a, b) => a.name.localeCompare(b.name, 'ko'));

  return (
    <div>
      <div className={styles.bar}>
        <h2>음식 {dishes.length}개</h2>
        <button type="button" className={styles.btn} onClick={() => { setMsg(null); setEditing(blank(catalog.categories[0]?.id ?? 'korean')); }}>새 음식</button>
      </div>
      <SaveMessage msg={msg} className={styles.msg} />
      {editing && (
        <DishForm key={editing.id ?? 'new'} initial={editing} onCancel={() => setEditing(null)}
          onSave={async (d) => { const ok = await run(() => api.saveDish(d)); if (ok) setEditing(null); return ok; }} />
      )}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>이름</th><th>구분</th><th>1인분</th><th>핵심 재료</th><th>상태</th><th /></tr></thead>
          <tbody>
            {dishes.map((d) => (
              <tr key={d.id} aria-label={d.name} className={d.isActive ? undefined : styles.off}>
                <td>{d.name}</td><td>{catName.get(d.categoryId)}</td><td>{d.kcalPerServing}kcal</td>
                <td>{d.keyIngredientIds.length}가지</td><td>{d.isActive ? '사용' : '숨김'}</td>
                <td><button type="button" className={styles.btn} onClick={() => { setMsg(null); setEditing(fromDish(d)); }}>수정</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
