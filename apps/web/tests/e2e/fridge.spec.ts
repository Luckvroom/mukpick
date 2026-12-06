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

test('search shows results with recipe links', async ({ page }, info) => {
  await page.goto('/');
  for (const n of ['양파', '대파', '당근']) await page.getByRole('button', { name: new RegExp(`^${n}, 100g당`) }).click();
  await page.getByRole('tab', { name: '고기·해산물' }).click();
  await page.getByRole('button', { name: /^돼지고기, 100g당/ }).click();
  await page.getByRole('tab', { name: '달걀·유제품' }).click();
  await page.getByRole('button', { name: /^달걀, 100g당/ }).click();
  await page.getByRole('button', { name: /^두부, 100g당/ }).click();
  await page.getByLabel('재료 이름').fill('김치');
  await page.getByLabel('재료 이름').press('Enter');
  await page.getByRole('button', { name: '메뉴 찾기' }).click();
  await expect(page).toHaveURL(/\/results\?cats=/);
  const first = page.getByRole('listitem', { name: /메뉴$/ }).first();
  await expect(first.getByRole('heading')).toContainText('김치찌개');
  await expect(first.getByRole('link', { name: '만개의레시피에서 보기' })).toHaveAttribute('href', /10000recipe\.com\/recipe\/list\.html\?q=/);
  await page.screenshot({ path: info.outputPath('results.png'), fullPage: false });
});
