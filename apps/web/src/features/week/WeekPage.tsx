import { Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../../data/session';
import styles from './week.module.css';
import { WeekStrip } from './WeekStrip';

export function WeekSection({ now }: { now?: Date }) {
  return (
    <section className={styles.week} aria-labelledby="week-title">
      <div className={styles.weekHead}>
        <h2 id="week-title">이번 주 요일별 추천</h2>
        <p>요일마다 정한 음식 종류 안에서, 냉장고 재료가 가장 많이 맞는 메뉴를 골랐어요.</p>
        <Link className={styles.shopLink} to="/shopping">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20"><path d="M2.5 3.5h2.2l2 9.5h8.6l1.9-7H6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="8" cy="16.5" r="1.4" fill="currentColor" /><circle cx="14.5" cy="16.5" r="1.4" fill="currentColor" /></svg>
          이번 주 장보기 목록
        </Link>
      </div>
      {/* 냉장고가 바뀔 때마다 추천을 다시 불러온다. 그동안 이 구역만 기다리게 해서 화면 전체가 가려지지 않게 한다 */}
      <Suspense fallback={<p>불러오는 중</p>}>
        <WeekStrip now={now} />
      </Suspense>
    </section>
  );
}

export function WeekPage({ now }: { now?: Date }) {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <WeekSection now={now} />;
}
