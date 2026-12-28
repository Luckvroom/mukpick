import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { QUIZ_PATH, quizFor, quizState } from '../../domain/quiz';
import { kstToday } from '../../domain/week';
import { useQuizRecord } from './useQuizRecord';
import styles from './quiz.module.css';

/** 첫 화면의 오늘의 문제 한 줄. 오늘 다 풀었으면 결과를, 아니면 문제 번호를 보여 준다 */
export function QuizBanner() {
  const { catalog } = useCatalog();
  const [today] = useState(() => kstToday(new Date())); // 화면을 연 날의 문제(자정을 넘겨도 풀던 문제를 그대로 둔다)
  const q = useMemo(() => quizFor(catalog, today), [catalog, today]);
  const { record } = useQuizRecord();
  if (!q) return null;
  const state = quizState(q, record.days[today] ?? []);
  return (
    <Link className={styles.banner} to={QUIZ_PATH}>
      <span className={styles.bannerNo} aria-hidden="true">#{q.number}</span>
      <span className={styles.bannerText}>
        <strong>오늘의 메뉴 맞히기</strong>
        {state === 'playing' ? '재료만 보고 무슨 메뉴인지 맞혀 보세요' : state === 'solved' ? '오늘 문제를 맞혔어요! 결과 보기' : '오늘 문제 끝! 정답 보기'}
      </span>
      <span className={styles.bannerGo} aria-hidden="true">→</span>
    </Link>
  );
}
