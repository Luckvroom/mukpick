// 쿠팡 파트너스 구매 링크 규칙. DB 검사(migrations/20261214000001_buy_url.sql)와 같게 둔다.
// 파트너스에서 만든 단축 링크(https://link.coupang.com/…)에만 수수료가 붙어서 그 주소만 받는다.

const PARTNERS_LINK = /^https:\/\/link\.coupang\.com\/\S+$/;
const MAX_LENGTH = 300;

/** 공정위 추천·보증 심사지침에 따른 고지. 링크가 보이는 구역마다 함께 보인다 */
export const COUPANG_NOTICE = '쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받을 수 있어요.';

/** 관리자가 적은 링크를 저장할 값으로: 앞뒤 공백을 자르고, 비었으면 null, 규칙에 안 맞으면 'invalid' */
export function normalizeBuyUrl(raw: string): string | null | 'invalid' {
  const url = raw.trim();
  if (url === '') return null;
  return PARTNERS_LINK.test(url) && url.length <= MAX_LENGTH ? url : 'invalid';
}
