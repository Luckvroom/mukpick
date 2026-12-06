import { expect, test } from '@playwright/test';

test('fridge screen renders shelves and tiles', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '내 냉장고' })).toBeVisible();
  await page.getByRole('button', { name: /^양파, 100g당 40kcal/ }).click();
  await page.getByLabel('재료 이름').fill('계란');
  await page.getByLabel('재료 이름').press('Enter');
  await expect(page.getByRole('region', { name: '달걀·유제품' }).getByRole('button', { name: '달걀 빼기' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('fridge.png'), fullPage: true });
});
