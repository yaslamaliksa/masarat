// حركة الموقع كلها هنا. المحتوى ظاهر أصلًا في HTML، وهذا الملف يضيف الحركة فقط:
// لا يخفي إلا ما هو أسفل الشاشة، ولا يغيّر سلوك التمرير، ويتوقف مع prefers-reduced-motion.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const all = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/* 1) الظهور عند الوصول. يُفحص مع كل تمرير، فلا يبقى شيء مخفيًا مهما كان التمرير سريعًا */
let waiting = calm.matches ? [] : all('[data-r]').filter((el) => el.getBoundingClientRect().top > innerHeight * 0.95);
waiting.forEach((el) => el.classList.add('wait'));
const reveal = () => {
  if (!waiting.length) return;
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const ready = waiting.filter((el) => end || el.getBoundingClientRect().top < innerHeight * 0.9);
  ready.forEach((el) => el.classList.remove('wait'));
  waiting = waiting.filter((el) => !ready.includes(el));
};

/* 2) كل ما يتبع التمرير: ‎--p من 0 إلى 1 لكل عنصر، بقصور ذاتي خفيف.
   موضع الصفحة نفسه لا يُمس، فقط العناصر تلحق به بنعومة. */
const tracked = all('[data-progress]').map((el) => ({ el, from: Number(el.dataset.from ?? 0.7), span: Number(el.dataset.span ?? 0), value: -1 }));
const page = document.querySelector<HTMLElement>('.page-progress');
const bars = document.querySelector<HTMLElement>('.bars.photo');
let frame = 0;
let last = 0;
const draw = (now: number) => {
  const dt = last ? Math.min(64, now - last) : 16;
  last = now;
  const ease = 1 - Math.exp(-dt / 85);
  reveal();
  page?.style.setProperty('--p', String(clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))));
  if (bars && !calm.matches && scrollY < innerHeight * 1.2) bars.style.setProperty('--leave', clamp(scrollY / innerHeight).toFixed(4));
  const boxes = tracked.map(({ el }) => el.getBoundingClientRect());
  let moving = false;
  tracked.forEach((item, i) => {
    const goal = calm.matches ? 1 : clamp((innerHeight * item.from - boxes[i].top) / (item.span ? innerHeight * item.span : boxes[i].height));
    if (goal === item.value) return;
    const next = item.value < 0 || Math.abs(goal - item.value) < 0.0008 ? goal : item.value + (goal - item.value) * ease;
    item.value = next;
    if (next !== goal) moving = true;
    item.el.style.setProperty('--p', next.toFixed(4));
  });
  frame = moving ? requestAnimationFrame(draw) : 0;
  if (!moving) last = 0;
};
const queue = () => { frame ||= requestAnimationFrame(draw); };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
draw(performance.now());

/* 3) الواجهة: صورة كل مسار تظهر من خلال الأعمدة الخمسة */
const hero = document.querySelector<HTMLElement>('.bars.photo');
if (hero) {
  const items = all('li', hero);
  const button = hero.querySelector<HTMLButtonElement>('.pause')!;
  let on = -1;
  let timer = 0;
  let paused = calm.matches;
  let held = false;
  let visible = true;

  // كل صورة تُحمَّل قبيل دورها، لا الخمس دفعة واحدة
  const loads = new Map<number, Promise<void>>();
  const load = (k: number) => {
    if (!loads.has(k)) {
      const img = new Image();
      img.src = getComputedStyle(hero).getPropertyValue(`--photo${k}`).replace(/^url\(["']?|["']?\)$/g, '');
      loads.set(k, img.decode().catch(() => {}).then(() => all('.col', hero).forEach((c) => c.children[k].classList.add('loaded'))));
    }
    return loads.get(k)!;
  };
  let wanted = -1;
  const show = async (next: number) => {
    wanted = next;
    await load(next);
    if (next === on || next !== wanted) return;
    for (const col of all('.col', hero)) {
      all('i', col).forEach((layer, k) => {
        layer.classList.toggle('prev', k === on);
        layer.classList.toggle('on', k === next);
      });
    }
    items.forEach((li, i) => li.classList.toggle('active', i === next));
    on = next;
    if (!paused) setTimeout(() => load((on + 1) % items.length), 1500);
  };
  const schedule = () => {
    clearInterval(timer);
    if (!paused && !held && visible && !document.hidden) timer = window.setInterval(() => show((on + 1) % items.length), 3600);
  };
  const setPaused = (value: boolean) => {
    paused = value;
    button.dataset.paused = String(value);
    button.setAttribute('aria-label', value ? 'تشغيل تبديل الصور' : 'إيقاف تبديل الصور');
    schedule();
  };

  items.forEach((li, i) => {
    li.addEventListener('pointerenter', () => { held = true; show(i); schedule(); });
    li.addEventListener('focusin', () => { held = true; show(i); schedule(); });
  });
  hero.addEventListener('pointerleave', () => { held = false; schedule(); });
  hero.addEventListener('focusout', () => { held = false; schedule(); });
  button.addEventListener('click', () => setPaused(!paused));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }).observe(hero);

  if (!calm.matches && matchMedia('(hover: hover)').matches) {
    const area = hero.closest<HTMLElement>('section')!;
    area.addEventListener('pointermove', (e) => {
      hero.style.setProperty('--mx', (0.5 - e.clientX / innerWidth).toFixed(3));
      hero.style.setProperty('--my', (0.5 - e.clientY / innerHeight).toFixed(3));
    }, { passive: true });
  }

  // الصور تُحمَّل بعد اكتمال الصفحة حتى لا تؤخر العنوان
  const start = () => {
    hero.classList.add('live');
    load(0).then(() => setTimeout(() => { if (wanted < 0) show(0); setPaused(paused); }, calm.matches ? 0 : 900));
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}

/* 4) «أين تقف الآن؟»: خط يصل اختيارك بالمسار المناسب */
const finder = document.querySelector<HTMLElement>('.finder-set');
if (finder) {
  const path = finder.querySelector<SVGPathElement>('.wire path')!;
  const connect = (animate: boolean) => {
    const input = finder.querySelector<HTMLInputElement>('input:checked')!;
    const label = input.nextElementSibling as HTMLElement;
    const answer = label.nextElementSibling as HTMLElement;
    const box = finder.getBoundingClientRect();
    const a = label.getBoundingClientRect();
    const b = answer.getBoundingClientRect();
    if (b.right > a.left) return path.removeAttribute('d'); // عمود واحد على الجوال
    const y1 = a.bottom - box.top - 1;
    const y2 = b.top + b.height / 2 - box.top;
    const x1 = a.left - box.left;
    const x2 = b.right - box.left;
    const mid = (x1 + x2) / 2;
    const r = Math.min(18, Math.abs(y2 - y1) / 2, (x1 - x2) / 2);
    const s = Math.sign(y2 - y1);
    path.setAttribute('d', `M${x1} ${y1}H${mid + r}Q${mid} ${y1} ${mid} ${y1 + r * s}V${y2 - r * s}Q${mid} ${y2} ${mid - r} ${y2}H${x2}`);
    if (animate && !calm.matches) {
      const length = path.getTotalLength();
      path.animate([{ strokeDasharray: `${length}`, strokeDashoffset: `${length}` }, { strokeDasharray: `${length}`, strokeDashoffset: '0' }], { duration: 480, easing: 'cubic-bezier(.4,0,.1,1)' });
    }
  };
  finder.addEventListener('change', () => connect(true));
  new ResizeObserver(() => connect(false)).observe(finder);
}

/* 5) القطاعات: مرّر أو اضغط لترى القطاع */
const sectors = document.querySelector<HTMLElement>('.sector-view');
if (sectors) {
  const names = all<HTMLButtonElement>('button', sectors);
  const photos = all('.stage img', sectors);
  let current = 0;
  const pick = (next: number) => {
    if (next === current) return;
    photos.forEach((img, i) => {
      img.classList.toggle('prev', i === current);
      img.classList.toggle('on', i === next);
    });
    names.forEach((b, i) => b.setAttribute('aria-pressed', String(i === next)));
    current = next;
  };
  names.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('focus', () => pick(i));
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(i));
  });
}

/* 6) عمق ثلاثي الأبعاد للصور مع المؤشر */
if (!calm.matches && matchMedia('(hover: hover)').matches) {
  for (const el of all('[data-tilt]')) {
    const inner = el.querySelector<HTMLElement>('.stage') ?? el.querySelector<HTMLElement>('img')!;
    const zoom = inner.tagName === 'IMG' ? 1.1 : 1;
    let current: Animation | undefined;
    const to = (transform: string, duration: number) => {
      const from = getComputedStyle(inner).transform;
      current?.cancel();
      current = inner.animate([{ transform: from === 'none' ? 'perspective(900px)' : from }, { transform }], { duration, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    };
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5;
      const y = (e.clientY - b.top) / b.height - 0.5;
      to(`perspective(900px) rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg) scale(${zoom})`, 420);
    });
    el.addEventListener('pointerleave', () => {
      to('perspective(900px) rotateY(0deg) rotateX(0deg) scale(1)', 700);
      current!.onfinish = () => current?.cancel();
    });
  }

  // الأزرار الرئيسية تنجذب إلى المؤشر
  for (const b of all('.do .btn, .answer .btn, .closing .btn, .top .btn')) {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  }
}

/* 7) الختام: نبضة تسير على كل خط حتى تصل إلى الزر، ثلاث مرات فقط */
const closing = document.querySelector<HTMLElement>('.closing');
if (closing && !calm.matches) {
  const svg = closing.querySelector('svg')!;
  const lines = all<SVGPathElement>('path', svg);
  const dots = all('.pulses b', closing);
  const button = closing.querySelector<HTMLElement>('.btn')!;
  const lengths = lines.map((l) => l.getTotalLength());
  const RUN = 1350;
  const run = () => {
    const start = performance.now();
    let round = 0;
    const step = (now: number) => {
      const passed = now - start;
      const box = svg.getBoundingClientRect();
      dots.forEach((dot, i) => {
        const t = clamp((passed - round * RUN - Math.abs(i - 2) * 70) / (RUN * 0.78));
        const at = lines[i].getPointAtLength(lengths[i] * t * t * (3 - 2 * t));
        dot.style.transform = `translate(${((at.x / 1000) * box.width).toFixed(1)}px, ${((at.y / 200) * box.height).toFixed(1)}px)`;
        dot.style.opacity = t > 0 && t < 1 ? '1' : '0';
      });
      if (passed >= (round + 1) * RUN) {
        round++;
        button.classList.remove('arrive');
        void button.offsetWidth;
        button.classList.add('arrive');
      }
      if (round < 3) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    setTimeout(run, 500);
  }, { threshold: 0.75 });
  near.observe(svg);
}
