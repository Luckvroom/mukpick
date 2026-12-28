import { createContext, useContext } from 'react';
import { parsePoll, type Poll } from '../domain/poll';
import { supabase } from './supabase';

/** 같이 고르기 투표를 만들고 읽고 투표한다. 화면은 이 모양에만 기대고, 테스트·로컬 미리보기는 다른 구현을 넣는다 */
export interface PollApi {
  create(question: string, dishIds: string[]): Promise<string>;
  get(id: string, voter: string): Promise<Poll | null>;
  vote(id: string, voter: string, dishId: string): Promise<Poll | null>;
}

const fail = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export const remotePolls: PollApi = {
  async create(question, dishIds) {
    const { data, error } = await supabase.rpc('create_poll', { p_question: question, p_dish_ids: dishIds });
    fail(error);
    return data as string;
  },
  async get(id, voter) {
    const { data, error } = await supabase.rpc('get_poll', { p_id: id, p_voter: voter });
    fail(error);
    return parsePoll(data);
  },
  async vote(id, voter, dishId) {
    const { data, error } = await supabase.rpc('vote_poll', { p_id: id, p_voter: voter, p_dish_id: dishId });
    fail(error);
    return parsePoll(data);
  },
};

interface Stored { question: string; dishIds: string[]; closesAt: string; votes: Record<string, string> }
const LOCAL_KEY = 'vote.local';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 서버 없이 이 기기 안에만 투표를 두는 구현. 로컬 미리보기(e2e 빌드)와 테스트에서만 쓴다.
 * 다른 기기와 나눌 수 없으므로 운영 빌드에서는 쓰지 않는다
 */
export function localPolls(storage: Storage = localStorage, now: () => number = Date.now): PollApi {
  const read = (): Record<string, Stored> => { try { return JSON.parse(storage.getItem(LOCAL_KEY) ?? '{}') as Record<string, Stored>; } catch { return {}; } };
  const write = (all: Record<string, Stored>) => storage.setItem(LOCAL_KEY, JSON.stringify(all));
  const view = (id: string, s: Stored, voter: string): Poll => {
    const counts: Record<string, number> = {};
    for (const d of Object.values(s.votes)) counts[d] = (counts[d] ?? 0) + 1;
    return { id, question: s.question, dishIds: s.dishIds, closesAt: s.closesAt, closed: Date.parse(s.closesAt) <= now(), counts, mine: s.votes[voter] ?? null };
  };
  return {
    async create(question, dishIds) {
      const id = crypto.randomUUID();
      write({ ...read(), [id]: { question: question.trim(), dishIds, closesAt: new Date(now() + 3 * DAY_MS).toISOString(), votes: {} } });
      return id;
    },
    async get(id, voter) {
      const s = read()[id];
      return s ? view(id, s, voter) : null;
    },
    async vote(id, voter, dishId) {
      const all = read();
      const s = all[id];
      if (!s) return null;
      if (Date.parse(s.closesAt) > now() && s.dishIds.includes(dishId)) {
        s.votes[voter] = dishId;
        write(all);
      }
      return view(id, s, voter);
    },
  };
}

const defaultApi: PollApi = import.meta.env.MODE === 'e2e' ? localPolls() : remotePolls;
export const PollApiContext = createContext<PollApi>(defaultApi);
export const usePollApi = () => useContext(PollApiContext);

const VOTER_KEY = 'vote.voter';
/** 이 기기의 투표 번호(무작위). 처음 투표할 때 만들어 기기에 둔다 */
export function voterId(storage: Storage = localStorage): string {
  try {
    const have = storage.getItem(VOTER_KEY);
    if (have && /^[0-9a-f-]{36}$/i.test(have)) return have;
    const id = crypto.randomUUID();
    storage.setItem(VOTER_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
