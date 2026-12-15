import { expect, test } from '@playwright/test';
import { fillFridge } from './helpers';

test('guest flow: add ingredients, search, open recipe link', async ({ page }) => {
  await page.goto('/');
  await fillFridge(page);
  await page.getByRole('button', { name: '메뉴 찾기', exact: true }).click();
  await expect(page).toHaveURL(/\/results\?cats=/);
  const first = page.getByRole('listitem', { name: /메뉴$/ }).first();
  await expect(first.getByRole('heading')).toContainText('김치찌개');
  const q = encodeURIComponent('김치찌개');
  await expect(first.getByRole('link', { name: '만개의레시피에서 보기' })).toHaveAttribute('href', `https://www.10000recipe.com/recipe/list.html?q=${q}`);
  const qr = encodeURIComponent('김치찌개 레시피');
  await expect(first.getByRole('link', { name: '유튜브 영상 레시피' })).toHaveAttribute('href', `https://www.youtube.com/results?search_query=${qr}`);
  await expect(first.getByRole('link', { name: '네이버 레시피 검색' })).toHaveAttribute('href', `https://search.naver.com/search.naver?query=${qr}`);
  await expect(first.getByRole('link', { name: '만개의레시피에서 보기' })).toHaveAttribute('target', '_blank');
});

test('mobile layout has bottom tabs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const tabs = page.getByRole('navigation', { name: '주요 메뉴' });
  await expect(tabs).toBeVisible();
  const box = await tabs.boundingBox();
  expect(box!.y + box!.height).toBeGreaterThan(844 - 4);
  await expect(tabs.getByRole('link')).toHaveText(['냉장고', '오늘 뭐 먹지', '이번 주']);
});
