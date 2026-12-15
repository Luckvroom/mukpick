export type RecipeProvider = '10000recipe' | 'youtube' | 'naver';

/** label: 버튼 글. short: 좁은 휴대폰 화면에서 쓰는 짧은 글 */
export function recipeLinks(dishName: string): { provider: RecipeProvider; label: string; short: string; url: string }[] {
  const q = encodeURIComponent(dishName);
  const qr = encodeURIComponent(`${dishName} 레시피`);
  return [
    { provider: '10000recipe', label: '만개의레시피에서 보기', short: '만개의레시피', url: `https://www.10000recipe.com/recipe/list.html?q=${q}` },
    { provider: 'youtube', label: '유튜브 영상 레시피', short: '유튜브', url: `https://www.youtube.com/results?search_query=${qr}` },
    { provider: 'naver', label: '네이버 레시피 검색', short: '네이버', url: `https://search.naver.com/search.naver?query=${qr}` },
  ];
}
