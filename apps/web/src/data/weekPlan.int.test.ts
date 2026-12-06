import { planWeek } from '../domain/weekly';
import { cat, ids } from '../test/catalog';
import { anonClient } from '../test/localSupabase';
import { fetchWeekPlan, type WeekRpc } from './weekPlan';

const sb = anonClient();
const rpc: WeekRpc = async (args) => {
  const { data, error } = await sb.rpc('weekly_plan', args);
  return { data: data as never, error };
};

test('server plan maps to the same day plans as device', async () => {
  const fridge = ids('양파', '대파', '당근', '돼지고기', '달걀', '두부', '김치');
  const server = await fetchWeekPlan(cat, fridge, '2026-11-30', 'seed', {}, rpc);
  expect(server).toEqual(planWeek(cat, fridge, '2026-11-30', 'seed', {}));
});
