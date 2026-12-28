import { cloneCat } from './catalog';
import type { AdminApi } from '../features/admin/adminApi';

/** 테스트용 관리자 API 대역 */
export function fakeAdminApi(over: Partial<AdminApi> = {}) {
  const calls: { name: string; args: unknown[] }[] = [];
  const catalog = cloneCat();
  const rec = <A extends unknown[], R>(name: string, r: R) => async (...args: A) => { calls.push({ name, args }); return r; };
  const api: AdminApi = {
    load: async () => catalog,
    usage: async () => ({ dbBytes: 30 * 1024 * 1024, monthlyActiveUsers: 12 }),
    saveDish: async (d) => { calls.push({ name: 'saveDish', args: [d] }); catalog.version += 1; return d.id ?? 'new-id'; },
    saveIngredient: async (i) => { calls.push({ name: 'saveIngredient', args: [i] }); catalog.version += 1; return i.id ?? 'new-ing'; },
    saveBuyLinks: async (links) => {
      calls.push({ name: 'saveBuyLinks', args: [links] });
      for (const l of links) { const i = catalog.ingredients.find((x) => x.id === l.id); if (i) i.buyUrl = l.buyUrl; }
      catalog.version += 1;
    },
    saveKitLinks: async (links) => {
      calls.push({ name: 'saveKitLinks', args: [links] });
      for (const l of links) { const d = catalog.dishes.find((x) => x.id === l.id); if (d) d.kitUrl = l.kitUrl; }
      catalog.version += 1;
    },
    saveAlias: rec('saveAlias', undefined),
    deleteAlias: rec('deleteAlias', undefined),
    saveDayTheme: rec('saveDayTheme', undefined),
    customStats: async () => [{ name: '당면', count: 3 }],
    buyClicks: async (days) => {
      calls.push({ name: 'buyClicks', args: [days] });
      const id = (n: string) => catalog.ingredients.find((i) => i.name === n)!.id;
      return days === 7
        ? [{ ingredientId: id('양파'), place: 'results', clicks: 2 }]
        : [
          { ingredientId: id('양파'), place: 'results', clicks: 5 },
          { ingredientId: id('양파'), place: 'shopping', clicks: 3 },
          { ingredientId: id('대파'), place: 'dish', clicks: 4 },
        ];
    },
    kitClicks: async (days) => {
      calls.push({ name: 'kitClicks', args: [days] });
      const id = (n: string) => catalog.dishes.find((d) => d.name === n)!.id;
      return days === 7 ? [] : [{ dishId: id(catalog.dishes[0].name), place: 'cup', clicks: 6 }];
    },
    clicksSince: async () => '2026-12-01',
    dailyShorts: async () => [{
      day: '2026-12-28', videoPath: 'daily/2026-12-28.mp4', kind: 'topbuy', label: '활용도 TOP 5: 채소', dishSlug: null,
      captions: {
        youtube: { title: '장 보기 전에! 활용도 높은 채소 재료 TOP 5', description: '먹픽 메뉴 162개 중 가장 많은 메뉴에 들어가는 채소 재료예요.', hashtags: '#장보기 #먹픽 #shorts' },
        naver: { title: '채소 장보기 추천 | 메뉴 가장 많이 만드는 재료 TOP 5', description: '네이버 설명', hashtags: '#장보기 #자취요리' },
        instagram: { title: '장 보기 전에 저장!', description: '인스타 설명', hashtags: '#장보기 #요리스타그램' },
      },
      pinned: '이번 주 1~3위 재료 쿠팡에서 보기\n당근: https://link.coupang.com/a/carrot\n\n이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
      createdAt: '2026-12-28T00:05:00Z',
    }, {
      day: '2026-12-23', videoPath: 'daily/2026-12-23.mp4', kind: 'recipe', label: '연근조림', dishSlug: '연근조림',
      captions: { youtube: { title: '연근, 간장 있으면 연근조림 (재료·만드는 법)', description: '연근조림 만드는 법이에요.', hashtags: '#연근조림 #냉장고파먹기 #먹픽 #shorts' } },
      pinned: null, createdAt: '2026-12-23T00:05:00Z',
    }],
    weeklyShorts: async () => [{
      weekStart: '2026-12-14', videoPath: '2026-12-14.mp4', title: '이번 주 냉장고 파먹기 식단 7가지 (12/14 – 12/20)',
      description: '냉장고에 있는 재료로 짜 본 이번 주 식단이에요.\n월 가볍게 시작 · 양배추 참치덮밥 (약 480kcal)',
      hashtags: '#냉장고파먹기 #먹픽 #shorts', dishes: [{ dayName: '월', name: '양배추 참치덮밥', slug: '양배추-참치덮밥', kcal: 480 }],
      createdAt: '2026-12-14T00:05:00Z',
    }],
    shortUrl: async (path, download) => `https://example.test/${path}${download ? `?download=${download}` : ''}`,
    ...over,
  };
  return { api, calls, catalog };
}
