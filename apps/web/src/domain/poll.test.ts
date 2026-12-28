import { cat, dishByName } from '../test/catalog';
import { parsePoll, pollShareText, tally, totalVotes, type Poll } from './poll';

const [a, b, c] = ['김치찌개', '된장찌개', '제육볶음'].map(dishByName);
const dishes = new Map(cat.dishes.map((d) => [d.id, d]));
const poll = (over: Partial<Poll> = {}): Poll => ({
  id: '11111111-1111-4111-8111-111111111111', question: '오늘 저녁 뭐 먹지?', dishIds: [a.id, b.id, c.id],
  closesAt: '2027-01-01T00:00:00Z', closed: false, counts: {}, mine: null, ...over,
});

test('reads what the server sends and refuses odd shapes', () => {
  const raw = { ...poll(), counts: { [a.id]: 2, [b.id]: 0 }, mine: b.id };
  expect(parsePoll(raw)).toEqual({ ...poll(), counts: { [a.id]: 2 }, mine: b.id });
  expect(parsePoll(null)).toBeNull();
  expect(parsePoll({ ...raw, id: 'x' })).toBeNull();
  expect(parsePoll({ ...raw, dishIds: ['x'] })).toBeNull();
  expect(parsePoll({ ...raw, mine: null })?.mine).toBeNull();
});

test('tally keeps option order, gives percents and marks my vote and the leader', () => {
  const t = tally(poll({ counts: { [a.id]: 1, [c.id]: 3 }, mine: a.id }), dishes);
  expect(t.map((r) => [r.dish.name, r.votes, r.pct, r.mine, r.leader])).toEqual([
    ['김치찌개', 1, 25, true, false], ['된장찌개', 0, 0, false, false], ['제육볶음', 3, 75, false, true],
  ]);
  expect(totalVotes(poll({ counts: { [a.id]: 1, [c.id]: 3 } }))).toBe(4);
});

test('a tie has several leaders, and no votes means no leader', () => {
  expect(tally(poll({ counts: { [a.id]: 2, [b.id]: 2 } }), dishes).filter((r) => r.leader)).toHaveLength(2);
  expect(tally(poll(), dishes).some((r) => r.leader)).toBe(false);
});

test('share text asks for a vote and lists the menus', () => {
  expect(pollShareText('오늘 저녁 뭐 먹지?', ['김치찌개', '된장찌개'])).toBe('오늘 저녁 뭐 먹지? 투표해 줘!\n김치찌개 / 된장찌개');
});
