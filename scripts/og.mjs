// يرسم صور المشاركة (1200×630) في public/og. شغّله بعد تغيير عناوين الصفحات: npm run og
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync } from 'node:fs';

const b64 = (path) => readFileSync(path).toString('base64');
const font = b64('node_modules/@fontsource-variable/alexandria/files/alexandria-arabic-wght-normal.woff2');
const logo = b64('src/assets/logo-mark.png');
const pages = {
  home: ['مسار واضح لمنشأتك وعقارك واستثمارك', -1],
  investment: ['اعرف ما وراء الفرصة قبل أن تدخلها', 0],
  business: ['منشأة تعمل بنظام، لا بذاكرة أصحابها', 1],
  'real-estate': ['مشروعك العقاري، مرحلة تتبع مرحلة', 2],
  digital: ['نظام يخدم عملك، لا عمل يخدم النظام', 3],
  finance: ['افهم خيارات التمويل قبل أن توقّع', 4],
  about: ['نقيس نجاحنا بما يتحقق عندك', -1],
  contact: ['تواصل مع القسم المناسب مباشرة', -1],
};
const bars = (on) => [0, 1, 2, 3, 4].map((i) => {
  const right = 330 - i * 66, left = right - 40, top = 40 + i * 74, bottom = 470 + i * 33;
  return `<polygon points="${left},${top + 42} ${right},${top} ${right},${bottom} ${left},${bottom + 20}" fill="${i === on || on < 0 ? '#d3b06c' : '#2f4a80'}"/>`;
}).join('');

mkdirSync('public/og', { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630 });
for (const [id, [title, on]] of Object.entries(pages)) {
  await page.setContent(`<html dir="rtl" lang="ar"><style>
    @font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900}
    body{margin:0;width:1200px;height:630px;background:#0b1c3f;color:#fff;font-family:A;position:relative;overflow:hidden}
    svg{position:absolute;left:60px;top:0}
    h1{position:absolute;right:72px;top:84px;width:640px;margin:0;font-size:72px;line-height:1.4;font-weight:750;text-wrap:balance}
    div{position:absolute;right:72px;bottom:60px;display:flex;align-items:center;gap:22px;font-size:30px;font-weight:600}
    img{height:104px}</style>
    <svg width="360" height="630">${bars(on)}</svg><h1>${title}</h1>
    <div><img src="data:image/png;base64,${logo}">مسارات الأعمال المتكاملة</div></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og/${id}.jpg`, type: 'jpeg', quality: 86 });
}
await browser.close();
