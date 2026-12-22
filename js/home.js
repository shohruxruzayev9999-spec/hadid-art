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

  // ── Tezkor hisob (grilyato) ──
  const form = document.querySelector('[data-quick]'), sum = form.querySelector('[data-sum]'), C = window.HADID;
  const num = (n, d = 2) => Number(n).toLocaleString(C.num, { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
  const usd = (s) => (C.lang === 'en' ? '$' + s : s + '\u00a0$');
  const shown = { n: 0 };
  function calc() {
    const f = form.elements; let ok = true;
    for (const el of [f.length, f.width].map((x) => (x instanceof Element ? x : form.querySelector('[name=length]')))) {
      const n = parseFloat(el.value), good = Number.isFinite(n) && n >= +el.min && n <= +el.max;
      el.setAttribute('aria-invalid', !good); ok = ok && good;
    }
    if (!ok) return null;
    const a = parseFloat(form.querySelector('[name=length]').value), b = parseFloat(f.width.value), cell = f.cell, height = f.height;
    return { a, b, cell: cell.selectedOptions[0].text, height: height.selectedOptions[0].text, total: Math.round(a * b * C.grilyato[height.value][cell.value] * 100) / 100 };
  }
  function show() {
    const r = calc();
    gsap.killTweensOf(shown);
    if (!r) { sum.textContent = T('1–40 m kiriting'); sum.classList.add('bad'); return; }
    sum.classList.remove('bad');
    gsap.to(shown, { n: r.total, duration: calm ? 0 : 0.5, ease: 'power2.out', onUpdate: () => { sum.textContent = usd(num(shown.n, 1)); }, onComplete: () => { sum.textContent = usd(num(r.total)); } });
  }
  const first = calc(); if (first) { shown.n = first.total; sum.textContent = usd(num(first.total)); }
  form.addEventListener('input', show);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = calc();
    if (!r) { form.querySelector('[aria-invalid=true]').focus(); return; }
    const t = [T('Assalomu alaykum! Grilyato shift buyurtma qilmoqchiman.'), `${T('Xona')}: ${num(r.a)} × ${num(r.b)} ${T('m')}`, `${T('Katak')}: ${r.cell}`, `${T('Balandlik')}: ${r.height}`, `${T('Dastlabki narx')}: ${usd(num(r.total))}`];
    window.open(`https://t.me/${C.company.telegram}?text=${encodeURIComponent(t.join('\n').replace(/\u00a0/g, ' '))}`, '_blank', 'noopener');
  });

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
