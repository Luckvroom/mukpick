import { useMemo, useState, type ChangeEvent } from 'react';
import { planBuyLinks } from '../../domain/buyLinkImport';
import { useAdminApi, useAdminCatalog } from './AdminContext';
import styles from './admin.module.css';

/** 쿠팡 링크 여러 개를 한 번에: 붙여 넣기(또는 CSV 파일) → 미리 보기 → 저장 */
export function BulkLinks({ run, onClose }: { run(fn: () => Promise<unknown>): Promise<boolean>; onClose(): void }) {
  const catalog = useAdminCatalog();
  const api = useAdminApi();
  const [text, setText] = useState('');
  const [fileNote, setFileNote] = useState('');
  const plan = useMemo(() => planBuyLinks(catalog, text), [catalog, text]);
  const anything = text.trim() !== '';

  const readFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) { setFileNote('파일이 너무 커요(512KB 이하).'); return; }
    setText(await file.text());
    setFileNote(`${file.name} 을(를) 읽었어요.`);
  };

  const save = async () => {
    const links = plan.updates.map((u) => ({ id: u.ingredient.id, buyUrl: u.url }));
    if (await run(() => api.saveBuyLinks(links))) { setText(''); setFileNote(''); }
  };

  return (
    <section className={styles.form} aria-label="쿠팡 링크 한 번에 넣기">
      <p className={styles.help}>
        한 줄에 재료 하나씩 <code>양파, https://link.coupang.com/a/…</code> 처럼 붙여 넣거나,
        링크 정리용 CSV 파일을 통째로 붙여 넣으세요. 제목 줄과 링크가 빈 줄은 건너뛰어요.
        링크는 <a href="https://partners.coupang.com/" target="_blank" rel="noopener noreferrer">쿠팡 파트너스</a>에서 만든
        {' '}<code>link.coupang.com</code> 주소만 받아요.
      </p>
      <label className={styles.wide}>붙여 넣기
        <textarea className={styles.bulkText} rows={7} value={text} onChange={(e) => setText(e.target.value)}
          placeholder={'양파, https://link.coupang.com/a/…\n대파, https://link.coupang.com/a/…'} spellCheck={false} />
      </label>
      <div className={styles.bar}>
        <label className={styles.fileBtn}>CSV 파일 열기<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => { void readFile(e); }} /></label>
        <span className={styles.note}>{fileNote}</span>
      </div>

      {anything && (
        <div className={styles.preview} aria-label="미리 보기" role="region">
          <p><strong>저장할 링크 {plan.updates.length}개</strong>
            {plan.same.length > 0 && <> · 이미 같은 링크 {plan.same.length}개</>}
          </p>
          {plan.updates.length > 0 && (
            <ul className={styles.previewList}>
              {plan.updates.map((u) => (
                <li key={u.ingredient.id}>{u.ingredient.name}{u.replaces ? <span className={styles.tag}>바꿈</span> : <span className={styles.tagNew}>새로</span>}</li>
              ))}
            </ul>
          )}
          {plan.empty.length > 0 && <p className={styles.note}>링크 칸이 비어 있어 건너뜀: {plan.empty.join(', ')}</p>}
          {plan.unknown.length > 0 && <p role="alert" className={styles.warn}>재료를 못 찾음: {plan.unknown.join(', ')}</p>}
          {plan.invalid.length > 0 && <p role="alert" className={styles.warn}>파트너스 링크가 아님: {plan.invalid.join(', ')}</p>}
        </div>
      )}

      <div className={styles.bar}>
        <button type="button" className={`${styles.btn} ${styles.primary}`} disabled={plan.updates.length === 0} onClick={() => { void save(); }}>
          {plan.updates.length > 0 ? `링크 ${plan.updates.length}개 저장` : '저장할 링크 없음'}
        </button>
        <button type="button" className={styles.btn} onClick={onClose}>닫기</button>
      </div>
    </section>
  );
}
