// 대체 재료(/swap/버터-대신): "버터 대신", "굴소스 대신"처럼 요리하다 막혔을 때 찾는 말에 답하는 페이지.
// 바꿔 쓸 재료와 비율, 맛이 어떻게 달라지는지, 어울리는 요리를 적는다. 비율은 집에서 흔히 쓰는 어림값이다.
// ing 은 먹픽 재료 이름(있을 때만): 그 재료가 들어간 메뉴, 냉장고에 있는 대체 재료 표시, 쿠팡 링크에 쓴다.
import type { Catalog, Dish, Ingredient } from './types';

export const SWAP_PATH = '/swap';

export interface SwapOption {
  name: string;
  /** 먹픽 재료 이름(냉장고에 있는지 볼 때) */
  ing?: string;
  ratio: string;
  note: string;
  /** 어울리는 요리 */
  best: string;
}

export interface Swap {
  slug: string;
  /** 화면에 쓰는 이름 */
  name: string;
  /** 사람들이 찾는 이름(제목·주소). 없으면 name */
  word?: string;
  ing?: string;
  /** 요리에서 하는 일(한 줄) */
  role: string;
  options: SwapOption[];
  tip?: string;
}

const s = (name: string, rest: Omit<Swap, 'slug' | 'name'>): Swap => ({ slug: `${rest.word ?? name}-대신`, name, ...rest });

export const SWAPS: Swap[] = [
  s('버터', { ing: '버터', role: '고소한 향을 내고 기름 역할을 해요.', options: [
    { name: '식용유', ratio: '버터 10g → 식용유 2작은술', note: '볶음·부침은 그대로 바꿔도 돼요. 버터 향은 나지 않아요.', best: '볶음밥, 달걀 요리, 채소볶음' },
    { name: '올리브유', ratio: '버터 10g → 올리브유 2작은술', note: '향이 있어 파스타·구운 채소에 잘 어울려요. 빵을 구울 때는 식감이 달라져요.', best: '파스타, 구운 채소' },
    { name: '마가린', ratio: '1:1', note: '모양과 쓰임이 가장 비슷해요. 고소한 맛은 조금 덜해요.', best: '토스트, 빵 굽기' },
  ], tip: '가염 버터가 들어가는 요리를 기름으로 바꿀 때는 소금을 한 꼬집 더해요.' }),
  s('생크림', { ing: '생크림', role: '맛을 부드럽고 진하게 하고 소스를 걸쭉하게 해요.', options: [
    { name: '우유 + 버터', ing: '우유', ratio: '생크림 200ml → 우유 150ml + 녹인 버터 50g', note: '크림 파스타·수프에 좋아요. 휘핑(거품 내기)은 안 돼요.', best: '크림 파스타, 수프' },
    { name: '우유 + 밀가루', ing: '우유', ratio: '버터 1큰술에 밀가루 1큰술을 볶다가 우유 200ml', note: '걸쭉하게 만들어 줘요. 맛은 조금 가벼워요.', best: '크림소스, 그라탕' },
    { name: '우유 + 치즈', ing: '치즈', ratio: '우유 200ml + 슬라이스 치즈 1~2장', note: '녹이면 진해지고 짭짤해져요. 소금은 줄여요.', best: '크림 파스타, 리조또' },
  ] }),
  s('우유', { ing: '우유', role: '부드러운 맛과 수분을 더해요.', options: [
    { name: '두유', ratio: '1:1', note: '달지 않은 두유가 좋아요. 고소한 맛이 조금 나요.', best: '팬케이크, 수프, 크림소스' },
    { name: '생크림 + 물', ing: '생크림', ratio: '우유 200ml → 생크림 100ml + 물 100ml', note: '더 진하고 고소해요.', best: '수프, 크림 파스타' },
    { name: '물', ratio: '1:1', note: '반죽·찜에는 물로 바꿔도 돼요. 맛은 담백해져요.', best: '부침 반죽, 달걀찜' },
  ] }),
  s('달걀', { word: '계란', ing: '달걀', role: '반죽을 묶어 주고 고소함과 부드러움을 더해요.', options: [
    { name: '전분물', ratio: '달걀 1개 → 전분 1큰술 + 물 3큰술', note: '부침·튀김 반죽을 묶어 줘요. 고소한 맛은 없어요.', best: '전, 튀김옷' },
    { name: '마요네즈', ing: '마요네즈', ratio: '반죽 속 달걀 1개 → 마요네즈 1큰술', note: '반죽이 촉촉하고 고소해져요. 마요네즈에도 달걀이 들어 있어요.', best: '부침개, 머핀' },
    { name: '바나나', ing: '바나나', ratio: '달걀 1개 → 으깬 바나나 ½개', note: '단맛이 있어 팬케이크·빵에만 써요.', best: '팬케이크, 머핀' },
    { name: '두부', ing: '두부', ratio: '달걀 2개 → 두부 100g 으깨서', note: '스크램블·덮밥 토핑 대신 볶아요.', best: '스크램블, 덮밥' },
  ] }),
  s('굴소스', { ing: '굴소스', role: '짭짤한 감칠맛과 윤기를 더해요.', options: [
    { name: '간장 + 설탕', ratio: '굴소스 1큰술 → 간장 1큰술 + 설탕 ⅓작은술', note: '가장 쉬운 대신이에요. 감칠맛은 조금 덜해요.', best: '볶음밥, 채소볶음' },
    { name: '간장 + 올리고당', ratio: '굴소스 1큰술 → 간장 1큰술 + 올리고당 ½작은술', note: '윤기가 나서 볶음 겉면이 반짝여요.', best: '고기볶음, 조림' },
    { name: '액젓 + 설탕', ratio: '굴소스 1큰술 → 액젓 1작은술 + 설탕 약간', note: '감칠맛이 강하니 조금씩 넣으며 맛을 봐요.', best: '볶음국수, 볶음밥' },
  ] }),
  s('고추장', { ing: '고추장', role: '매콤달콤한 맛과 걸쭉함을 내요.', options: [
    { name: '고춧가루 + 간장 + 올리고당', ratio: '고추장 1큰술 → 고춧가루 1큰술 + 간장 ½큰술 + 올리고당 ½큰술', note: '볶음·무침에 좋아요. 발효된 깊은 맛은 덜해요.', best: '제육볶음, 떡볶이' },
    { name: '고춧가루 + 된장', ing: '된장', ratio: '고추장 1큰술 → 고춧가루 1큰술 + 된장 ½작은술 + 설탕 ½작은술', note: '된장이 발효된 맛을 채워 줘요.', best: '찌개, 무침' },
    { name: '쌈장', ratio: '고추장 1큰술 → 쌈장 ⅔큰술', note: '된장 맛이 나고 짜니 조금 적게 넣어요.', best: '비빔밥, 볶음' },
  ] }),
  s('토마토소스', { ing: '토마토소스', role: '새콤한 토마토 맛과 국물을 내요.', options: [
    { name: '생토마토', ing: '토마토', ratio: '토마토소스 1컵 → 토마토 2개를 다져 10분 졸이기', note: '신선한 맛이 나요. 소금·설탕을 조금 넣어요.', best: '파스타, 스튜' },
    { name: '케첩 + 물', ing: '케첩', ratio: '토마토소스 1컵 → 케첩 ½컵 + 물 ½컵', note: '달아지니 설탕은 넣지 않아요.', best: '오므라이스 소스, 미트볼' },
    { name: '토마토 페이스트 + 물', ratio: '토마토소스 1컵 → 페이스트 2큰술 + 물 ½컵', note: '맛이 진해요. 소금으로 간을 맞춰요.', best: '파스타, 카레' },
  ] }),
  s('케첩', { ing: '케첩', role: '새콤달콤한 맛을 내요.', options: [
    { name: '토마토소스 + 설탕 + 식초', ing: '토마토소스', ratio: '케첩 2큰술 → 토마토소스 2큰술 + 설탕 ½작은술 + 식초 ½작은술', note: '조금 졸이면 더 비슷해져요.', best: '오므라이스, 볶음밥' },
    { name: '토마토 페이스트 + 설탕 + 식초', ratio: '케첩 2큰술 → 페이스트 1큰술 + 물 1큰술 + 설탕·식초 약간', note: '토마토 맛이 진해요.', best: '소스, 떡볶이' },
  ] }),
  s('마요네즈', { ing: '마요네즈', role: '고소하고 부드럽게 버무려 줘요.', options: [
    { name: '플레인 요거트', ing: '요거트', ratio: '1:1', note: '더 가볍고 새콤해요. 샐러드·소스에 좋아요.', best: '감자 샐러드, 샌드위치' },
    { name: '아보카도', ing: '아보카도', ratio: '1:1 (으깨서)', note: '고소하고 부드러워요. 색이 초록으로 바뀌어요.', best: '샌드위치, 샐러드' },
  ] }),
  s('빵가루', { ing: '빵가루', role: '튀김옷을 바삭하게 해요.', options: [
    { name: '식빵', ing: '식빵', ratio: '식빵 1장을 갈면 빵가루 약 ½컵', note: '마른 팬에 볶거나 말리면 더 바삭해요.', best: '돈가스, 고로케' },
    { name: '크래커·콘플레이크', ratio: '1:1 (부숴서)', note: '더 바삭해요. 크래커는 짭짤, 콘플레이크는 달콤해요.', best: '치킨, 돈가스' },
    { name: '밀가루 + 전분', ing: '밀가루', ratio: '밀가루 2 : 전분 1', note: '빵가루의 거친 식감은 없지만 바삭한 튀김옷이 돼요.', best: '튀김, 가라아게' },
  ] }),
  s('밀가루', { ing: '밀가루', role: '반죽과 튀김옷의 뼈대가 돼요.', options: [
    { name: '부침가루·튀김가루', ratio: '1:1', note: '간이 되어 있으니 소금은 줄여요.', best: '전, 튀김' },
    { name: '쌀가루', ratio: '1:1', note: '쫄깃하고 덜 눅눅해요.', best: '전, 튀김' },
    { name: '전분', ratio: '밀가루와 반반 섞어서', note: '더 바삭해지지만 전분만 쓰면 쉽게 부서져요.', best: '튀김, 부침' },
  ] }),
  s('꿀', { ing: '꿀', role: '단맛과 윤기를 더해요.', options: [
    { name: '올리고당·물엿', ratio: '1:1', note: '단맛이 조금 약하고 향은 없어요.', best: '조림, 소스' },
    { name: '설탕', ratio: '꿀 1큰술 → 설탕 1큰술 + 물 1작은술', note: '물에 녹여서 넣어요.', best: '드레싱, 양념' },
    { name: '메이플시럽', ratio: '1:1', note: '향이 있어 팬케이크·요거트에 잘 어울려요.', best: '팬케이크, 요거트' },
  ] }),
  s('대파', { ing: '대파', role: '향을 내고 잡내를 잡아요.', options: [
    { name: '쪽파', ratio: '1:1', note: '향이 순해요. 마지막에 넣어요.', best: '국, 볶음밥, 고명' },
    { name: '양파', ing: '양파', ratio: '대파 ½대 → 양파 ¼개', note: '볶음·찌개에서 단맛과 향을 내요. 고명으로는 어울리지 않아요.', best: '볶음, 찌개' },
    { name: '부추', ing: '부추', ratio: '대파보다 조금 적게', note: '향이 강해요. 불을 끄기 직전에 넣어요.', best: '찌개, 전' },
  ] }),
  s('양파', { ing: '양파', role: '볶으면 단맛을 내고 맛의 바탕이 돼요.', options: [
    { name: '대파 흰 부분', ing: '대파', ratio: '양파 ½개 → 대파 흰 부분 1대', note: '단맛은 덜하고 향이 강해요.', best: '볶음, 찌개' },
    { name: '양배추', ing: '양배추', ratio: '양파 ½개 → 양배추 잎 2장', note: '볶으면 단맛이 나요.', best: '볶음, 카레' },
    { name: '양파가루', ratio: '양파 ½개 → 양파가루 1작은술', note: '소스·고기 밑간에 좋아요. 식감은 없어요.', best: '소스, 밑간' },
  ] }),
  s('레몬즙', { ing: '레몬', role: '상큼한 신맛과 향을 내요.', options: [
    { name: '식초', ratio: '레몬즙 1큰술 → 식초 2작은술', note: '신맛은 비슷하고 향은 없어요.', best: '드레싱, 무침' },
    { name: '라임즙', ratio: '1:1', note: '향이 조금 더 쌉쌀해요.', best: '드레싱, 해산물' },
    { name: '매실청', ratio: '1:1 (설탕은 빼요)', note: '새콤달콤해져요.', best: '무침, 드레싱' },
  ] }),
  s('맛술', { role: '잡내를 없애고 은은한 단맛을 내요.', options: [
    { name: '소주·청주 + 설탕', ratio: '맛술 1큰술 → 소주 1큰술 + 설탕 ½작은술', note: '가장 비슷해요. 끓이면 술 맛은 날아가요.', best: '고기 밑간, 조림' },
    { name: '화이트와인', ratio: '1:1 + 설탕 약간', note: '양식 요리에 잘 어울려요.', best: '해산물, 크림소스' },
    { name: '설탕물', ratio: '맛술 1큰술 → 물 1큰술 + 설탕 ½작은술', note: '술이 없을 때 써요. 잡내를 잡는 힘이 약하니 후추나 생강을 조금 더해요.', best: '조림, 볶음' },
  ] }),
  s('설탕', { role: '단맛을 내고 짠맛·신맛을 둥글게 해요.', options: [
    { name: '올리고당·물엿', ratio: '설탕 1큰술 → 올리고당 1½큰술', note: '단맛이 약해 조금 더 넣어요. 윤기가 나요.', best: '조림, 볶음' },
    { name: '꿀', ing: '꿀', ratio: '설탕 1큰술 → 꿀 ⅔큰술', note: '단맛이 강하고 쉽게 타요. 불을 조금 줄여요.', best: '드레싱, 고기 양념' },
    { name: '매실청', ratio: '설탕 1큰술 → 매실청 1½큰술', note: '새콤한 맛이 더해져요.', best: '무침, 양념' },
  ] }),
  s('간장', { role: '짠맛과 감칠맛, 색을 내요.', options: [
    { name: '소금 + 물', ratio: '간장 1큰술 → 소금 ⅓작은술 + 물 1큰술', note: '짠맛만 내고 색과 감칠맛은 없어요.', best: '국, 나물' },
    { name: '액젓', ratio: '간장 1큰술 → 액젓 2작은술', note: '더 짜고 감칠맛이 강해요. 조금씩 넣어요.', best: '국, 무침, 볶음' },
    { name: '쯔유', ratio: '1:1 (물에 타지 않은 것)', note: '달고 감칠맛이 있어요.', best: '덮밥, 우동' },
    { name: '굴소스 + 물', ing: '굴소스', ratio: '간장 1큰술 → 굴소스 ½큰술 + 물 ½큰술', note: '진하고 달아요.', best: '볶음, 볶음밥' },
  ] }),
  s('참기름', { role: '고소한 향을 더해요.', options: [
    { name: '들기름', ratio: '1:1', note: '향은 다르지만 고소해요. 나물·비빔밥에 잘 어울려요.', best: '나물, 비빔밥' },
    { name: '볶은 깨', ratio: '참기름 1작은술 → 깨 1큰술 갈아서', note: '기름 없이 고소함을 내요.', best: '무침, 나물' },
    { name: '식용유 + 깨', ratio: '식용유 1작은술 + 간 깨 1작은술', note: '볶음에 써요.', best: '볶음밥, 볶음' },
  ] }),
  s('식초', { role: '새콤한 맛을 내고 맛을 깔끔하게 해요.', options: [
    { name: '레몬즙', ing: '레몬', ratio: '1:1', note: '향이 상큼해요.', best: '드레싱, 무침' },
    { name: '매실청', ratio: '식초 1큰술 → 매실청 1큰술 (설탕은 줄여요)', note: '새콤달콤해져요.', best: '무침, 냉국' },
    { name: '다른 식초', ratio: '1:1', note: '사과식초·현미식초·양조식초는 서로 바꿔 써도 돼요.', best: '모든 요리' },
  ] }),
  s('전분', { role: '국물을 걸쭉하게 하고 튀김옷을 바삭하게 해요.', options: [
    { name: '밀가루', ing: '밀가루', ratio: '전분 1큰술 → 밀가루 2큰술', note: '걸쭉하게 하는 힘이 약해 두 배 넣어요. 덜 투명해요.', best: '소스, 찌개' },
    { name: '찹쌀가루', ratio: '1:1', note: '쫄깃하고 걸쭉해져요.', best: '소스, 반죽' },
    { name: '감자전분·옥수수전분', ratio: '1:1', note: '전분끼리는 서로 바꿔 써도 돼요.', best: '모든 요리' },
  ] }),
  s('다진 마늘', { word: '다진마늘', ing: '마늘', role: '향을 내고 잡내를 잡아요.', options: [
    { name: '통마늘', ing: '마늘', ratio: '다진 마늘 1작은술 → 마늘 1쪽', note: '칼등으로 으깬 뒤 다져요.', best: '모든 요리' },
    { name: '마늘가루', ratio: '다진 마늘 1작은술 → 마늘가루 ¼작은술', note: '볶음·밑간에 좋아요. 쉽게 타요.', best: '밑간, 볶음' },
    { name: '대파 흰 부분', ing: '대파', ratio: '다진 마늘 1작은술 → 다진 대파 1큰술', note: '마늘 향은 없지만 향을 채워 줘요.', best: '볶음, 국' },
  ] }),
];

export const swapWord = (x: Swap) => x.word ?? x.name;
export const swapPath = (slug: string) => `${SWAP_PATH}/${encodeURIComponent(slug)}`;
export const findSwap = (slug: string | undefined) => SWAPS.find((x) => x.slug === slug);
/** 검색 제목: "버터 대신 쓸 수 있는 재료 3가지 · 비율과 맛 차이 | 먹픽" */
export const swapTitle = (x: Swap) => `${swapWord(x)} 대신 쓸 수 있는 재료 ${x.options.length}가지 · 비율과 맛 차이 | 먹픽`;
export const swapDesc = (x: Swap) =>
  `${swapWord(x)}${hasBatchim(swapWord(x)) ? '이' : '가'} 없을 때 ${x.options.map((o) => o.name).join(', ')} 등으로 바꾸는 비율과 맛 차이를 정리했어요. ${swapWord(x)}${hasBatchim(swapWord(x)) ? '은' : '는'} ${x.role}`;

/** 받침에 맞는 조사: josa('버터', '이', '가') → '가' */
export const josa = (word: string, withFinal: string, without: string) => (hasBatchim(word) ? withFinal : without);

function hasBatchim(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}

/** 이름(또는 다른 이름)으로 먹픽 재료를 찾는다 */
export function ingredientByName(c: Catalog, name: string | undefined): Ingredient | undefined {
  if (!name) return undefined;
  const id = c.ingredients.find((i) => i.name === name)?.id ?? c.aliases[name];
  return c.ingredients.find((i) => i.id === id && i.isActive);
}

/** 이 재료가 들어가는 메뉴(주재료 먼저, 이름순) */
export function swapDishes(c: Catalog, x: Swap): Dish[] {
  const i = ingredientByName(c, x.ing);
  if (!i) return [];
  const active = c.dishes.filter((d) => d.isActive);
  const key = active.filter((d) => d.keyIngredientIds.includes(i.id));
  const opt = active.filter((d) => !d.keyIngredientIds.includes(i.id) && d.optionalIngredientIds.includes(i.id));
  return [...key, ...opt];
}

/** 먹픽 재료 id → 그 재료의 대체 재료 페이지(메뉴 페이지에서 "없을 때" 링크) */
export function swapsByIngredient(c: Catalog): Map<string, Swap> {
  const out = new Map<string, Swap>();
  for (const x of SWAPS) {
    const i = ingredientByName(c, x.ing);
    if (i && !out.has(i.id)) out.set(i.id, x);
  }
  return out;
}
