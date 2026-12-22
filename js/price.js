// Narx formulalari: mahsulot sahifasi (calc.js) va bosh sahifadagi tezkor hisob (home.js) uchun bitta joy.
window.Price = (function () {
  const C = window.HADID, M = T('m'), ASK = T('Sotuvchi aytadi');
  const num = (n, d = 0) => Number(n).toLocaleString(C.num, { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
  const money = (n, d = 2) => { const s = num(Math.round(n * 100) / 100, d); return C.lang === 'en' ? `$${s}` : `${s}\u00a0$`; };

  // R: narxlar jadvali, v: tanlangan qiymatlar, label: ularning ekrandagi nomi
  const compute = {
    grilyato(R, { v, label }) {
      const area = v.length * v.width, cells = Math.round((v.length * 1000 / v.cell) * (v.width * 1000 / v.cell)), unit = R[v.height][v.cell];
      return { total: area * unit, units: area, lines: [[T('Xona'), `${num(v.length, 1)} × ${num(v.width, 1)} ${M}`], [T('Maydon'), `${num(area, 2)} ${M}²`], [T('Katak'), label.cell], [T('Balandlik'), label.height], [T('1 m² narxi'), money(unit)]], tag: T('Shu xonaga {0} ta katak', num(cells)) };
    },
    diffuzor(R, { v, label }) {
      const ready = v.kind === 'tayyor', area = ready ? v.length * v.width : v.meters, t = R[v.kind][v.color], unit = t && (v.thick ? t[v.thick][v.strip] : t[v.strip]);
      const lines = [[T('Turi'), label.kind], [T('Rang'), label.color], [T('Balandligi'), label.strip]];
      if (v.thick) lines.push([T('Qalinligi'), label.thick]);
      if (ready) lines.push([T('Shift'), `${num(v.length, 1)} × ${num(v.width, 1)} ${M}`], [T('Maydon'), `${num(area, 2)} ${M}²`]); else lines.push([T('Uzunligi'), `${num(area, 1)} ${M}`]);
      lines.push([ready ? T('1 m² narxi') : T('1 metr narxi'), unit ? money(unit) : ASK]);
      return { total: unit ? area * unit : null, units: area, lines, tag: `${label.color}, ${num(area, 2)} ${M}${ready ? '²' : ''}` };
    },
    'led-chiroq'(R, { v, label }) {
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
  };

  // Tanlovga tegishli boʻlmagan maydon: get(kalit) hozirgi qiymatni beradi
  const usesThick = (R, color) => !R.tayyor[color] || !!R.tayyor[color]['0.3']; // oltin va kumush bitta qalinlikda
  // Shu shakl va modelda bor ranglar; null: hammasi bor
  function ledColors(R, get) {
    if (get('shape') === 'halqa') return R.ringColors;
    if (get('shape') !== 'chiziqli') return null;
    const m = R.linear[get('model')];
    return m.colors.filter((c) => !(c === 'oq' && (m.noWhite || []).includes(+get('len'))));
  }

  // Telegramga yuboriladigan xabar
  function order(name, res) {
    const t = [T('Assalomu alaykum! {0} boʻyicha yozyapman.', name), ...res.lines.filter(([, v]) => v !== ASK).map(([k, v]) => `${k}: ${v}`)];
    t.push(res.total == null ? T('Narxini aytib bera olasizmi?') : `${T('Dastlabki narx')}: ${money(res.total)}`);
    window.open(`https://t.me/${C.company.telegram}?text=${encodeURIComponent(t.join('\n').replace(/\u00a0/g, ' '))}`, '_blank', 'noopener');
  }
  return { num, money, compute, usesThick, ledColors, order, ASK };
})();
