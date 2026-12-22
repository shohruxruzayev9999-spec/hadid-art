// Qilingan ishlar: tur boʻyicha saralash va rasmni kattalashtirish.
(function () {
  const box = document.querySelector('[data-viewer]');
  if (!box) return;
  const img = box.querySelector('img'), name = box.querySelector('p b'), kind = box.querySelector('p span');
  let list = [], at = 0, from = null;

  const shown = () => [...document.querySelectorAll('[data-work]')].filter((a) => !a.closest('li').hidden);
  function go(n) {
    at = (n + list.length) % list.length;
    const a = list[at], text = a.closest('li').querySelector('p');
    img.src = a.href; img.alt = a.querySelector('img').alt;
    name.textContent = text.querySelector('b').textContent;
    kind.textContent = [...text.querySelectorAll('span')].map((s) => s.textContent).join(', ');
    for (const d of [1, -1]) new Image().src = list[(at + d + list.length) % list.length].href;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-work]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); list = shown(); from = a; go(list.indexOf(a));
    box.showModal(); window.lenis && window.lenis.stop();
  });
  box.addEventListener('close', () => { window.lenis && window.lenis.start(); img.removeAttribute('src'); from && from.focus({ preventScroll: true }); });
  box.querySelector('.v-x').addEventListener('click', () => box.close());
  box.querySelector('.v-p').addEventListener('click', () => go(at - 1));
  box.querySelector('.v-n').addEventListener('click', () => go(at + 1));
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(at - 1); if (e.key === 'ArrowRight') go(at + 1); });
  let x0 = null; // telefonda barmoq bilan surish
  box.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener('touchend', (e) => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) go(at + (d < 0 ? 1 : -1)); x0 = null; });

  const picks = [...document.querySelectorAll('[data-pick]')];
  picks.forEach((b) => b.addEventListener('click', () => {
    picks.forEach((p) => p.setAttribute('aria-pressed', p === b));
    document.querySelectorAll('[data-works] li').forEach((li) => { li.hidden = !!b.dataset.pick && li.dataset.kind !== b.dataset.pick; });
    window.ScrollTrigger && ScrollTrigger.refresh();
  }));
})();
