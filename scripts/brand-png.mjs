// Rasterises assets/brand/*.svg into the app icon set using headless Chrome.
// Usage: node scripts/brand-png.mjs [previewOut.png]
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const svg = (n) => readFileSync(`${root}assets/brand/${n}`, 'utf8');
const targets = [
  ['icon-square.svg', 'assets/images/icon.png', 1024, null],
  ['logo.svg', 'assets/images/favicon.png', 96, null],
  ['logo.svg', 'assets/images/splash-icon.png', 512, null],
  ['logo.svg', 'assets/brand/logo-512.png', 512, null],
  ['adaptive-foreground.svg', 'assets/images/android-icon-foreground.png', 1024, null],
  ['adaptive-background.svg', 'assets/images/android-icon-background.png', 1024, null],
  ['adaptive-monochrome.svg', 'assets/images/android-icon-monochrome.png', 1024, null],
  ['notification.svg', 'assets/images/notification-icon.png', 96, null],
  ['wordmark.svg', 'assets/brand/wordmark.png', 880, 200],
  ['wordmark-dark-text.svg', 'assets/brand/wordmark-dark-text.png', 880, 200],
];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const [src, out, w, h] of targets) {
  await page.setViewportSize({ width: w, height: h ?? w });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(src).replace('<svg ', `<svg width="${w}" height="${h ?? w}" `)}</body></html>`);
  await page.screenshot({ path: `${root}${out}`, omitBackground: true });
}
// preview sheet: icon at several sizes on dark + light
const preview = process.argv[2];
if (preview) {
  await page.setViewportSize({ width: 900, height: 360 });
  const s = svg('logo.svg');
  const row = (bg) => `<div style="background:${bg};display:flex;gap:28px;align-items:center;padding:24px">${[256, 128, 64, 32].map((x) => s.replace('<svg ', `<svg width="${x}" height="${x}" `)).join('')}${svg(bg === '#f2f2f5' ? 'wordmark-dark-text.svg' : 'wordmark.svg').replace('<svg ', '<svg height="70" ')}</div>`;
  await page.setContent(`<html><body style="margin:0">${row('#07070D')}${row('#f2f2f5')}</body></html>`);
  await page.screenshot({ path: preview, fullPage: true });
}
await browser.close();
console.log('rendered', targets.length, 'images');
