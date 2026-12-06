import { useCatalog } from '../../data/catalog';
import type { Catalog } from '../../domain/types';
import styles from './legal.module.css';

const sourceLabel = (s: string) => (s.startsWith('mfds:') ? `식약처 (${s.slice(5)})` : '추정값');

export function SourcesTable({ catalog }: { catalog: Catalog }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead><tr><th>재료</th><th>100g당</th><th>출처</th></tr></thead>
        <tbody>
          {catalog.ingredients.filter((i) => i.isActive).map((i) => (
            <tr key={i.id}>
              <td>{i.name}</td>
              <td>{i.kcalPer100g == null ? '정보 없음' : `약 ${i.kcalPer100g}kcal`}</td>
              <td>{sourceLabel(i.nutritionSource)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SourcesPage() {
  const { catalog } = useCatalog();
  return (
    <article className={styles.doc}>
      <h1>정보 출처</h1>
      <p>영양 정보 출처: 식품의약품안전처 식품영양성분 데이터베이스(공공데이터포털)</p>
      <p>재료 칼로리는 날것 100g을 기준으로 해요. 식약처 자료에서 맞는 식품을 찾지 못한 재료는 추정값이에요.
        음식 1인분 칼로리는 일반적인 양을 기준으로 한 추정값이라 화면에 "약"으로 표시해요.</p>
      <p>레시피는 만개의 레시피, 유튜브, 네이버 검색 결과로 연결해요. 먹픽은 레시피 내용을 옮겨 오지 않아요.</p>
      <h2>재료별 칼로리 출처</h2>
      <SourcesTable catalog={catalog} />
    </article>
  );
}
