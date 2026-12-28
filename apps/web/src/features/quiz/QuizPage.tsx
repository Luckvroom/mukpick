import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../data/catalog';
import { MAX_TRIES, QUIZ_PATH, quizFor, quizShareText, quizState, quizStreak, shownClues, type Clue } from '../../domain/quiz';
import { kstToday } from '../../domain/week';
import { Shape } from '../../shapes/Shape';
import { MissingBuyLinks } from '../buy/BuyLink';
import { useFridge } from '../fridge/useFridge';
import { shareLink } from '../share/shareLink';
import { useQuizRecord } from './useQuizRecord';
import styles from './quiz.module.css';

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const dayLabel = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEKDAY[d.getUTCDay()]})`;
};

function ClueCard({ clue, open, n }: { clue: Clue; open: boolean; n: number }) {
  if (!open) return <li className={styles.hidden} aria-label={`힌트 ${n}: 아직 안 열렸어요`}><span aria-hidden="true">?</span></li>;
  if (clue.kind === 'ingredient') {
    return (
      <li className={styles.clue} aria-label={`힌트 ${n}: ${clue.ingredient.name}`}>
        <Shape kind={clue.ingredient.shape} color={clue.ingredient.color} size={34} />
        <span>{clue.ingredient.name}</span>
      </li>
    );
  }
  return (
    <li className={`${styles.clue} ${styles.textClue}`} aria-label={`힌트 ${n}: ${clue.label} ${clue.value}`}>
      <small>{clue.label}</small><span>{clue.value}</span>
    </li>
  );
}

/**
 * 오늘의 메뉴 맞히기(/quiz). 재료 힌트가 하나씩 열리고, 보기 6개 중에서 정답 메뉴를 고른다.
 * 끝나면 정답 메뉴의 만드는 법과 없는 재료 사기로 이어지고, 정답을 뺀 결과 글을 공유할 수 있다.
 */
export function QuizPage() {
  const { catalog } = useCatalog();
  const fridge = useFridge();
  const [today] = useState(() => kstToday(new Date())); // 화면을 연 날의 문제(자정을 넘겨도 풀던 문제를 그대로 둔다)
  const q = useMemo(() => quizFor(catalog, today), [catalog, today]);
  const { record, guess } = useQuizRecord();
  const [msg, setMsg] = useState('');
  if (!q) return <section className={styles.page}><h1>오늘은 문제가 없어요</h1></section>;

  const guesses = record.days[today] ?? [];
  const state = quizState(q, guesses);
  const shown = shownClues(q, guesses);
  const left = MAX_TRIES - guesses.length;
  const ing = new Map(catalog.ingredients.map((i) => [i.id, i]));
  const have = new Set(fridge.ingredientIds);
  const missing = q.answer.keyIngredientIds.filter((id) => !have.has(id)).map((id) => ing.get(id)).filter((i) => !!i);
  const used = state === 'solved' ? guesses.indexOf(q.answer.id) + 1 : guesses.length;
  const streak = state === 'playing' ? 0 : quizStreak(catalog, record, today);
  const share = async () => setMsg(await shareLink({
    title: '오늘의 메뉴 맞히기 | 먹픽', text: quizShareText(q, guesses), url: `${window.location.origin}${QUIZ_PATH}`,
  }));

  return (
    <article className={styles.page}>
      <p className={styles.kicker}>오늘의 메뉴 #{q.number} · {dayLabel(today)}</p>
      <h1>이 재료로 만드는 메뉴는?</h1>
      <p className={styles.lead}>힌트가 하나씩 열려요. 기회는 {MAX_TRIES}번, 적게 보고 맞힐수록 잘한 거예요.</p>

      <ol className={styles.clues} aria-label="힌트">
        {q.clues.map((c, i) => <ClueCard key={i} clue={c} open={i < shown} n={i + 1} />)}
      </ol>

      {state === 'playing' ? (
        <>
          <p className={styles.left} role="status">
            {guesses.length === 0 ? '첫 힌트만 보고 맞혀 볼까요?' : <>아니에요! 힌트가 하나 더 열렸어요 · 남은 기회 <strong>{left}번</strong></>}
          </p>
          <div className={styles.options} role="group" aria-label="보기">
            {q.options.map((d) => {
              const out = guesses.includes(d.id);
              return (
                <button key={d.id} type="button" className={styles.option} disabled={out} aria-label={out ? `${d.name} (오답)` : d.name}
                  onClick={() => guess(q, d.id)}>{d.name}</button>
              );
            })}
          </div>
        </>
      ) : (
        <section className={styles.result} aria-label="결과">
          <p className={styles.verdict}>{state === 'solved' ? (used === 1 ? '첫 힌트에 정답!' : `정답! ${used}번 만에 맞혔어요`) : '아쉬워요, 정답은'}</p>
          <h2>{q.answer.name}</h2>
          <p className={styles.boxes} aria-label={`기회 ${MAX_TRIES}번 중 ${used}번 썼어요`}>
            {Array.from({ length: MAX_TRIES }, (_, i) => <span key={i} className={i < used ? (state === 'solved' && i === used - 1 ? styles.hit : styles.used) : undefined} />)}
          </p>
          {streak > 0 && <p className={styles.streak}>연속 <strong>{streak}일</strong>째 맞히는 중</p>}
          <div className={styles.actions}>
            <button type="button" className={styles.cta} onClick={share}>결과 자랑하기</button>
            <Link className={styles.plain} to={`/dish/${encodeURIComponent(q.answer.slug)}`}>{q.answer.name} 만드는 법 보기</Link>
            <p role="status" className={styles.msg}>{msg}</p>
          </div>
          <p className={styles.next}>다음 문제는 내일 0시(한국 시간)에 나와요.</p>
        </section>
      )}

      {state !== 'playing' && <MissingBuyLinks place="quiz" kit={q.answer} title={`${q.answer.name}에 없는 재료 사기`} ingredients={missing} />}
    </article>
  );
}
