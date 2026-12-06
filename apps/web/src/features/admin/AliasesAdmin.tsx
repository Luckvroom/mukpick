import { useState, type FormEvent } from 'react';
import { normalizeName } from '../../domain/aliases';
import { SaveMessage, useAdminApi, useAdminCatalog, useSaver } from './AdminContext';
import styles from './admin.module.css';

export function AliasesAdmin() {
  const catalog = useAdminCatalog();
  const api = useAdminApi();
  const { msg, setMsg, run } = useSaver();
  const [alias, setAlias] = useState('');
  const [target, setTarget] = useState('');
  const name = new Map(catalog.ingredients.map((i) => [i.id, i.name]));
  const rows = Object.entries(catalog.aliases).sort(([a], [b]) => a.localeCompare(b, 'ko'));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const a = normalizeName(alias);
    if (!a || a.length > 12 || !target) { setMsg({ ok: false, text: '다른 이름(1~12자)과 연결할 재료를 골라 주세요.' }); return; }
    if (catalog.ingredients.some((i) => i.name === a)) { setMsg({ ok: false, text: `'${a}'은(는) 이미 재료 이름이에요.` }); return; }
    if (await run(() => api.saveAlias(a, target))) { setAlias(''); setTarget(''); }
  };

  return (
    <div>
      <h2>다른 이름 {rows.length}개</h2>
      <p className={styles.hint}>사람들이 다르게 부르는 이름(예: 계란 → 달걀)을 재료에 연결해요.</p>
      <form className={styles.form} aria-label="다른 이름 추가" onSubmit={submit} noValidate>
        <div className={styles.grid}>
          <label>다른 이름<input value={alias} maxLength={12} onChange={(e) => setAlias(e.target.value)} /></label>
          <label>연결할 재료
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">재료 고르기</option>
              {catalog.ingredients.filter((i) => i.isActive).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </label>
        </div>
        <div className={styles.bar}><button type="submit" className={`${styles.btn} ${styles.primary}`}>저장</button></div>
      </form>
      <SaveMessage msg={msg} className={styles.msg} />
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead><tr><th>다른 이름</th><th>재료</th><th /></tr></thead>
          <tbody>
            {rows.map(([a, id]) => (
              <tr key={a} aria-label={a}>
                <td>{a}</td><td>{name.get(id)}</td>
                <td><button type="button" className={styles.btn} onClick={() => run(() => api.deleteAlias(a))}>{a} 연결 끊기</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
