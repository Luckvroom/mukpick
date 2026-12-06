import { recipeLinks } from './links';

test('links use exact formats', () => {
  const l = recipeLinks('김치찌개');
  expect(l.map((x) => x.provider)).toEqual(['10000recipe', 'youtube', 'naver']);
  expect(l[0].url).toBe('https://www.10000recipe.com/recipe/list.html?q=%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C');
  expect(l[1].url).toBe('https://www.youtube.com/results?search_query=%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C%20%EB%A0%88%EC%8B%9C%ED%94%BC');
  expect(l[2].url).toBe('https://search.naver.com/search.naver?query=%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C%20%EB%A0%88%EC%8B%9C%ED%94%BC');
  expect(l.map((x) => x.label)).toEqual(['만개의레시피에서 보기', '유튜브 영상 레시피', '네이버 레시피 검색']);
});
