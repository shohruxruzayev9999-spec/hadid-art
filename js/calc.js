// Kalkulyator: jonli koʻrinish, hisob, PDF, Telegram.
(function () {
  const P = window.PRODUCT, C = window.HADID, R = P.rates, V = window.Views;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.getElementById('hisob');
  const form = root.querySelector('form');
  const $ = (s) => root.querySelector(s);
  const view = $('[data-view]'), canvas = view.querySelector('canvas'), plan = $('[data-plan]'), tag = $('[data-tag]');
  const dur = calm ? 0 : 0.7, M = T('m');
  const ASK = T('Sotuvchi aytadi');

  // ── Raqamlar ──
  const num = (n, d = 0) => Number(n).toLocaleString(C.num, { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
  const k1 = (n) => Math.round(n / 1000) * 1000; // soʻm: birlik narxi avval yaxlitlanadi, keyin koʻpaytiriladi
  const som = (n) => `${num(k1(n))}\u00a0${T('soʻm')}`;
  const money = (n) => (P.currency === 'USD' ? (C.lang === 'en' ? `$${num(Math.round(n * 100) / 100, 2)}` : `${num(Math.round(n * 100) / 100, 2)}\u00a0$`) : som(n));
  const inSom = (n) => (P.currency === 'USD' && C.usdRate ? `≈ ${som(n * C.usdRate)}` : '');

  // ── Qiymatlarni oʻqish ──
  let result = null, sig = '';
  const qty = form.elements.qty;
  const radio = (k) => form.querySelector(`input[name="${k}"]:checked`);
  function read() {
    const v = {}, label = {}; let ok = true;
    for (const el of form.elements) {
      if (!el.name || el.closest('[hidden]')) continue;
      if (el.type === 'radio') { if (el.checked) { v[el.name] = el.value; label[el.name] = el.dataset.label; } continue; }
      const n = parseFloat(el.value), good = Number.isFinite(n) && n >= +el.min && n <= +el.max;
      v[el.name] = n;
      el.setAttribute('aria-invalid', !good);
      el.closest('.f').querySelector('.err').hidden = good;
      ok = ok && good;
    }
    return { v, label, ok };
  }

  // Shaklga tegishli boʻlmagan maydonlar va shu modelda yoʻq ranglar yashiriladi
  function tidy() {
    if (P.id === 'diffuzor') {
      const kind = radio('kind').value, byColor = R.tayyor[radio('color').value];
      form.querySelectorAll('[data-when]').forEach((f) => { f.hidden = f.dataset.when !== kind; });
      form.querySelector('[name="thick"]').closest('.f').hidden = !!byColor && !byColor['0.3']; // oltin va kumush bitta qalinlikda
      return;
    }
    if (P.id !== 'led-chiroq') return;
    const shape = radio('shape').value;
    form.querySelectorAll('[data-when]').forEach((f) => { f.hidden = !f.dataset.when.split(' ').includes(shape); });
    let allow = null;
    if (shape === 'chiziqli') { const m = R.linear[radio('model').value]; allow = m.colors.filter((c) => !(c === 'oq' && (m.noWhite || []).includes(+radio('len').value))); }
    if (shape === 'halqa') allow = R.ringColors;
    const opts = [...form.querySelectorAll('input[name="color"]')];
    opts.forEach((o) => { const off = !!allow && !allow.includes(o.value); o.disabled = off; o.closest('.swatch').hidden = off; });
    if (radio('color').disabled) opts.find((o) => !o.disabled).checked = true;
  }

  // ── Formulalar ──
  const compute = {
    grilyato({ v, label }) {
      const area = v.length * v.width, cells = Math.round((v.length * 1000 / v.cell) * (v.width * 1000 / v.cell)), unit = R[v.height][v.cell];
      return { total: area * unit, units: area, lines: [[T('Xona'), `${num(v.length, 1)} × ${num(v.width, 1)} ${M}`], [T('Maydon'), `${num(area, 2)} ${M}²`], [T('Katak'), label.cell], [T('Balandlik'), label.height], [T('1 m² narxi'), money(unit)]], tag: T('Shu xonaga {0} ta katak', num(cells)) };
    },
    diffuzor({ v, label }) {
      const ready = v.kind === 'tayyor', area = ready ? v.length * v.width : v.meters, t = R[v.kind][v.color], unit = t && (v.thick ? t[v.thick][v.strip] : t[v.strip]);
      const lines = [[T('Turi'), label.kind], [T('Rang'), label.color], [T('Balandligi'), label.strip]];
      if (v.thick) lines.push([T('Qalinligi'), label.thick]);
      if (ready) lines.push([T('Shift'), `${num(v.length, 1)} × ${num(v.width, 1)} ${M}`], [T('Maydon'), `${num(area, 2)} ${M}²`]); else lines.push([T('Uzunligi'), `${num(area, 1)} ${M}`]);
      lines.push([ready ? T('1 m² narxi') : T('1 metr narxi'), unit ? money(unit) : ASK]);
      return { total: unit ? area * unit : null, units: area, lines, tag: `${label.color}, ${num(area, 2)} ${M}${ready ? '²' : ''}` };
    },
    'led-chiroq'({ v, label }) {
      const lines = [[T('Shakli'), label.shape]]; let unit = null;
      if (v.shape === 'chiziqli') {
        const m = R.linear[v.model], i = R.sizes.indexOf(+v.len);
        unit = (v.color === 'teri' ? m.teri : m.price)[i];
        lines.push([T('Uzunligi'), label.len], [T('Model'), v.model], [T('Quvvati'), `${R.watt[m.watt][i]} ${T('W')}`]);
      } else if (v.shape === 'halqa') {
        const d = Math.round(v.dia / 10) * 10;
        unit = R.ring[v.ring][(d - 60) / 10];
        lines.push([T('Diametri'), T('{0} sm', d)], [T('Model'), v.ring]);
      } else lines.push([T('Umumiy eni'), T('{0} sm', num(v.span))]);
      lines.push([T('Rang'), label.color], [T('Soni'), T('{0} dona', num(v.qty))], [T('1 dona narxi'), unit ? money(unit) : ASK]);
      return { total: unit ? v.qty * unit : null, units: v.qty, lines, tag: `${label.shape}, ${label.color.toLocaleLowerCase(C.lang)}` };
    },
  }[P.id];

  // ── Koʻrinishlar ──
  const svgText = (x, y, t, extra = '') => `<text x="${x}" y="${y}" ${extra}>${t}</text>`;
  function room(a, b, inner, la, lb) { // reja: nisbatlar haqiqiy
    const k = Math.min(132 / a, 96 / b), w = a * k, h = b * k, x = (190 - w - 34) / 2, y = (136 - h) / 2 - 5;
    plan.innerHTML = `<rect class="r" x="${x}" y="${y}" width="${w}" height="${h}"/>${inner(x, y, w, h, k)}${svgText(x + w / 2, y + h + 14, la, 'text-anchor="middle"')}${svgText(x + w + 6, y + h / 2 + 4, lb)}`;
  }
  const anim = P.id === 'grilyato'
    ? { length: 6, width: 4, cell: 100, height: 40 }
    : { size: 120, bw: 50, bh: 75, on: 1, shape: 'chiziqli', c: [31, 31, 32] };
  const paint = { grilyato: () => V.grilyato(canvas, anim), 'led-chiroq': () => V.led(canvas, anim) }[P.id];
  const tween = (to) => gsap.to(anim, { ...to, duration: dur, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint });
  function swapPic(v) {
    view.querySelectorAll('.pics img').forEach((im) => { const on = im.dataset.v === v; im.classList.toggle('on', on); on ? im.removeAttribute('aria-hidden') : im.setAttribute('aria-hidden', 'true'); });
  }
  const show = {
    grilyato(v) { tween({ length: v.length, width: v.width, cell: +v.cell, height: +v.height }); },
    diffuzor(v) {
      swapPic(v.color);
      plan.toggleAttribute('hidden', v.kind !== 'tayyor');
      if (v.kind === 'tayyor') room(v.length, v.width, (x, y, w, h) => { let s = ''; for (let j = 8; j < h - 4; j += 9) { s += `<path d="M${x} ${y + j}`; for (let i = 0; i + 8 <= w; i += 8) s += `q4 ${(i / 8) % 2 ? 6 : -6} 8 0`; s += '"/>'; } return s; }, `${num(v.length, 1)} ${M}`, `${num(v.width, 1)} ${M}`);
    },
    'led-chiroq'(v) {
      const c = V.hex(radio('color').dataset.hex), m = (v.model || v.ring || '').match(/(\d+)\/(\d+)/) || [0, 50, 75];
      const to = { size: +(v.len || v.dia || v.span), bw: +m[1], bh: +m[2] };
      gsap.to(anim.c, { 0: c[0], 1: c[1], 2: c[2], duration: dur, onUpdate: paint });
      if (anim.next !== v.shape && !calm) { // shakl almashganda chiroq oʻchib, yangisi yonadi
        anim.next = v.shape;
        gsap.killTweensOf(anim);
        gsap.timeline({ onUpdate: paint }).to(anim, { on: 0, duration: 0.3, ease: 'sine.in' }).add(() => { Object.assign(anim, to, { shape: anim.next }); }).to(anim, { on: 1, duration: 0.8, ease: 'sine.out' });
      } else { anim.shape = anim.next = v.shape; tween({ ...to, on: 1 }); }
    },
  }[P.id];

  // ── Yangilash ──
  const total = $('[data-total]'), stale = $('[data-stale]'), sum = $('[data-sum]'), approx = $('[data-som]'), ask = $('[data-ask]');
  const submit = form.querySelector('[type=submit]'), tg = $('[data-tg]');
  const extra = (price, units) => (price == null ? T('alohida hisoblanadi') : som(price * units));
  const services = (res) => { $('[data-delivery]').textContent = res.total > C.services.deliveryFrom ? T('bor') : T('{0} $ dan oshsa', C.services.deliveryFrom); $('[data-install]').textContent = extra(C.services.install[P.id], res.units); };
  let open = false; // «Hisoblash» bosilganmi
  function update() {
    tidy();
    const st = read();
    if (!st.ok) { if (!total.hidden) stale.hidden = false; return null; }
    const res = compute(st), free = res.total == null;
    res.sig = JSON.stringify(st.v);
    $('[data-lines]').innerHTML = res.lines.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    tag.textContent = res.tag;
    show(st.v, res);
    // Narxi kelishiladigan tanlovda hisoblash shart emas: darrov sotuvchiga yuboriladi
    submit.hidden = free; $('[data-pdf]').textContent = free ? T('Hisobni yuklab olish (PDF)') : T('Narxni yuklab olish (PDF)'); ask.hidden = !free; sum.hidden = free;
    tg.className = `btn wide ${free ? 'main' : 'line'}`;
    if (free) { result = res; sig = res.sig; total.hidden = false; stale.hidden = true; approx.textContent = ''; services(res); }
    else { total.hidden = !open; if (open) stale.hidden = res.sig === sig; }
    return res;
  }
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.range) form.elements[t.dataset.range].value = t.value;
    else if (t.type === 'number' && t !== qty) { const r = form.querySelector(`[data-range="${t.name}"]`); if (r) r.value = t.value; }
    update();
  });
  form.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    qty.value = Math.min(999, Math.max(1, (parseInt(qty.value, 10) || 0) + +b.dataset.step)); update();
  }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = update();
    if (!res) { form.querySelector('[aria-invalid="true"]').focus(); return; }
    if (res.total == null) return;
    open = true; result = res; sig = res.sig; stale.hidden = true; total.hidden = false;
    services(res);
    approx.textContent = inSom(res.total);
    const o = { n: 0 };
    gsap.to(o, { n: res.total, duration: calm ? 0 : 0.9, ease: 'power3.out', onUpdate: () => { sum.textContent = money(o.n); }, onComplete: () => { sum.textContent = money(res.total); ScrollTrigger.refresh(); } });
    const box = total.getBoundingClientRect();
    const under = innerWidth <= 1000 ? view.getBoundingClientRect().bottom + 16 : 84;
    if (box.bottom > innerHeight || box.top < under) window.lenis ? window.lenis.scrollTo(total, { offset: -under - 8 }) : scrollBy({ top: box.top - under - 8 });
  });

  // ── PDF ──
  const ascii = (s) => String(s).replace(/[ʻʼ’‘]/g, "'").replace(/\u00a0|\u202f/g, ' ').replace(/—/g, '-').replace(/≈/g, '~');
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const toData = (im, w, h, type = 'image/jpeg') => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); return c.toDataURL(type, 0.86); };
  function snapshot() {
    try {
      if (canvas) return { data: canvas.toDataURL('image/jpeg', 0.9), k: canvas.height / canvas.width };
      return { data: toData(view.querySelector('.pics img.on'), 1376, 768), k: 768 / 1376 };
    } catch { return null; } // fayl toʻgʻridan-toʻgʻri ochilganda brauzer rasmni bermaydi
  }
  async function logoData() {
    try { const im = new Image(); im.src = C.root + 'img/logo-mark.webp'; await im.decode(); return { data: toData(im, im.naturalWidth * 2, im.naturalHeight * 2, 'image/png'), k: im.naturalWidth / im.naturalHeight }; } catch { return null; }
  }
  // PDF ichidagi shrift faqat lotincha: kirill, turk va xitoy yozuvi rasm qilib qoʻyiladi
  const uni = !['uz', 'en'].includes(C.lang), FONT = getComputedStyle(document.body).fontFamily, PX = 5, MM = 0.3528;
  const pen = document.createElement('canvas').getContext('2d');
  const face = (size, bold) => `${bold ? 700 : 400} ${size * PX}px ${FONT}`;
  function glyphs(t, size, bold, col) {
    pen.font = face(size, bold);
    const c = document.createElement('canvas'), w = Math.max(1, Math.ceil(pen.measureText(t).width) + 4), h = Math.ceil(size * PX * 1.5), base = size * PX * 1.1;
    c.width = w; c.height = h;
    const x = c.getContext('2d'); x.font = face(size, bold); x.fillStyle = `rgb(${col})`; x.fillText(t, 1, base);
    return { data: c.toDataURL('image/png'), w: (w / PX) * MM, h: (h / PX) * MM, base: (base / PX) * MM };
  }
  function wrap(t, size, mm) {
    pen.font = face(size, false);
    const max = (mm / MM) * PX, cjk = C.lang === 'zh', out = ['']; // xitoychada soʻz orasi yoʻq
    for (const w of cjk ? [...t] : t.split(' ')) { const next = out[out.length - 1] + (cjk || !out[out.length - 1] ? '' : ' ') + w; if (pen.measureText(next).width > max) out.push(w); else out[out.length - 1] = next; }
    return out;
  }
  $('[data-pdf]').addEventListener('click', async (e) => {
    const b = e.currentTarget, text = b.textContent;
    if (!stale.hidden) { window.say(T('Oʻlcham oʻzgargan. Avval «Hisoblash» tugmasini bosing.')); return; }
    b.disabled = true; b.textContent = T('PDF tayyorlanmoqda');
    try {
      if (!window.jspdf) await load(C.root + 'vendor/jspdf.umd.min.js');
      const logo = await logoData();
      const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), X = 20, W = 170; let y = 24;
      if (uni) await Promise.all([400, 700].map((w) => document.fonts.load(`${w} 40px ${FONT}`, P.name)));
      const put = (t, x, yy, size, bold, col = [23, 21, 15], opt) => {
        if (uni) { const g = glyphs(String(t), size, bold, col); d.addImage(g.data, 'PNG', opt && opt.align === 'right' ? x - g.w : x, yy - g.base, g.w, g.h, undefined, 'FAST'); return; }
        d.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...col).text(ascii(t), x, yy, opt);
      };
      const grey = [107, 102, 90], right = { align: 'right' };
      let lx = X;
      if (logo) { d.addImage(logo.data, 'PNG', X, y - 10.5, 13 * logo.k, 13); lx = X + 13 * logo.k + 4; }
      put(C.company.name, lx, y, 22, true);
      put(new Date().toLocaleDateString(C.num), X + W, y, 10, false, grey, right);
      y += 6; d.setFillColor(217, 162, 115).rect(X, y, W, 0.8, 'F'); y += 12;
      put(T('{0}: dastlabki hisob', P.name), X, y, 15, true); y += 7;
      const s = snapshot();
      if (s) { const h = Math.min(W * s.k, 92), w = h / s.k; d.addImage(s.data, 'JPEG', X, y, w, h); y += h; }
      y += 10;
      for (const [k, v] of result.lines) { put(k, X, y, 11, false, grey); put(v, X + W, y, 11, false, undefined, right); d.setDrawColor(227, 223, 213).line(X, y + 3, X + W, y + 3); y += 8.6; }
      y += 3; d.setFillColor(246, 232, 220).rect(X, y, W, 19, 'F');
      const free = result.total == null;
      put(T('Mahsulot narxi'), X + 6, y + 12, 12, false); put(free ? T('Sotuvchi bilan kelishiladi') : money(result.total), X + W - 6, y + 12.5, free ? 13 : 17, true, undefined, right); y += 27;
      if (!free && inSom(result.total)) { put(inSom(result.total), X + W - 6, y - 1, 10, false, grey, right); y += 6; }
      for (const [k, v] of [[T('Yetkazib berish'), $('[data-delivery]').textContent], [T('Oʻrnatish'), $('[data-install]').textContent]]) { put(k, X, y, 11, false, grey); put(v, X + W, y, 11, false, undefined, right); y += 7.5; }
      y += 3;
      const note = (P.confirmed ? '' : T('Namunaviy narxlar asosida hisoblangan.') + ' ') + T('Bu dastlabki hisob. Yakuniy narx oʻlchov olingandan keyin tasdiqlanadi.');
      if (uni) wrap(note, 9, W).forEach((l, i) => put(l, X, y + i * 4.6, 9, false, grey));
      else d.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...grey).text(d.splitTextToSize(ascii(note), W), X, y);
      const who = [C.company.phone, C.company.telegram && `t.me/${C.company.telegram}`, C.company.address].filter(Boolean).join('   ');
      if (who) put(who, X, 285, 10, false);
      d.save(`hadid-art-${P.id}-hisob.pdf`);
    } catch (err) { console.error(err); window.say(T('PDF yaratilmadi. Internetni tekshirib, qayta bosing.')); }
    b.disabled = false; b.textContent = text;
  });

  // ── Telegram ──
  tg.addEventListener('click', () => {
    if (!C.company.telegram) { window.say(T('Sotuvchining Telegram manzili hali qoʻshilmagan.')); return; }
    const res = update(); if (!res) { window.say(T('Avval oʻlchamlarni toʻgʻri kiriting.')); return; }
    const t = [T('Assalomu alaykum! {0} boʻyicha yozyapman.', P.name), ...res.lines.filter(([, v]) => v !== ASK).map(([k, v]) => `${k}: ${v}`)];
    t.push(res.total == null ? T('Narxini aytib bera olasizmi?') : `${T('Dastlabki narx')}: ${money(res.total)}`);
    window.open(`https://t.me/${C.company.telegram}?text=${encodeURIComponent(t.join('\n').replace(/\u00a0/g, ' '))}`, '_blank', 'noopener');
  });

  // ── Ishga tushirish ──
  if (paint) {
    if (P.id === 'led-chiroq') { V.room.onload = paint; V.room.src = C.root + 'img/led-xona.webp'; anim.next = radio('shape').value; }
    new ResizeObserver(paint).observe(canvas);
    document.fonts && document.fonts.ready.then(paint);
  }
  update();
  // Hisob paneli ekranga sigʻmasa, pastki qismi koʻrinib tursin
  const bill = $('.bill');
  const stick = () => bill.style.setProperty('--top', `${Math.min(84, innerHeight - bill.offsetHeight - 16)}px`);
  new ResizeObserver(stick).observe(bill); addEventListener('resize', stick);
})();
