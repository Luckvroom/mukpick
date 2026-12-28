import { cat, cloneCat } from '../test/catalog';
import {
  addGuess, MAX_TRIES, OPTION_COUNT, parseQuizRecord, quizDishes, quizFor, quizNumber, quizShareText, quizState, quizStreak, shownClues,
  type QuizRecord,
} from './quiz';

const DAY = '2027-01-05';
const q = quizFor(cat, DAY)!;
const wrong = q.options.filter((d) => d.id !== q.answer.id).map((d) => d.id);
const next = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

test('numbers puzzles from the first day', () => {
  expect(quizNumber('2026-12-28')).toBe(1);
  expect(quizNumber('2027-01-05')).toBe(9);
  expect(quizNumber('2026-12-01')).toBe(1);
});

test('everyone gets the same puzzle on a day, and a new one the next day', () => {
  const again = quizFor(cloneCat(), DAY)!;
  expect(again.answer.id).toBe(q.answer.id);
  expect(again.options.map((d) => d.id)).toEqual(q.options.map((d) => d.id));
  expect(quizFor(cat, next(DAY, 1))!.answer.id).not.toBe(q.answer.id);
});

test('no dish repeats until every quiz dish has been used once', () => {
  const pool = quizDishes(cat);
  const seen = new Set(Array.from({ length: pool.length }, (_, i) => quizFor(cat, next('2026-12-28', i))!.answer.id));
  expect(seen.size).toBe(pool.length);
});

test('clues go from common ingredients to rare ones, then kind and calories', () => {
  const ings = q.clues.filter((c) => c.kind === 'ingredient');
  expect(ings.length).toBeGreaterThanOrEqual(3);
  expect(ings.map((c) => c.ingredient.id).sort()).toEqual([...q.answer.keyIngredientIds].sort());
  const last = q.clues[q.clues.length - 1];
  expect(last).toEqual({ kind: 'text', label: '1인분', value: `약 ${q.answer.kcalPerServing}kcal` });
});

test('six distinct options include the answer, and no option has every answer ingredient', () => {
  expect(q.options).toHaveLength(OPTION_COUNT);
  expect(new Set(q.options.map((d) => d.id)).size).toBe(OPTION_COUNT);
  expect(q.options.some((d) => d.id === q.answer.id)).toBe(true);
  for (const d of q.options.filter((x) => x.id !== q.answer.id)) {
    expect(q.answer.keyIngredientIds.every((id) => d.keyIngredientIds.includes(id))).toBe(false);
  }
});

test('one more clue opens per wrong pick; all of them once it is over', () => {
  expect(shownClues(q, [])).toBe(1);
  expect(shownClues(q, wrong.slice(0, 2))).toBe(3);
  expect(quizState(q, wrong.slice(0, 2))).toBe('playing');
  expect(quizState(q, [wrong[0], q.answer.id])).toBe('solved');
  expect(shownClues(q, [q.answer.id])).toBe(q.clues.length);
  expect(quizState(q, wrong.slice(0, MAX_TRIES))).toBe('failed');
});

test('a guess is kept once, and nothing is added after the puzzle is over', () => {
  let r: QuizRecord = { days: {} };
  r = addGuess(r, q, wrong[0]);
  r = addGuess(r, q, wrong[0]);
  r = addGuess(r, q, q.answer.id);
  r = addGuess(r, q, wrong[1]);
  expect(r.days[DAY]).toEqual([wrong[0], q.answer.id]);
});

test('a broken or odd record reads as empty', () => {
  expect(parseQuizRecord(null)).toEqual({ days: {} });
  expect(parseQuizRecord('{')).toEqual({ days: {} });
  expect(parseQuizRecord(JSON.stringify({ days: { nope: ['a'], '2027-01-01': ['a', 3] } }))).toEqual({ days: { '2027-01-01': ['a'] } });
});

test('the streak counts solved days in a row, and today counts only once solved', () => {
  const solve = (r: QuizRecord, day: string) => addGuess(r, quizFor(cat, day)!, quizFor(cat, day)!.answer.id);
  let r: QuizRecord = { days: {} };
  r = solve(r, next(DAY, -4)); // 하루(-3) 끊긴 앞쪽 기록은 세지 않는다
  r = solve(r, next(DAY, -2));
  r = solve(r, next(DAY, -1));
  expect(quizStreak(cat, r, DAY)).toBe(2);
  r = solve(r, DAY);
  expect(quizStreak(cat, r, DAY)).toBe(3);
  const failed = quizFor(cat, next(DAY, 1))!;
  let f = r;
  for (const id of failed.options.filter((d) => d.id !== failed.answer.id).map((d) => d.id)) f = addGuess(f, failed, id);
  expect(quizStreak(cat, f, next(DAY, 1))).toBe(3);
  expect(quizStreak(cat, f, next(DAY, 2))).toBe(0);
});

test('the share text shows how it went without giving the answer away', () => {
  const t = quizShareText(q, [wrong[0], wrong[1], q.answer.id]);
  expect(t).toContain(`#${q.number} ■■■□□ 3번 만에 맞힘`);
  expect(t).not.toContain(q.answer.name);
  expect(quizShareText(q, [q.answer.id])).toContain('■□□□□ 첫 힌트에 맞힘!');
  expect(quizShareText(q, wrong.slice(0, MAX_TRIES))).toContain('■■■■■ 못 맞힘');
});
