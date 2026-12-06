import { useQuery } from '@tanstack/react-query';
import { useAdminApi } from './AdminContext';
import styles from './admin.module.css';

export function CustomStatsAdmin() {
  const api = useAdminApi();
  const q = useQuery({ queryKey: ['admin', 'customStats'], queryFn: () => api.customStats() });
  return (
    <div>
      <h2>직접 입력 재료</h2>
      <p className={styles.hint}>목록에 없어서 사람들이 직접 적은 이름이에요. 누가 적었는지는 저장하지 않아요. 자주 나오는 이름은 재료나 다른 이름으로 추가해 보세요.</p>
      {q.isError && <p role="alert" className={styles.msg}>목록을 불러오지 못했어요.</p>}
      {q.data && (q.data.length === 0 ? <p>아직 없어요.</p> : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th>이름</th><th>횟수</th></tr></thead>
            <tbody>{q.data.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.count.toLocaleString('ko-KR')}</td></tr>)}</tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
