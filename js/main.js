// Hamma sahifalar uchun umumiy: menyu, silliq scroll, xabarlar.
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  // Silliq scroll — Lenis (MIT, github.com/darkroomengineering/lenis)
  let lenis;
  if (!calm) {
    lenis = new Lenis({ lerp: 0.11 });
    window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Ichki havolalar
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault(); close();
    history.pushState(null, '', a.getAttribute('href'));
    lenis ? lenis.scrollTo(el, { offset: -72, duration: 1.4 }) : el.scrollIntoView();
  });

  // Yuqori panel rangi ostidagi sahnaga moslashadi
  const top = document.querySelector('[data-top]');
  const scene = document.querySelector('.hero, .p-hero');
  const tone = () => {
    const over = scene && scene.getBoundingClientRect().bottom > 130;
    top.classList.toggle('solid', !over && scrollY > 8);
    top.classList.toggle('dark', !!over && scene.dataset.tone === 'dark');
  };
  addEventListener('scroll', tone, { passive: true });
  addEventListener('resize', tone);
  document.addEventListener('tone', tone);
  tone();

  // Mobil menyu
  const burger = document.querySelector('.burger');
  const close = () => { document.body.classList.remove('menu'); burger.setAttribute('aria-expanded', 'false'); lenis && lenis.start(); };
  burger.addEventListener('click', () => {
    if (document.body.classList.contains('menu')) return close();
    document.body.classList.add('menu'); burger.setAttribute('aria-expanded', 'true'); lenis && lenis.stop();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { close(); burger.focus(); } });

  // Til menyusi: tashqariga bosilsa yoki Escape bilan yopiladi
  const lang = document.querySelector('[data-lang]');
  if (lang) {
    document.addEventListener('click', (e) => { if (!lang.contains(e.target)) lang.open = false; });
    lang.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lang.open) { lang.open = false; lang.querySelector('summary').focus(); } });
  }

  // Xabar
  const toast = document.querySelector('[data-toast]');
  let tt;
  window.say = (text) => { toast.textContent = text; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 4200); };
  const why = {
    phone: T('Telefon raqami hali qoʻshilmagan.'),
    telegram: T('Sotuvchining Telegram manzili hali qoʻshilmagan.'),
    instagram: T('Instagram sahifasi hali qoʻshilmagan.'),
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-missing]'); if (b) window.say(why[b.dataset.missing]); });

  if (calm) return;
  document.querySelectorAll('[data-parallax] img').forEach((im) => gsap.fromTo(im, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  document.querySelectorAll('[data-reveal]').forEach((f) => gsap.fromTo(f, { clipPath: 'inset(14% 14% 14% 14% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', ease: 'none', scrollTrigger: { trigger: f, start: 'top 90%', end: 'top 30%', scrub: true } }));
  addEventListener('load', () => ScrollTrigger.refresh());
})();
