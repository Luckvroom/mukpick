import { useMemo, useState, type FormEvent } from 'react';
import { normalizeBuyUrl } from '../../domain/buyLink';
import { coupangSearchUrl } from '../../domain/buyLinkImport';
import type { CategoryId, Dish } from '../../domain/types';
import { BulkLinks } from './BulkLinks';
import { SaveMessage, useAdminApi, useAdminCatalog, useSaver } from './AdminContext';
import type { DishInput } from './adminApi';

/** 편집 폼이 다루는 것: 음식 + 밀키트 링크(링크는 따로 저장한다) */
type DishEdit = DishInput & { kitUrl: string | null };
import styles from './admin.module.css';

const blank = (cat: CategoryId): DishEdit => ({
  id: null, name: '', slug: '', categoryId: cat, kcalPerServing: 0, kcalNote: null, isActive: true, keyIngredientIds: [], optionalIngredientIds: [], kitUrl: null,
});
const fromDish = (d: Dish): DishEdit => ({
  id: d.id, name: d.name, slug: d.slug, categoryId: d.categoryId, kcalPerServing: d.kcalPerServing, kcalNote: d.kcalNote,
  isActive: d.isActive, keyIngredientIds: [...d.keyIngredientIds], optionalIngredientIds: [...d.optionalIngredientIds],
  kitUrl: d.kitUrl ?? null,
});

function DishForm({ initial, onSave, onCancel }: { initial: DishEdit; onSave(d: DishEdit): Promise<boolean>; onCancel(): void }) {
  const catalog = useAdminCatalog();
  const [d, setD] = useState(initial);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');
  const ing = useMemo(() => new Map(catalog.ingredients.map((i) => [i.id, i])), [catalog]);
  const chosen = new Set([...d.keyIngredientIds, ...d.optionalIngredientIds]);
  const options = catalog.ingredients.filter((i) => i.isActive && !chosen.has(i.id));
  const [kit, setKit] = useState(initial.kitUrl ?? '');
  const set = (p: Partial<DishEdit>) => setD((x) => ({ ...x, ...p }));

  const add = () => { if (pick) { set({ keyIngredientIds: [...d.keyIngredientIds, pick] }); setPick(''); } };
  const flip = (id: string) => (d.keyIngredientIds.includes(id)
    ? set({ keyIngredientIds: d.keyIngredientIds.filter((x) => x !== id), optionalIngredientIds: [...d.optionalIngredientIds, id] })
    : set({ optionalIngredientIds: d.optionalIngredientIds.filter((x) => x !== id), keyIngredientIds: [...d.keyIngredientIds, id] }));
  const drop = (id: string) => set({ keyIngredientIds: d.keyIngredientIds.filter((x) => x !== id), optionalIngredientIds: d.optionalIngredientIds.filter((x) => x !== id) });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = d.name.trim();
    if (!name || d.keyIngredientIds.length === 0) { setError('이름과 핵심 재료를 하나 이상 넣어 주세요.'); return; }
    const kitUrl = normalizeBuyUrl(kit);
    if (kitUrl === 'invalid') { setError('밀키트 링크는 쿠팡 파트너스 링크(https://link.coupang.com/…)만 넣을 수 있어요.'); return; }
    setError('');
    await onSave({ ...d, kitUrl, name, slug: d.slug.trim() || name.replace(/\s+/g, '-'), kcalNote: d.kcalNote?.trim() || null });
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
        <label className={styles.wide}>밀키트 쿠팡 링크<input type="url" inputMode="url" placeholder="https://link.coupang.com/a/…" value={kit} onChange={(e) => setKit(e.target.value)} /></label>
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
  const [editing, setEditing] = useState<DishEdit | null>(null);
  const [bulk, setBulk] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const missing = catalog.dishes.filter((d) => d.isActive && !d.kitUrl).length;
  const catName = new Map(catalog.categories.map((c) => [c.id, c.name]));
  const dishes = [...catalog.dishes].filter((d) => !onlyMissing || !d.kitUrl).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  // 음식 저장 뒤, 밀키트 링크가 바뀌었으면 따로 저장한다
  const save = (d: DishEdit) => run(async () => {
    const { kitUrl, ...dish } = d;
    const id = await api.saveDish(dish);
    const before = catalog.dishes.find((x) => x.id === d.id)?.kitUrl ?? null;
    if (kitUrl !== before) await api.saveKitLinks([{ id, kitUrl }]);
  });

  return (
    <div>
      <div className={styles.bar}>
        <h2>음식 {catalog.dishes.length}개</h2>
        <button type="button" className={styles.btn} onClick={() => { setMsg(null); setEditing(blank(catalog.categories[0]?.id ?? 'korean')); }}>새 음식</button>
        <button type="button" className={styles.btn} aria-expanded={bulk} onClick={() => { setMsg(null); setBulk((b) => !b); }}>밀키트 링크 한 번에 넣기</button>
      </div>
      <div className={styles.bar}>
        <label className={styles.inline}>
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          밀키트 링크 없는 음식만 보기
        </label>
        <span className={styles.note}>사용 중인 음식 중 밀키트 링크 없음 {missing}개</span>
      </div>
      <SaveMessage msg={msg} className={styles.msg} />
      {bulk && <BulkLinks kind="kit" run={run} onClose={() => setBulk(false)} />}
      {editing && (
        <DishForm key={editing.id ?? 'new'} initial={editing} onCancel={() => setEditing(null)}
          onSave={async (d) => { const ok = await save(d); if (ok) setEditing(null); return ok; }} />
      )}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>이름</th><th>구분</th><th>1인분</th><th>핵심 재료</th><th>상태</th><th>밀키트</th><th /></tr></thead>
          <tbody>
            {dishes.map((d) => (
              <tr key={d.id} aria-label={d.name} className={d.isActive ? undefined : styles.off}>
                <td>{d.name}</td><td>{catName.get(d.categoryId)}</td><td>{d.kcalPerServing}kcal</td>
                <td>{d.keyIngredientIds.length}가지</td><td>{d.isActive ? '사용' : '숨김'}</td>
                <td>{d.kitUrl ? '링크 있음' : (
                  <a className={styles.searchLink} href={coupangSearchUrl(`${d.name} 밀키트`)} target="_blank" rel="noopener noreferrer"
                    aria-label={`${d.name} 밀키트 쿠팡에서 찾기`}>쿠팡에서 찾기</a>
                )}</td>
                <td><button type="button" className={styles.btn} onClick={() => { setMsg(null); setEditing(fromDish(d)); }}>수정</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
