// node scripts/shots.mjs <outDir> <width,...> <path,...> [viewport]   (npm run serve must be running)
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const [out, widths, paths, mode] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const w of widths.split(',')) {
  for (const p of paths.split(',')) {
    const page = await browser.newPage();
    await page.setViewport({ width: +w, height: +w < 700 ? 844 : 900 });
    if (mode !== 'viewport') await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto('http://localhost:4322/website' + p, { waitUntil: 'load' });
    await page.evaluate(async () => {
      for (const i of document.images) i.loading = 'eager';
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    });
    if (mode !== 'viewport') await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
      await new Promise((r) => setTimeout(r, 1300));
      scrollTo({ top: 0, behavior: 'instant' });
    });
    await new Promise((r) => setTimeout(r, 2600));
    const name = p.replaceAll('/', '') || 'home';
    await page.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: mode !== 'viewport' });
    await page.close();
  }
}
await browser.close();
