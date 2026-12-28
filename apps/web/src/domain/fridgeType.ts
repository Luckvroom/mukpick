// 냉장고 유형 테스트(/test): 냉장고 재료를 누르면 "계란 장인형" 같은 유형이 나온다. 결과 주소에 재료 이름을 담아
// 공유하면(/test/계란-장인형?i=달걀,두부) 받은 사람도 같은 결과를 보고, "나도 테스트하기"로 이어진다.
// 로그인·서버 저장 없음. 유형은 고른 재료만으로 정해진다(같은 재료면 언제나 같은 유형).
import type { Catalog, Ingredient, ShapeKind } from './types';

export const TEST_PATH = '/test';

export interface FridgeType {
  slug: string;
  name: string;
  /** 한 줄 소개(공유 글·미리보기 그림) */
  short: string;
  /** 결과 카드 설명 */
  desc: string;
  /** 이 유형에게 하는 한마디 */
  tip: string;
  /** 결과 카드 그림(재료 그림과 같은 모양) */
  shape: ShapeKind;
  color: string;
  /** 미리보기 그림에 늘어놓을 재료 */
  showcase: string[];
}

interface Rule { slug: string; names?: string[]; groupId?: string; except?: string[] }

/** 대부분의 냉장고에 있는 기본 채소. 채소 유형 점수에서는 뺀다(누구나 텃밭형이 되지 않게) */
const COMMON_VEG = ['양파', '대파', '마늘', '고추'];

/** 점수가 같으면 앞에 있는 유형. 좁고 뚜렷한 유형을 앞에 둔다 */
const RULES: Rule[] = [
  { slug: '바다-탐험형', names: ['새우', '오징어', '연어', '고등어', '바지락', '홍합', '굴', '주꾸미', '멸치', '황태채', '미역'] },
  { slug: '고기-진심형', names: ['돼지고기', '소고기', '닭고기', '베이컨'] },
  { slug: '양식-브런치형', names: ['파스타면', '토마토소스', '치즈', '버터', '생크림', '베이컨', '식빵', '아보카도', '토마토', '양상추', '아스파라거스', '또띠아', '오트밀'] },
  { slug: '한식-지킴이형', names: ['김치', '고추장', '된장', '멸치', '콩나물', '무', '배추', '깻잎', '두부', '부추', '미나리', '밥'] },
  { slug: '달콤-간식형', groupId: 'fruit' },
  { slug: '계란-장인형', groupId: 'dairy' },
  { slug: '자취-생존형', names: ['라면', '햄', '참치캔', '어묵', '게맛살', '만두', '김', '떡', '밥', '김치', '식빵'] },
  { slug: '초록-텃밭형', groupId: 'veg', except: COMMON_VEG },
];

export const MINI_SLUG = '미니멀-냉장고형';
export const FULL_SLUG = '꽉-찬-냉장고형';
/** 이보다 적게 고르면 미니멀, 이만큼 이상 고르면 꽉 찬 냉장고 */
export const MINI_BELOW = 3;
export const FULL_FROM = 20;

export const FRIDGE_TYPES: FridgeType[] = [
  { slug: '계란-장인형', name: '계란 장인형', short: '달걀 하나로 세 끼를 해결하는 실속파',
    desc: '냉장고 문을 열면 달걀판이 먼저 반겨요. 두부·치즈·우유까지, 부드러운 재료로 뚝딱 한 끼를 만드는 실속파예요.',
    tip: '계란말이·계란찜처럼 10분이면 되는 메뉴가 특기예요.', shape: 'oval', color: '#FFF6E0', showcase: ['달걀', '두부', '치즈', '우유', '버터'] },
  { slug: '초록-텃밭형', name: '초록 텃밭형', short: '채소가 냉장고 절반을 차지하는 건강파',
    desc: '채소 칸이 늘 꽉 차 있어요. 건강은 챙기는데, 시들기 전에 다 먹는 게 늘 숙제예요.',
    tip: '채소가 많을수록 볶음밥·비빔밥·전으로 한 번에 정리하기 좋아요.', shape: 'cloud', color: '#3E8E41', showcase: ['브로콜리', '애호박', '당근', '시금치', '파프리카'] },
  { slug: '고기-진심형', name: '고기 진심형', short: '고기 없는 저녁은 상상할 수 없는 단백질파',
    desc: '냉동실에 고기가 떨어지면 불안해요. 볶고 굽고 끓이고, 고기 하나로 메뉴가 끝없이 나오는 타입이에요.',
    tip: '채소 하나만 곁들이면 같은 고기로 전혀 다른 메뉴가 돼요.', shape: 'roundsq', color: '#F4A6A6', showcase: ['돼지고기', '소고기', '닭고기', '베이컨', '양파'] },
  { slug: '바다-탐험형', name: '바다 탐험형', short: '새우·오징어·생선이 늘 있는 바다파',
    desc: '해산물이 냉장고의 주인공이에요. 국물 요리 하나는 금방 뚝딱, 감칠맛을 아는 타입이에요.',
    tip: '해산물은 빨리 먹을수록 맛있어요. 오늘은 바다 메뉴로 가요.', shape: 'crescent', color: '#FF8C69', showcase: ['새우', '오징어', '연어', '바지락', '고등어'] },
  { slug: '자취-생존형', name: '자취 생존형', short: '라면·햄·참치캔으로 어떻게든 한 끼를 만드는 생존 고수',
    desc: '비상식량 관리가 특기예요. 재료가 몇 개 없어도 어떻게든 맛있는 한 끼를 만들어 내는 생존 고수예요.',
    tip: '라면에 달걀·대파 하나만 더해도 전혀 다른 메뉴가 돼요.', shape: 'wave', color: '#E9B949', showcase: ['라면', '햄', '참치캔', '만두', '김'] },
  { slug: '한식-지킴이형', name: '한식 지킴이형', short: '김치와 장이 기본인 집밥파',
    desc: '김치와 된장·고추장이 늘 자리를 지켜요. 찌개 하나면 밥 한 공기 뚝딱, 든든한 집밥파예요.',
    tip: '김치가 있으면 찌개·볶음밥·전까지 메뉴가 세 배로 늘어요.', shape: 'leaf', color: '#E4572E', showcase: ['김치', '된장', '고추장', '두부', '콩나물'] },
  { slug: '양식-브런치형', name: '양식 브런치형', short: '파스타면과 치즈가 떨어지지 않는 브런치파',
    desc: '파스타면, 치즈, 토마토소스가 늘 대기 중이에요. 주말 아침이 제일 바쁜 브런치파예요.',
    tip: '베이컨 하나만 있으면 파스타·토스트·샐러드가 다 돼요.', shape: 'triangle', color: '#FFC93C', showcase: ['파스타면', '치즈', '토마토소스', '베이컨', '식빵'] },
  { slug: '달콤-간식형', name: '달콤 간식형', short: '과일과 간식이 냉장고 주인인 디저트파',
    desc: '과일과 간식이 냉장고의 주인공이에요. 식사보다 후식이 더 기대되는 디저트파예요.',
    tip: '과일에 요거트·꿀만 더해도 근사한 한 그릇이 돼요.', shape: 'heart', color: '#E63946', showcase: ['딸기', '바나나', '사과', '블루베리', '꿀'] },
  { slug: MINI_SLUG, name: '미니멀 냉장고형', short: '냉장고가 거의 비어 있는 미니멀파',
    desc: '냉장고가 깔끔하게 비어 있어요. 재료 한두 개만 더 있으면 만들 수 있는 메뉴가 확 늘어나요.',
    tip: '아래 "하나만 더 있으면"에서 가장 많이 늘어나는 재료부터 채워 보세요.', shape: 'box', color: '#E6EFED', showcase: ['달걀', '양파'] },
  { slug: FULL_SLUG, name: '꽉 찬 냉장고형', short: '없는 게 없는 꽉 찬 냉장고',
    desc: '없는 게 없는 냉장고예요. 오늘은 장보기 대신 냉장고 파먹기 하는 날이에요.',
    tip: '유통기한이 가까운 재료부터 메뉴를 골라 보세요.', shape: 'box', color: '#FFC23C', showcase: ['달걀', '김치', '돼지고기', '양파', '치즈', '두부'] },
];

const bySlug = new Map(FRIDGE_TYPES.map((t) => [t.slug, t]));
export const findFridgeType = (slug: string | undefined) => (slug ? bySlug.get(slug) : undefined);
export const testTypePath = (slug: string) => `${TEST_PATH}/${encodeURIComponent(slug)}`;

/** 고른 재료 → 유형. 기본 양념(isStaple)은 세지 않는다 */
export function fridgeType(ingredients: Ingredient[]): FridgeType {
  const picks = ingredients.filter((i) => !i.isStaple);
  if (picks.length < MINI_BELOW) return bySlug.get(MINI_SLUG)!;
  if (picks.length >= FULL_FROM) return bySlug.get(FULL_SLUG)!;
  let best: Rule | null = null;
  let bestScore = 0;
  for (const r of RULES) {
    const score = picks.filter((i) => (r.names ? r.names.includes(i.name) : i.groupId === r.groupId && !r.except?.includes(i.name))).length;
    if (score > bestScore) { best = r; bestScore = score; }
  }
  // 기본 채소만 골랐다면 텃밭형(채소는 채소)
  return bySlug.get(best?.slug ?? '초록-텃밭형')!;
}

/** 결과 주소: /test/계란-장인형?i=달걀,두부 (재료 이름 담는 규칙은 공유 카드와 같다) */
export function testResultPath(type: FridgeType, ingredients: Ingredient[]): string {
  const names = ingredients.map((i) => i.name).join(',');
  return `${testTypePath(type.slug)}${names ? `?i=${encodeURIComponent(names)}` : ''}`;
}

/** 공유 창·카톡에 함께 가는 글 */
export function testShareText(type: FridgeType, ready: number, mine: boolean): string {
  const who = mine ? '내 냉장고는' : '이 냉장고는';
  const menus = ready > 0 ? ` 지금 바로 만들 수 있는 메뉴 ${ready}개.` : '';
  return `${who} ${type.name}!${menus} 너는 무슨 유형?`;
}

/** 테스트에서 누를 수 있는 재료(재료 묶음 순서대로) */
export function testGroups(c: Catalog) {
  return [...c.groups].sort((a, b) => a.sort - b.sort).map((g) => ({
    group: g,
    ingredients: c.ingredients.filter((i) => i.groupId === g.id && i.isActive && !i.isStaple && !i.name.includes(','))
      .sort((a, b) => a.sort - b.sort || (a.name < b.name ? -1 : 1)),
  })).filter((x) => x.ingredients.length > 0);
}
