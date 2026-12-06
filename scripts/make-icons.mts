// prototype/icon.svg → apps/web/public/icons/icon-{192,512}.png (+ 가장자리 여백을 둔 maskable 512)
// 실행: npx tsx scripts/make-icons.mts  (Playwright 의 Chromium 으로 그린다, 무료·로컬)
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('prototype/icon.svg', 'utf8');
const out = 'apps/web/public/icons';

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function shot(size: number, file: string, pad = 0) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - pad * 2;
  await page.setContent(`<html><body style="margin:0;background:#E6EFED;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body></html>`);
  await page.screenshot({ path: `${out}/${file}`, omitBackground: pad === 0 });
}
await shot(192, 'icon-192.png');
await shot(512, 'icon-512.png');
await shot(512, 'icon-maskable-512.png', 56);
await browser.close();
console.log('icons written');
