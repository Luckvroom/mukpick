import { expect, test } from '@playwright/test';
import { fillFridge } from './helpers';

test('works offline after first visit', async ({ page, context }) => {
  await page.goto('/');
  // 서비스 워커가 앱 셸을 미리 저장할 때까지 기다린다
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15_000 }).toBe(true).catch(async () => {
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  });
  await fillFridge(page);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: '내 냉장고' })).toBeVisible();
  await expect(page.getByRole('button', { name: '김치 빼기' })).toBeVisible();
  await page.getByRole('button', { name: '메뉴 찾기', exact: true }).click();
  await expect(page.getByRole('listitem', { name: /메뉴$/ }).first().getByRole('heading')).toContainText('김치찌개');
  await expect(page.getByText('인터넷 연결이 없어 이 기기에서 찾았어요.')).toBeVisible();
});
