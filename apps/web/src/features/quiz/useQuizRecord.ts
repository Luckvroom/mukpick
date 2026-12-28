import { useCallback, useState } from 'react';
import { addGuess, parseQuizRecord, QUIZ_KEY, type Quiz, type QuizRecord } from '../../domain/quiz';

const read = (): QuizRecord => {
  try { return parseQuizRecord(localStorage.getItem(QUIZ_KEY)); } catch { return { days: {} }; }
};

/** 오늘의 메뉴 맞히기 기록(이 기기에만). 고른 보기를 날짜별로 남긴다 */
export function useQuizRecord() {
  const [record, setRecord] = useState<QuizRecord>(read);
  const guess = useCallback((q: Quiz, dishId: string) => {
    setRecord((r) => {
      const next = addGuess(r, q, dishId);
      try { localStorage.setItem(QUIZ_KEY, JSON.stringify(next)); } catch { /* 저장 못 하면 이번에만 기억한다 */ }
      return next;
    });
  }, []);
  return { record, guess };
}
