// Bosh sahifa: hero foni, halqa chiroq, tezkor hisob.
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  // ── Hero foni: karta ustiga kelinsa oʻsha mahsulot ochiladi, aks holda oʻzi sekin almashadi ──
  const hero = document.querySelector('[data-hero]');
  const pics = [...hero.querySelectorAll('.hero-media picture')];
  const cards = [...hero.querySelectorAll('.hero-cards a')];
  const copies = [...hero.querySelectorAll('.hero-copy')];
  const pause = hero.querySelector('.hero-pause');
  const HOLD = 6, FADE = 1.4;
  let cur = cards.findIndex((c) => c.classList.contains('on')), stopped = calm, held = false, seen = true, z = 1, timer;

  const drift = (p) => gsap.fromTo(p.querySelector('img'), { scale: 1.06 }, { scale: 1, duration: HOLD + FADE * 2, ease: 'sine.out', overwrite: 'auto' });
  function go(n) {
    n = (n + pics.length) % pics.length;
    if (n === cur) return arm();
    const im = pics[n].querySelector('img');
    if (!im.complete || !im.naturalWidth) { im.loading = 'eager'; im.addEventListener('load', () => go(n), { once: true }); return; }
    const old = copies[cur], now = copies[n];
    cur = n;
    // Har rasmning oʻz matni bor: eskisi soʻnadi, yangisi pastdan chiqadi
    gsap.killTweensOf(copies.flatMap((k) => [k, ...k.children]));
    copies.forEach((k) => { if (k !== old && k !== now) k.classList.remove('on'); gsap.set([k, ...k.children], { clearProps: 'opacity,transform' }); });
    now.classList.add('on');
    if (calm) old.classList.remove('on');
    else {
      gsap.to(old, { opacity: 0, duration: 0.4, ease: 'sine.in', onComplete: () => { old.classList.remove('on'); gsap.set(old, { clearProps: 'opacity' }); } });
      gsap.fromTo(now.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, delay: 0.4, stagger: 0.1, ease: 'power2.out', clearProps: 'opacity,transform' });
    }
    cards.forEach((c, i) => c.classList.toggle('on', i === n));
    pics[n].style.zIndex = ++z;
    if (calm) gsap.set(pics[n], { opacity: 1 });
    else { drift(pics[n]); gsap.fromTo(pics[n], { opacity: 0 }, { opacity: 1, duration: FADE, ease: 'sine.inOut', overwrite: true }); }
    arm();
  }
  function arm() {
    clearTimeout(timer);
    const run = !stopped && !held && seen && !document.hidden;
    hero.classList.toggle('run', run);
    if (run) timer = setTimeout(() => go(cur + 1), HOLD * 1000);
  }
  let hoverT;
  cards.forEach((c, i) => {
    c.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; held = true; clearTimeout(hoverT); hoverT = setTimeout(() => go(i), 120); });
    c.addEventListener('pointerleave', () => { clearTimeout(hoverT); held = false; arm(); });
    c.addEventListener('focus', () => { if (c.matches(':focus-visible')) { held = true; go(i); } });
    c.addEventListener('blur', () => { held = false; arm(); });
  });
  const label = () => { pause.setAttribute('aria-pressed', stopped); pause.setAttribute('aria-label', stopped ? T('Animatsiyani davom ettirish') : T('Animatsiyani toʻxtatish')); };
  pause.addEventListener('click', () => { stopped = !stopped; label(); arm(); });
  document.addEventListener('visibilitychange', arm);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; arm(); }, { threshold: 0.35 }).observe(hero);
  label();
  addEventListener('load', () => pics.forEach((p) => { p.querySelector('img').loading = 'eager'; }));

  // ── Tezkor hisob: mahsulot tanlanadi, har birining oʻz maydonlari bor ──
  const quick = document.querySelector('[data-quick]'), sum = quick.querySelector('[data-sum]'), more = quick.querySelector('[data-more]');
  const C = window.HADID, { money, compute, usesThick, ledColors, order, ASK } = window.Price;
  const shown = { n: 0 };
  const item = () => quick.querySelector('[name=product]:checked');
  const group = (id) => quick.querySelector(`[data-group="${id}"]`);

  function tidy(id, g) { // tanlovga tegishli boʻlmagan maydonlar yashiriladi
    const R = C.rates[id], get = (k) => g.querySelector(`[name="${k}"]`).value;
    const key = id === 'diffuzor' ? 'kind' : id === 'led-chiroq' ? 'shape' : null;
    if (key) g.querySelectorAll('[data-when]').forEach((l) => { l.hidden = !l.dataset.when.split(' ').includes(get(key)); });
    if (id === 'diffuzor') g.querySelector('[name=thick]').closest('label').hidden = !usesThick(R, get('color'));
    if (id === 'led-chiroq') {
      const allow = ledColors(R, get), color = g.querySelector('[name=color]');
      for (const o of color.options) o.hidden = o.disabled = !!allow && !allow.includes(o.value);
      if (color.selectedOptions[0].disabled) color.value = [...color.options].find((o) => !o.disabled).value;
    }
  }
  function calc() {
    const id = item().value, g = group(id), v = {}, label = {}; let bad = null;
    tidy(id, g);
    for (const el of g.querySelectorAll('input, select')) {
      if (el.closest('label').hidden) continue;
      if (el.tagName === 'SELECT') { v[el.name] = el.value; label[el.name] = el.selectedOptions[0].text; continue; }
      const n = parseFloat(el.value), good = Number.isFinite(n) && n >= +el.min && n <= +el.max;
      el.setAttribute('aria-invalid', !good); v[el.name] = n;
      if (!good && !bad) bad = el;
    }
    return { id, bad, v, ...(!bad && compute[id](C.rates[id], { v, label })) };
  }
  const range = (el) => ({ m: T('{0} dan {1} m gacha son kiriting', el.min, el.max), sm: T('{0} dan {1} sm gacha son kiriting', el.min, el.max) }[el.dataset.unit] || T('{0} dan {1} gacha son kiriting', el.min, el.max));

  // Rasm tanlovga ergashadi: diffuzorda rang, LED da shakl boʻyicha
  const frame = quick.parentNode.querySelector('.quick-img');
  let pic = frame.querySelector('img').getAttribute('src');
  function picture(r) {
    const src = C.root + { grilyato: 'img/grilyato-lobbi-1920.webp', diffuzor: `img/diffuzor-${r.v.color}.webp`, 'led-chiroq': `img/shakl-${r.v.shape}.webp` }[r.id];
    if (src === pic) return;
    pic = src;
    const im = new Image(); im.alt = [item().dataset.label, r.tag].filter(Boolean).join(': '); im.src = src;
    im.decode().then(() => {
      if (pic !== src) return;
      const old = [...frame.children];
      frame.append(im);
      if (calm) old.forEach((o) => o.remove());
      else gsap.fromTo(im, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'sine.inOut', onComplete: () => old.forEach((o) => o.remove()) });
    }).catch(() => {});
  }
  function show(now) {
    const r = calc();
    gsap.killTweensOf(shown);
    sum.classList.toggle('bad', !!r.bad); sum.classList.toggle('ask', !r.bad && r.total == null);
    if (!r.bad) picture(r);
    if (r.bad) { sum.textContent = range(r.bad); return; }
    if (r.total == null) { sum.textContent = ASK; return; }
    gsap.to(shown, { n: r.total, duration: calm || now === true ? 0 : 0.5, ease: 'power2.out', onUpdate: () => { sum.textContent = money(shown.n, 1); }, onComplete: () => { sum.textContent = money(r.total); } });
  }
  function choose() {
    const id = item().value, h = quick.offsetHeight;
    quick.querySelectorAll('[data-group]').forEach((g) => { g.hidden = g.dataset.group !== id; });
    more.setAttribute('href', `${id}.html#hisob`);
    show(true);
    if (quick.offsetHeight !== h) ScrollTrigger.refresh();
  }
  quick.addEventListener('input', (e) => (e.target.name === 'product' ? choose() : show()));
  quick.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = calc();
    if (r.bad) { show(); r.bad.focus(); return; }
    order(item().dataset.label, r);
  });
  choose(); // brauzer orqaga qaytganda eski tanlovni saqlab qolishi mumkin

  const big = document.querySelector('[data-big]');
  if (calm) { big.classList.add('still'); return; }
  drift(pics[cur]);
  gsap.from('.hero-cards a', { y: 40, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'power3.out', delay: 0.15, clearProps: 'all' });
  gsap.to('.hero-media', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

  // ── HADID ART: halqa yuqoridan tushadi, yozuv scroll bilan chapga yuradi ──
  gsap.fromTo('.big-ring', { yPercent: -40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: big, start: 'top 95%', end: 'top top', scrub: true } });
  const word = big.querySelector('.big-word');
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: big, start: 'top 80%', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true } })
    .fromTo(word, { x: () => innerWidth * 0.3 }, { x: 0, duration: 80 })
    .to(word, { x: () => Math.min(0, innerWidth - word.offsetWidth), duration: 130 });
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());

  // ── Mahsulot kartalari ustma-ust yigʻiladi: keyingisi chiqqanda oldingisi kichrayadi ──
  const deck = gsap.utils.toArray('[data-card]');
  deck.forEach((c, i) => {
    gsap.fromTo(c.querySelector('img'), { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top top', scrub: true } });
    if (deck[i + 1]) gsap.to(c.querySelector('.card-in'), { scale: 0.93, ease: 'none', scrollTrigger: { trigger: deck[i + 1], start: 'top 85%', end: 'top 12%', scrub: true } });
  });

  gsap.from('.reels li', { x: 120, opacity: 0, stagger: 0.08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.reels', start: 'top 85%' } });
  gsap.fromTo('[data-steps]', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '[data-steps]', start: 'top 80%', end: 'bottom 55%', scrub: true } });
})();
