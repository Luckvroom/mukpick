// 오늘의 메뉴 맞히기(/quiz): 하루에 한 문제, 모두가 같은 문제를 푼다. 재료가 하나씩 열리고
// 보기 6개 중에서 정답 메뉴를 고른다(글자 입력 없음). 틀릴 때마다 힌트가 하나 더 열린다.
// 정답은 날짜(한국 시간)만으로 정해지므로 로그인·서버가 없어도 모든 기기에서 같은 문제가 나온다.
import { fnv1a32 } from './hash';
import type { Catalog, Dish, Ingredient } from './types';

export const QUIZ_PATH = '/quiz';
/** 1번 문제가 나온 날(한국 날짜) */
export const QUIZ_START = '2026-12-28';
export const MAX_TRIES = 5;
export const OPTION_COUNT = 6;
/** 힌트로 쓰려면 주재료가 이만큼은 있어야 한다 */
const MIN_INGREDIENTS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** 그날 문제 번호(1부터). 시작 전 날짜는 1 */
export function quizNumber(day: string): number {
  const n = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${QUIZ_START}T00:00:00Z`)) / DAY_MS) + 1;
  return Math.max(1, n);
}

/** 같은 씨앗이면 같은 순서를 내는 난수(mulberry32) */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 문제로 낼 수 있는 메뉴. 메뉴마다 고정된 값으로 줄 세워, 한 바퀴 도는 동안 같은 메뉴가 다시 나오지 않는다 */
export function quizDishes(c: Catalog): Dish[] {
  const ing = new Set(c.ingredients.map((i) => i.id));
  return c.dishes
    .filter((d) => d.isActive && d.keyIngredientIds.filter((id) => ing.has(id)).length >= MIN_INGREDIENTS)
    .sort((a, b) => fnv1a32(`quiz:${a.id}`) - fnv1a32(`quiz:${b.id}`) || a.id.localeCompare(b.id));
}

export type Clue =
  | { kind: 'ingredient'; ingredient: Ingredient }
  | { kind: 'text'; label: string; value: string };

export interface Quiz {
  day: string;
  number: number;
  answer: Dish;
  /** 앞에서부터 하나씩 연다. 흔한 재료 → 드문 재료 → 종류 → 칼로리 */
  clues: Clue[];
  /** 정답이 들어 있는 보기(섞인 순서) */
  options: Dish[];
}

/** 메뉴 몇 개에 들어가는 재료인지(많을수록 흔한 재료) */
function usage(c: Catalog): Map<string, number> {
  const n = new Map<string, number>();
  for (const d of c.dishes) if (d.isActive) for (const id of d.keyIngredientIds) n.set(id, (n.get(id) ?? 0) + 1);
  return n;
}

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 그날의 문제. 낼 메뉴가 없으면 null */
export function quizFor(c: Catalog, day: string): Quiz | null {
  const pool = quizDishes(c);
  if (pool.length === 0) return null;
  const number = quizNumber(day);
  const answer = pool[(number - 1) % pool.length];
  const byId = new Map(c.ingredients.map((i) => [i.id, i]));
  const used = usage(c);
  const ings = answer.keyIngredientIds.map((id) => byId.get(id)).filter((i): i is Ingredient => !!i)
    .sort((a, b) => (used.get(b.id) ?? 0) - (used.get(a.id) ?? 0) || a.sort - b.sort);
  const category = c.categories.find((x) => x.id === answer.categoryId)?.name;
  const clues: Clue[] = [
    ...ings.map((ingredient) => ({ kind: 'ingredient' as const, ingredient })),
    ...(category ? [{ kind: 'text' as const, label: '종류', value: category }] : []),
    { kind: 'text', label: '1인분', value: `약 ${answer.kcalPerServing}kcal` },
  ];

  // 헷갈리는 보기: 첫 힌트 재료가 들어 있고 정답과 재료가 많이 겹치는 메뉴. 정답 재료를 전부 가진 메뉴는
  // 힌트로 가려낼 수 없으니 뺀다
  const key = new Set(answer.keyIngredientIds);
  const first = ings[0]?.id;
  const rnd = seeded(fnv1a32(`quiz-options:${day}`));
  const decoys = shuffle(c.dishes.filter((d) => d.isActive && d.id !== answer.id && d.name !== answer.name), rnd)
    .filter((d) => !answer.keyIngredientIds.every((id) => d.keyIngredientIds.includes(id)))
    .map((d) => ({ d, score: (d.keyIngredientIds.includes(first ?? '') ? 10 : 0) + d.keyIngredientIds.filter((id) => key.has(id)).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, OPTION_COUNT - 1)
    .map((x) => x.d);
  return { day, number, answer, clues, options: shuffle([answer, ...decoys], rnd) };
}

/** 지금까지 연 힌트 수: 처음 1개, 틀릴 때마다 1개씩, 끝나면 전부 */
export function shownClues(q: Quiz, guesses: string[]): number {
  if (quizState(q, guesses) !== 'playing') return q.clues.length;
  return Math.min(q.clues.length, 1 + guesses.length);
}

export type QuizState = 'playing' | 'solved' | 'failed';

export function quizState(q: Quiz, guesses: string[]): QuizState {
  if (guesses.includes(q.answer.id)) return 'solved';
  return guesses.length >= MAX_TRIES ? 'failed' : 'playing';
}

/** 기기에 남기는 기록: 날짜별로 고른 보기 */
export interface QuizRecord { days: Record<string, string[]> }

export const QUIZ_KEY = 'quiz.record';
/** 이만큼 지난 기록은 지운다(연속 기록에는 충분) */
const KEEP_DAYS = 400;

export function parseQuizRecord(raw: string | null): QuizRecord {
  try {
    const v = JSON.parse(raw ?? '') as Partial<QuizRecord>;
    if (v && typeof v.days === 'object' && v.days) {
      const days: Record<string, string[]> = {};
      for (const [d, g] of Object.entries(v.days)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Array.isArray(g)) days[d] = g.filter((x): x is string => typeof x === 'string').slice(0, MAX_TRIES);
      }
      return { days };
    }
  } catch { /* 빈 기록 */ }
  return { days: {} };
}

/** 오늘 고른 보기를 더한다. 이미 골랐거나 끝난 문제면 그대로 */
export function addGuess(r: QuizRecord, q: Quiz, dishId: string): QuizRecord {
  const now = r.days[q.day] ?? [];
  if (now.includes(dishId) || quizState(q, now) !== 'playing') return r;
  const keep = new Date(Date.parse(`${q.day}T00:00:00Z`) - KEEP_DAYS * DAY_MS).toISOString().slice(0, 10);
  const days = Object.fromEntries(Object.entries(r.days).filter(([d]) => d >= keep));
  return { days: { ...days, [q.day]: [...now, dishId] } };
}

const prevDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);

/**
 * 연속으로 맞힌 날 수. 오늘을 아직 안 풀었으면 어제까지를 센다(오늘 풀면 이어진다).
 * 맞혔는지는 그날 정답을 다시 계산해서 본다
 */
export function quizStreak(c: Catalog, r: QuizRecord, today: string): number {
  const solved = (day: string) => {
    const g = r.days[day];
    const q = g?.length ? quizFor(c, day) : null;
    return !!q && quizState(q, g) === 'solved';
  };
  let day = solved(today) ? today : prevDay(today);
  let n = 0;
  while (solved(day)) { n++; day = prevDay(day); }
  return n;
}

/** 공유 글. 정답은 적지 않는다(받은 사람이 직접 풀 수 있게) */
export function quizShareText(q: Quiz, guesses: string[]): string {
  const state = quizState(q, guesses);
  const used = state === 'solved' ? guesses.indexOf(q.answer.id) + 1 : guesses.length;
  const boxes = '■'.repeat(used) + '□'.repeat(MAX_TRIES - used);
  const how = state === 'solved' ? (used === 1 ? '첫 힌트에 맞힘!' : `${used}번 만에 맞힘`) : '못 맞힘';
  return `먹픽 오늘의 메뉴 #${q.number} ${boxes} ${how}\n재료만 보고 무슨 메뉴인지 맞혀 보세요`;
}
