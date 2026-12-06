export type RecipeProvider = '10000recipe' | 'youtube' | 'naver';

export function recipeLinks(dishName: string): { provider: RecipeProvider; label: string; url: string }[] {
  const q = encodeURIComponent(dishName);
  const qr = encodeURIComponent(`${dishName} 레시피`);
  return [
    { provider: '10000recipe', label: '만개의레시피에서 보기', url: `https://www.10000recipe.com/recipe/list.html?q=${q}` },
    { provider: 'youtube', label: '유튜브 영상 레시피', url: `https://www.youtube.com/results?search_query=${qr}` },
    { provider: 'naver', label: '네이버 레시피 검색', url: `https://search.naver.com/search.naver?query=${qr}` },
  ];
}
