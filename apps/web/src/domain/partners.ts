// 장보기 화면에 붙는 쿠팡 파트너스 거리: 검색창 위젯, '함께 사면 좋은 것'(주방 소모품).
// 링크·위젯 주소는 쿠팡 파트너스 화면에서 직접 만든 것만 넣는다(docs/extras-links-todo.csv 참고).
import { normalizeBuyUrl } from './buyLink';

/**
 * 쿠팡 파트너스 '검색 위젯'의 iframe 주소(src). 비어 있으면 검색창을 그리지 않는다.
 * 파트너스 > 링크 생성 > 검색 위젯 에서 받은 코드의 src="…" 값만 넣는다
 */
export const COUPANG_SEARCH_WIDGET = 'https://coupa.ng/crVyrT';

const WIDGET_HOSTS = new Set(['coupa.ng', 'ads-partners.coupang.com']);

/** 위젯 주소가 쿠팡 파트너스 주소(https)일 때만 그 주소를, 아니면 null */
export function searchWidgetSrc(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && WIDGET_HOSTS.has(u.hostname) ? u.href : null;
  } catch { return null; }
}

export interface Extra { key: string; name: string; why: string }

/** 장 볼 때 같이 떨어지기 쉬운 주방 소모품(보여 주는 순서) */
export const EXTRAS: Extra[] = [
  { key: 'kitchen-towel', name: '키친타월', why: '기름 닦고 물기 빼기' },
  { key: 'zipper-bag', name: '지퍼백', why: '남은 재료 소분 보관' },
  { key: 'container', name: '밀폐용기', why: '반찬·손질한 채소 보관' },
  { key: 'gloves', name: '위생장갑', why: '고기 손질, 무침' },
  { key: 'wrap', name: '랩', why: '먹다 남은 그릇 덮기' },
  { key: 'parchment', name: '종이호일', why: '에어프라이어·오븐' },
];

/** 소모품별 쿠팡 파트너스 링크(link.coupang.com). 비어 있는 것은 보이지 않는다 */
export const EXTRA_LINKS: Record<string, string> = {
  'kitchen-towel': 'https://link.coupang.com/a/juR4yTAiIK',
  'zipper-bag': 'https://link.coupang.com/a/juR5sZlGnc',
  container: 'https://link.coupang.com/a/juR6uav7nw',
  gloves: 'https://link.coupang.com/a/juR7CIAVDW',
  wrap: 'https://link.coupang.com/a/juR8rr3P8C',
  parchment: 'https://link.coupang.com/a/juR9mWX4IS',
};

export interface ExtraLink extends Extra { url: string }

/** 링크가 맞게 들어 있는 소모품만 순서대로 */
export function extrasWithLinks(links: Record<string, string> = EXTRA_LINKS): ExtraLink[] {
  return EXTRAS.flatMap((x) => {
    const url = normalizeBuyUrl(links[x.key] ?? '');
    return url && url !== 'invalid' ? [{ ...x, url }] : [];
  });
}
