import { useSession } from '../../data/session';
import styles from './week.module.css';
import { WeekStrip } from './WeekStrip';

export function WeekSection({ now }: { now?: Date }) {
  return (
    <section className={styles.week} aria-labelledby="week-title">
      <div className={styles.weekHead}>
        <h2 id="week-title">이번 주 요일별 추천</h2>
        <p>요일마다 정한 음식 종류 안에서, 냉장고 재료가 가장 많이 맞는 메뉴를 골랐어요.</p>
      </div>
      <WeekStrip now={now} />
    </section>
  );
}

export function WeekPage({ now }: { now?: Date }) {
  const { loading } = useSession();
  return loading ? <p>불러오는 중</p> : <WeekSection now={now} />;
}
