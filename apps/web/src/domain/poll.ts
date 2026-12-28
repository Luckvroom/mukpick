// 같이 고르기 투표(/vote): 메뉴 2~4개로 링크를 만들어 가족·연인·룸메이트에게 보내고,
// 받은 사람은 가입 없이 눌러서 투표한다. 투표는 서버(get_poll·create_poll·vote_poll)에 있고,
// 같은 기기는 무작위 번호(voter) 하나로 한 표만 낸다(다시 누르면 바뀐다).
import type { Dish } from './types';

export const VOTE_PATH = '/vote';
export const votePath = (id: string) => `${VOTE_PATH}/${id}`;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 4;
export const MAX_QUESTION = 40;
/** 고르기만 하면 되는 질문(직접 쓸 수도 있다) */
export const QUESTIONS = ['오늘 저녁 뭐 먹지?', '내일 점심 뭐 먹지?', '이번 주말에 뭐 해 먹을까?', '야식 뭐 먹을까?'];

export interface Poll {
  id: string;
  question: string;
  dishIds: string[];
  closesAt: string;
  closed: boolean;
  /** 메뉴 id → 표 수(표가 없는 메뉴는 빠질 수 있다) */
  counts: Record<string, number>;
  /** 이 기기가 고른 메뉴 */
  mine: string | null;
}

const isUuid = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f-]{36}$/i.test(s);
export const isPollId = isUuid;

/** 서버가 준 값을 확인해 Poll 로 바꾼다. 모양이 다르면 null */
export function parsePoll(v: unknown): Poll | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (!isUuid(o.id) || typeof o.question !== 'string' || !Array.isArray(o.dishIds) || !o.dishIds.every(isUuid)) return null;
  const counts: Record<string, number> = {};
  if (o.counts && typeof o.counts === 'object') {
    for (const [k, n] of Object.entries(o.counts as Record<string, unknown>)) if (typeof n === 'number' && n > 0) counts[k] = n;
  }
  return {
    id: o.id, question: o.question, dishIds: o.dishIds, closesAt: typeof o.closesAt === 'string' ? o.closesAt : '',
    closed: o.closed === true, counts, mine: isUuid(o.mine) ? o.mine : null,
  };
}

export interface Tally { dish: Dish; votes: number; pct: number; mine: boolean; leader: boolean }

/** 보기 순서대로 표 수·비율. 표가 가장 많은 메뉴(같으면 여럿)가 leader. 표가 하나도 없으면 leader 없음 */
export function tally(p: Poll, dishes: Map<string, Dish>): Tally[] {
  const rows = p.dishIds.map((id) => dishes.get(id)).filter((d): d is Dish => !!d).map((dish) => ({ dish, votes: p.counts[dish.id] ?? 0 }));
  const total = rows.reduce((s, r) => s + r.votes, 0);
  const top = Math.max(0, ...rows.map((r) => r.votes));
  return rows.map((r) => ({ ...r, pct: total ? Math.round((r.votes / total) * 100) : 0, mine: p.mine === r.dish.id, leader: top > 0 && r.votes === top }));
}

export const totalVotes = (p: Poll) => Object.values(p.counts).reduce((s, n) => s + n, 0);

/** 공유 글: 질문과 보기 이름. 받은 사람이 링크를 열기 전에도 무엇을 고르는지 알 수 있게 */
export function pollShareText(question: string, names: string[]): string {
  return `${question} 투표해 줘!\n${names.join(' / ')}`;
}
