// 장보기 부탁(/errand?i=양파,두부&for=김치찌개): 장보기 목록을 카톡으로 보내면, 받은 사람이 이 주소에서
// 재료마다 쿠팡 링크를 열고 담은 것을 체크한다. 목록은 주소에만 있다(서버에 저장하지 않는다).
import type { Catalog, Ingredient } from './types';
import { ingredientByName } from './swaps';

export const ERRAND_PATH = '/errand';
/** 한 번에 보낼 수 있는 재료 수(주소가 너무 길어지지 않게) */
export const MAX_ERRAND_ITEMS = 30;
/** '무엇에 쓸 재료인지' 글자 수 */
const MAX_FOR = 30;

export interface Errand { items: Ingredient[]; forWhat: string }

/** 보낼 주소: 재료 이름을 쉼표로 잇는다(카톡에서 봐도 무슨 목록인지 알 수 있게 이름을 쓴다) */
export function errandPath(items: Pick<Ingredient, 'name'>[], forWhat = ''): string {
  const q = new URLSearchParams({ i: items.slice(0, MAX_ERRAND_ITEMS).map((x) => x.name).join(',') });
  const f = forWhat.trim().slice(0, MAX_FOR);
  if (f) q.set('for', f);
  return `${ERRAND_PATH}?${q.toString()}`;
}

/** 주소에서 목록을 읽는다. 모르는 이름·겹치는 재료는 빼고, 별칭(계란 → 달걀)은 원래 이름으로 */
export function parseErrand(c: Catalog, params: URLSearchParams): Errand {
  const seen = new Set<string>();
  const items: Ingredient[] = [];
  for (const raw of (params.get('i') ?? '').split(',')) {
    const i = ingredientByName(c, raw.trim());
    if (i && !seen.has(i.id)) { seen.add(i.id); items.push(i); }
    if (items.length >= MAX_ERRAND_ITEMS) break;
  }
  return { items, forWhat: (params.get('for') ?? '').trim().slice(0, MAX_FOR) };
}

/** 카톡에 함께 가는 글 */
export function errandShareText(items: Pick<Ingredient, 'name'>[], forWhat = ''): string {
  const head = forWhat ? `장보기 부탁해요! ${forWhat} 재료 ${items.length}가지예요.` : `장보기 부탁해요! 재료 ${items.length}가지예요.`;
  return `${head}\n${items.map((x) => x.name).join(', ')}\n쿠팡에서 바로 담을 수 있어요:`;
}
