// اختبارات القبول. شغّل npm run serve أولًا ثم: npm run qa
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const root = (process.env.BASE_PATH || readFileSync('src/data/site.ts', 'utf8').match(/BASE_PATH \|\| '(.*?)'/)[1]).replace(/\/$/, '');
const origin = 'http://localhost:4322';
const base = origin + root;
const tracks = ['investment', 'business', 'real-estate', 'digital', 'finance'];
const pages = ['/', ...tracks.map((t) => `/masarat/${t}/`), '/about/', '/contact/', '/privacy/', '/not-here/'];
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const problems = [];
const bad = (...m) => problems.push(m.join(' '));
const launch = () => puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const browser = await launch();

const open = async (path, width, js = true, from = browser) => {
  const page = await from.newPage();
  await page.setJavaScriptEnabled(js);
  await page.setViewport({ width, height: 844 });
  page.on('console', (m) => m.type() === 'error' && !(path === '/not-here/' && m.text().includes('404')) && bad(path, width, 'console:', m.text()));
  page.on('pageerror', (e) => bad(path, width, 'pageerror:', e.message));
  page.on('requestfailed', (r) => bad(path, width, 'failed:', r.url()));
  await page.goto(base + path, { waitUntil: 'networkidle0' });
  return page;
};

// 1) التخطيط وأهداف اللمس وaxe
const links = new Map();
// متصفح لكل مقاس: التبويبات الخلفية توقف requestAnimationFrame فتفسد قياس الحركة
await Promise.all([360, 390, 768, 1024, 1440].map(async (width) => {
  const own = await launch();
  for (const path of pages) {
    const page = await open(path, width, true, own);
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
      await new Promise((r) => setTimeout(r, 1300));
      scrollTo({ top: 0, behavior: 'instant' });
    });
    if (await page.$('.wait')) bad(path, width, 'content still hidden after scrolling');
    const r = await page.evaluate(() => {
      const shown = (e) => e.checkVisibility() && e.getBoundingClientRect().width > 2;
      const out = [...document.querySelectorAll('main *, header *, footer *')].filter((e) => {
        const b = e.getBoundingClientRect();
        return shown(e) && !e.closest('svg') && !e.closest('.vh') && !e.closest('.stage, .col, .shot, .window, .pulses') && (b.left < -1 || b.right > innerWidth + 1);
      }).map((e) => e.tagName + '.' + e.className);
      const small = [...document.querySelectorAll('a, button, input, select, summary, label[for^=s]')].filter((e) => {
        // رابط اسم المسار ممدود على الصف كله عبر ::after، فالهدف الفعلي هو الصف
        const stretched = getComputedStyle(e, '::after').position === 'absolute';
        const b = (stretched ? e.closest('li') : e).getBoundingClientRect();
        return shown(e) && !e.closest('.vh') && !e.closest('p:not(:has(> a:only-child))') && (b.height < 43.5 || b.width < 24);
      }).map((e) => `${e.innerText.trim()} ${Math.round(e.getBoundingClientRect().height)}`);
      return { scroll: document.documentElement.scrollWidth - innerWidth, out, small, hrefs: [...document.links].map((a) => [a.getAttribute('href'), a.innerText.trim()]) };
    });
    if (r.scroll > 0) bad(path, width, 'overflow', r.scroll);
    if (r.out.length) bad(path, width, 'outside:', r.out.slice(0, 4).join(' | '));
    if (r.small.length) bad(path, width, 'small target:', [...new Set(r.small)].slice(0, 6).join(' | '));
    if (width === 390 || width === 1440) {
      r.hrefs.forEach(([h, t]) => links.set(h, `${path} «${t}»`));
      // يُقاس التباين بعد اكتمال الحركة، لا أثناءها
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
      await page.evaluate(axe);
      const a = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      for (const v of a.violations) bad(path, width, 'axe', v.id, v.nodes[0].target.join(' '), (v.nodes[0].any[0]?.message ?? '').slice(0, 140));
      for (const v of a.incomplete) console.log('axe undecided', path, width, v.id, v.nodes.length, v.nodes[0].target.join(' '));
    }
    await page.close();
  }
  await own.close();
}));

// 2) الروابط الداخلية ووجهات واتساب
const routes = new Map();
for (const [href, where] of links) {
  if (href.startsWith('/')) {
    const [p, hash] = href.split('#');
    const res = await fetch(origin + p);
    if (!res.ok) bad('broken link', href, where);
    if (hash && !(await res.text()).includes(`id="${hash}"`)) bad('missing anchor', href);
  } else if (href.includes('wa.me')) routes.set(where + ' ' + new URL(href).searchParams.get('text')?.slice(0, 40), new URL(href).pathname.slice(1));
}
console.log('\nWhatsApp routes');
for (const [k, v] of routes) console.log(' ', v, k.replaceAll('\n', ' '));

// 3) النموذج: كل مسار يصل إلى رقمه (window.open معطّلة، لا يُفتح واتساب)
const expected = { 'الاستثمار': '966539946650', 'تطوير الأعمال': '966539946650', 'التطوير العقاري': '966539946650', 'التطوير الرقمي': '966567524846', 'الحلول المالية': '966535064761', 'لم أحدد بعد': '966539946650' };
{
  const page = await open('/contact/', 390);
  await page.evaluate(() => { window.opened = []; window.open = (u) => { window.opened.push(u); return null; }; });
  await page.click('form button');
  const errs = await page.$$eval('.err:not([hidden])', (e) => e.length);
  const focus = await page.evaluate(() => document.activeElement.id);
  if (errs !== 3 || focus !== 'f-name') bad('form validation', errs, focus);
  await page.type('#f-name', 'اختبار');
  await page.type('#f-org', 'منشأة & شركاه');
  await page.type('#f-text', 'سطر أول');
  for (const [track, phone] of Object.entries(expected)) {
    await page.select('#f-track', track);
    await page.click('form button');
    const url = new URL(await page.evaluate(() => window.opened.at(-1)));
    const text = url.searchParams.get('text');
    if (url.pathname !== '/' + phone || !text.includes(track) || !text.includes('منشأة & شركاه')) bad('form route', track, url.href);
  }
  if (!(await page.$eval('#sent', (e) => e.checkVisibility()))) bad('fallback hidden');
  if (await page.$$eval('.err:not([hidden])', (e) => e.length)) bad('errors not cleared');
  await page.close();
}

// قفزة مباشرة إلى آخر الصفحة: لا يبقى شيء مخفيًا
{
  const page = await open('/', 390);
  await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' }));
  await new Promise((r) => setTimeout(r, 400));
  if (await page.$('.wait')) bad('hidden after jump to end');
  await page.close();
}

// 4) دون JavaScript، وبلوحة المفاتيح، ومع تقليل الحركة
{
  const page = await open('/', 390, false);
  await page.click('label[for=s4]');
  const answer = await page.$$eval('.answer', (e) => e.filter((x) => x.checkVisibility()).map((x) => x.querySelector('.btn').href));
  if (answer.length !== 1 || !answer[0].includes('966535064761')) bad('no-js finder', answer);
  await page.click('summary');
  if (!(await page.$eval('details nav a', (e) => e.checkVisibility()))) bad('no-js menu');
  await page.close();
}
{
  const page = await open('/', 1440);
  let covered = 0, noRing = 0, count = 0;
  for (; count < 80; count++) {
    await page.keyboard.press('Tab');
    const s = await page.evaluate(() => {
      const e = document.activeElement;
      if (e === document.body) return null;
      const t = e.matches('.vh') ? e.nextElementSibling : e;
      return getComputedStyle(t).outlineStyle !== 'none';
    });
    if (s === null) break;
    if (!s) noRing++;
  }
  console.log('\nkeyboard stops:', count, 'without focus ring:', noRing);
  if (noRing) bad('focus ring missing', noRing);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.reload();
  const running = await page.evaluate(() => document.getAnimations().length);
  if (running) bad('animations with reduced motion', running);
  await page.close();
}
await browser.close();
console.log(`\nproblems: ${problems.length}`);
problems.forEach((p) => console.log(' -', p));
process.exit(problems.length ? 1 : 0);
