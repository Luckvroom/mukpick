import { expect, test } from '@playwright/test';

// 주간 추천 응답이 느려도 냉장고 화면은 가려지지 않아야 한다.
// (전에는 재료를 누를 때마다 화면 전체가 '불러오는 중'으로 바뀌어, 그 사이에 누른 Enter 가 사라졌다)
test('fridge stays usable while the weekly plan reloads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '이번 주 요일별 추천' })).toBeVisible();
  await page.route('**/rpc/weekly_plan', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });

  await page.getByRole('button', { name: /^양파, 100g당/ }).click();
  await expect(page.getByRole('button', { name: '양파 빼기' })).toBeVisible({ timeout: 700 });
  await expect(page.getByLabel('재료 이름')).toBeVisible({ timeout: 700 });

  // 추천을 다시 불러오는 동안에도 이름으로 넣을 수 있다
  await page.getByLabel('재료 이름').fill('김치', { timeout: 700 });
  await page.getByLabel('재료 이름').press('Enter');
  await expect(page.getByRole('button', { name: '김치 빼기' })).toBeVisible({ timeout: 700 });
});
