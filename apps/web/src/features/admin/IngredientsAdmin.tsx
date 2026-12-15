import { useState, type FormEvent } from 'react';
import type { Ingredient, ShapeKind } from '../../domain/types';
import { normalizeBuyUrl } from '../../domain/buyLink';
import { coupangSearchUrl } from '../../domain/buyLinkImport';
import { SHAPE_KINDS } from '../../shapes/kinds';
import { Shape } from '../../shapes/Shape';
import { SaveMessage, useAdminApi, useAdminCatalog, useSaver } from './AdminContext';
import type { IngredientInput } from './adminApi';
import { BulkLinks } from './BulkLinks';
import styles from './admin.module.css';

const toInput = (i: Ingredient): IngredientInput => ({
  id: i.id, name: i.name, groupId: i.groupId, shape: i.shape, color: i.color, kcalPer100g: i.kcalPer100g, isStaple: i.isStaple, isActive: i.isActive,
  buyUrl: i.buyUrl ?? null,
});

function IngredientForm({ initial, onSave, onCancel }: { initial: IngredientInput; onSave(i: IngredientInput): void; onCancel(): void }) {
  const catalog = useAdminCatalog();
  const [v, setV] = useState(initial);
  const [error, setError] = useState('');
  const [buyUrl, setBuyUrl] = useState(initial.buyUrl ?? '');
  const set = (p: Partial<IngredientInput>) => setV((x) => ({ ...x, ...p }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = v.name.trim();
    if (name.length < 1 || name.length > 12) { setError('이름은 1~12자로 적어 주세요.'); return; }
    const link = normalizeBuyUrl(buyUrl);
    if (link === 'invalid') { setError('쿠팡 파트너스 링크(https://link.coupang.com/…)만 넣을 수 있어요.'); return; }
    setError('');
    onSave({ ...v, name, buyUrl: link });
  };
  return (
    <form className={styles.form} aria-label="재료 편집" onSubmit={submit} noValidate>
      <div className={styles.grid}>
        <label>이름<input value={v.name} maxLength={12} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>칸
          <select value={v.groupId} onChange={(e) => set({ groupId: e.target.value })}>
            {catalog.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
        <label>모양
          <select value={v.shape} onChange={(e) => set({ shape: e.target.value as ShapeKind })}>
            {SHAPE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
        <label>색<input type="color" value={v.color} onChange={(e) => set({ color: e.target.value.toUpperCase() })} /></label>
        <label>100g당 kcal<input type="number" min={0} value={v.kcalPer100g ?? ''} onChange={(e) => set({ kcalPer100g: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })} /></label>
        <label className={styles.wide}>쿠팡 링크<input type="url" inputMode="url" placeholder="https://link.coupang.com/a/…" value={buyUrl} onChange={(e) => setBuyUrl(e.target.value)} /></label>
      </div>
      <div className={styles.checks}>
        <label className={styles.inline}><input type="checkbox" checked={v.isStaple} onChange={(e) => set({ isStaple: e.target.checked })} />기본 양념(검색에서 제외)</label>
        <label className={styles.inline}><input type="checkbox" checked={v.isActive} onChange={(e) => set({ isActive: e.target.checked })} />사용</label>
        <Shape kind={v.shape} color={v.color} size={56} label={`${v.name || '새 재료'} 모양 미리보기`} />
      </div>
      {error && <p role="alert" className={styles.msg}>{error}</p>}
      <div className={styles.bar}>
        <button type="submit" className={`${styles.btn} ${styles.primary}`}>저장</button>
        <button type="button" className={styles.btn} onClick={onCancel}>닫기</button>
      </div>
    </form>
  );
}

export function IngredientsAdmin() {
  const catalog = useAdminCatalog();
  const api = useAdminApi();
  const { msg, setMsg, run } = useSaver();
  const [editing, setEditing] = useState<IngredientInput | null>(null);
  const [bulk, setBulk] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const missing = catalog.ingredients.filter((i) => i.isActive && !i.buyUrl).length;
  const rows = onlyMissing ? catalog.ingredients.filter((i) => !i.buyUrl) : catalog.ingredients;
  const groupName = new Map(catalog.groups.map((g) => [g.id, g.name]));
  const fresh = (): IngredientInput => ({ id: null, name: '', groupId: catalog.groups[0]?.id ?? 'etc', shape: 'circle', color: '#F4C430', kcalPer100g: null, isStaple: false, isActive: true, buyUrl: null });

  return (
    <div>
      <div className={styles.bar}>
        <h2>재료 {catalog.ingredients.length}가지</h2>
        <button type="button" className={styles.btn} onClick={() => { setMsg(null); setEditing(fresh()); }}>새 재료</button>
        <button type="button" className={styles.btn} aria-expanded={bulk} onClick={() => { setMsg(null); setBulk((b) => !b); }}>쿠팡 링크 한 번에 넣기</button>
      </div>
      <div className={styles.bar}>
        <label className={styles.inline}>
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          쿠팡 링크 없는 재료만 보기
        </label>
        <span className={styles.note}>사용 중인 재료 중 링크 없음 {missing}개</span>
      </div>
      <SaveMessage msg={msg} className={styles.msg} />
      {bulk && <BulkLinks run={run} onClose={() => setBulk(false)} />}
      {editing && (
        <IngredientForm key={editing.id ?? 'new'} initial={editing} onCancel={() => setEditing(null)}
          onSave={async (i) => { if (await run(() => api.saveIngredient(i))) setEditing(null); }} />
      )}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>모양</th><th>이름</th><th>칸</th><th>100g당</th><th>상태</th><th>쿠팡</th><th /></tr></thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.id} aria-label={i.name} className={i.isActive ? undefined : styles.off}>
                <td><Shape kind={i.shape} color={i.color} size={30} /></td>
                <td>{i.name}{i.isStaple ? ' (기본 양념)' : ''}</td><td>{groupName.get(i.groupId)}</td>
                <td>{i.kcalPer100g == null ? '정보 없음' : `${i.kcalPer100g}kcal`}</td><td>{i.isActive ? '사용' : '숨김'}</td>
                <td>
                  {i.buyUrl ? '링크 있음' : (
                    <a className={styles.searchLink} href={coupangSearchUrl(i.name)} target="_blank" rel="noopener noreferrer"
                      aria-label={`${i.name} 쿠팡에서 찾기`}>쿠팡에서 찾기</a>
                  )}
                </td>
                <td><button type="button" className={styles.btn} onClick={() => { setMsg(null); setEditing(toInput(i)); }}>수정</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
