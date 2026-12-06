import { expect, type Page } from '@playwright/test';

export async function fillFridge(page: Page) {
  for (const n of ['양파', '대파', '당근']) await page.getByRole('button', { name: new RegExp(`^${n}, 100g당`) }).click();
  await page.getByRole('tab', { name: '고기·해산물' }).click();
  await page.getByRole('button', { name: /^돼지고기, 100g당/ }).click();
  await page.getByRole('tab', { name: '달걀·유제품' }).click();
  await page.getByRole('button', { name: /^달걀, 100g당/ }).click();
  await page.getByRole('button', { name: /^두부, 100g당/ }).click();
  await page.getByLabel('재료 이름').fill('김치');
  await page.getByLabel('재료 이름').press('Enter');
  await expect(page.getByRole('button', { name: '김치 빼기' })).toBeVisible();
}
