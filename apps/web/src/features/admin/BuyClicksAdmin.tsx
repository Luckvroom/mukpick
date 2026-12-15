import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAdminApi, useAdminCatalog } from './AdminContext';
import styles from './admin.module.css';

export const PLACE_NAMES: Record<string, string> = {
  results: '찾은 메뉴', dish: '요리 페이지', with: '재료별 페이지', nextbuy: '하나만 더 있으면',
  shopping: '장보기 목록', cup: '메뉴 월드컵', today: '오늘 뭐 먹지', cook: '요리 모드',
};
const PERIODS = [7, 30, 90];

/** 쿠팡 링크가 어디서, 어떤 재료로 눌렸는지(익명 횟수). 잘 눌리는 자리에 링크를 더 두는 데 쓴다 */
export function BuyClicksAdmin() {
  const api = useAdminApi();
  const catalog = useAdminCatalog();
  const [days, setDays] = useState(30);
  const q = useQuery({ queryKey: ['admin', 'buyClicks', days], queryFn: () => api.buyClicks(days) });
  const name = new Map(catalog.ingredients.map((i) => [i.id, i.name]));

  const rows = q.data ?? [];
  const total = rows.reduce((s, r) => s + r.clicks, 0);
  const sum = (key: (r: (typeof rows)[number]) => string) => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + r.clicks);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byPlace = sum((r) => r.place);
  const byIngredient = sum((r) => r.ingredientId).slice(0, 30);
  const pct = (n: number) => (total ? `${Math.round((n / total) * 100)}%` : '');

  return (
    <div>
      <div className={styles.bar}>
        <h2>쿠팡 클릭</h2>
        <div className={styles.periods} role="group" aria-label="기간">
          {PERIODS.map((d) => <button key={d} type="button" className={styles.btn} aria-pressed={d === days} onClick={() => setDays(d)}>최근 {d}일</button>)}
        </div>
      </div>
      <p className={styles.hint}>
        사이트의 쿠팡 버튼이 눌린 횟수예요. 누가 눌렀는지는 저장하지 않아요. 실제 주문과 수익은 쿠팡 파트너스 리포트에서 확인하세요.
      </p>
      {q.isError && <p role="alert" className={styles.msg}>불러오지 못했어요.</p>}
      {q.data && (total === 0 ? <p>이 기간에는 아직 눌린 적이 없어요.</p> : (
        <>
          <p className={styles.total}>합계 <strong>{total.toLocaleString('ko-KR')}</strong>번</p>
          <div className={styles.clickGrid}>
            <div className={styles.tableWrap}>
              <table className={styles.table} aria-label="화면별">
                <thead><tr><th>화면</th><th>클릭</th><th>비율</th></tr></thead>
                <tbody>{byPlace.map(([p, n]) => <tr key={p}><td>{PLACE_NAMES[p] ?? p}</td><td>{n.toLocaleString('ko-KR')}</td><td>{pct(n)}</td></tr>)}</tbody>
              </table>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table} aria-label="재료별">
                <thead><tr><th>재료</th><th>클릭</th><th>비율</th></tr></thead>
                <tbody>{byIngredient.map(([id, n]) => <tr key={id}><td>{name.get(id) ?? '지운 재료'}</td><td>{n.toLocaleString('ko-KR')}</td><td>{pct(n)}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </>
      ))}
    </div>
  );
}
