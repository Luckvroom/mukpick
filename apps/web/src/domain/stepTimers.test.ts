import { clock, stepTimers } from './stepTimers';

test('finds minutes, seconds and hours in a step', () => {
  expect(stepTimers('물 2컵을 붓고 양파를 넣어 중불에서 15분 끓여요.')).toEqual([{ seconds: 900, label: '15분' }]);
  expect(stepTimers('30초만 데쳐요.')).toEqual([{ seconds: 30, label: '30초' }]);
  expect(stepTimers('약불에서 1시간 졸여요.')).toEqual([{ seconds: 3600, label: '1시간' }]);
});

test('a range uses the longer time', () => {
  expect(stepTimers('두부와 대파를 넣고 2~3분 끓여 마무리해요.')).toEqual([{ seconds: 180, label: '2~3분' }]);
});

test('several times in one step, each once', () => {
  expect(stepTimers('감자를 먼저 넣어 5분 끓이고, 애호박을 넣어 5분 더, 불을 끄고 10분 뜸 들여요.'))
    .toEqual([{ seconds: 300, label: '5분' }, { seconds: 600, label: '10분' }]);
});

test('fractions and servings are not times', () => {
  expect(stepTimers('달걀물의 3분의 1을 부어요.')).toEqual([]);
  expect(stepTimers('2인분 기준이에요. 밥 1공기.')).toEqual([]);
  expect(stepTimers('고기를 하룻밤 재워요.')).toEqual([]);
  expect(stepTimers('냉장고에서 24시간 숙성해요.')).toEqual([]);
});

test('clock shows minutes and seconds, hours when needed', () => {
  expect(clock(725)).toBe('12:05');
  expect(clock(0.2)).toBe('0:01');
  expect(clock(-3)).toBe('0:00');
  expect(clock(3725)).toBe('1:02:05');
});
