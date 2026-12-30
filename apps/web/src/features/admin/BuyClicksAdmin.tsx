import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { daysOfData, MIN_DAYS, reviewPlaces, VERDICT_TEXT } from '../../domain/clickReview';
import { useAdminApi, useAdminCatalog } from './AdminContext';
import styles from './admin.module.css';

export const PLACE_NAMES: Record<string, string> = {
  results: '찾은 메뉴', dish: '요리 페이지', with: '재료별 페이지', nextbuy: '하나만 더 있으면',
  shopping: '장보기 목록', cup: '메뉴 월드컵', today: '오늘 뭐 먹지', cook: '요리 모드', plan: '일주일 식단', home: '첫 화면 오늘 저녁',
  situation: '첫 화면 상황별 메뉴', list: '메뉴 모음', quiz: '오늘의 메뉴 맞히기', vote: '같이 고르기 투표', swap: '대체 재료', errand: '장보기 부탁',
};
const PERIODS = [7, 30, 90];

/** 한국 날짜 YYYY-MM-DD */
const kstToday = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/**
 * 쿠팡 링크(재료·밀키트)가 어디서, 무엇으로 눌렸는지(익명 횟수).
 * '자리 점검' 표가 화면마다 키울 자리와 정리할 자리를 알려 준다(2주 이상 쌓인 뒤부터).
 */
export function BuyClicksAdmin() {
  const api = useAdminApi();
  const catalog = useAdminCatalog();
  const [days, setDays] = useState(30);
  const q = useQuery({ queryKey: ['admin', 'buyClicks', days], queryFn: () => api.buyClicks(days) });
  const kq = useQuery({ queryKey: ['admin', 'kitClicks', days], queryFn: () => api.kitClicks(days) });
  const sq = useQuery({ queryKey: ['admin', 'clicksSince'], queryFn: () => api.clicksSince() });
  const name = new Map(catalog.ingredients.map((i) => [i.id, i.name]));
  const dishName = new Map(catalog.dishes.map((d) => [d.id, d.name]));

  const rows = q.data ?? [];
  const kits = kq.data ?? [];
  const total = rows.reduce((s, r) => s + r.clicks, 0) + kits.reduce((s, r) => s + r.clicks, 0);
  const sum = <R extends { clicks: number }>(list: R[], key: (r: R) => string) => {
    const m = new Map<string, number>();
    for (const r of list) m.set(key(r), (m.get(key(r)) ?? 0) + r.clicks);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const byIngredient = sum(rows, (r) => r.ingredientId).slice(0, 30);
  const byKit = sum(kits, (r) => r.dishId).slice(0, 30);
  const pct = (n: number) => (total ? `${Math.round((n / total) * 100)}%` : '');
  const dataDays = daysOfData(sq.data ?? null, kstToday());
  const judged = Math.min(dataDays, days);
  const review = reviewPlaces(Object.keys(PLACE_NAMES), rows, kits, judged);
  const ready = q.data && kq.data;

  return (
    <div>
      <div className={styles.bar}>
        <h2>쿠팡 클릭</h2>
        <div className={styles.periods} role="group" aria-label="기간">
          {PERIODS.map((d) => <button key={d} type="button" className={styles.btn} aria-pressed={d === days} onClick={() => setDays(d)}>최근 {d}일</button>)}
        </div>
      </div>
      <p className={styles.hint}>
        사이트의 쿠팡 버튼(재료·밀키트)이 눌린 횟수예요. 누가 눌렀는지는 저장하지 않아요. 실제 주문과 수익은 쿠팡 파트너스 리포트에서 확인하세요.
      </p>
      {sq.data !== undefined && (
        <p className={styles.note}>
          {sq.data ? <>클릭은 {sq.data}부터 {dataDays}일째 쌓이고 있어요. </> : <>아직 쌓인 클릭이 없어요. </>}
          {judged < MIN_DAYS && <>이 기간에 {MIN_DAYS}일치 이상 쌓이면 자리 점검 결과가 나와요.</>}
        </p>
      )}
      {(q.isError || kq.isError) && <p role="alert" className={styles.msg}>불러오지 못했어요.</p>}
      {ready && (total === 0 ? <p>이 기간에는 아직 눌린 적이 없어요.</p> : (
        <>
          <p className={styles.total}>합계 <strong>{total.toLocaleString('ko-KR')}</strong>번</p>
          <div className={styles.tableWrap}>
            <table className={styles.table} aria-label="자리 점검">
              <thead><tr><th>화면</th><th>재료</th><th>밀키트</th><th>비율</th><th>판단</th></tr></thead>
              <tbody>{review.map((r) => (
                <tr key={r.place}>
                  <td>{PLACE_NAMES[r.place] ?? r.place}</td><td>{r.buy.toLocaleString('ko-KR')}</td><td>{r.kit.toLocaleString('ko-KR')}</td>
                  <td>{pct(r.total)}</td><td>{VERDICT_TEXT[r.verdict]}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className={styles.clickGrid}>
            <div className={styles.tableWrap}>
              <table className={styles.table} aria-label="재료별">
                <thead><tr><th>재료</th><th>클릭</th><th>비율</th></tr></thead>
                <tbody>{byIngredient.map(([id, n]) => <tr key={id}><td>{name.get(id) ?? '지운 재료'}</td><td>{n.toLocaleString('ko-KR')}</td><td>{pct(n)}</td></tr>)}</tbody>
              </table>
            </div>
            {byKit.length > 0 && (
              <div className={styles.tableWrap}>
                <table className={styles.table} aria-label="밀키트별">
                  <thead><tr><th>메뉴</th><th>클릭</th><th>비율</th></tr></thead>
                  <tbody>{byKit.map(([id, n]) => <tr key={id}><td>{dishName.get(id) ?? '지운 메뉴'}</td><td>{n.toLocaleString('ko-KR')}</td><td>{pct(n)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ))}
    </div>
  );
}
