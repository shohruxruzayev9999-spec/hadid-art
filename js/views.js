// Kalkulyator koʻrinishlari: grilyato chizmasi (2D) va LED chiroq (xonadagi haqiqiy oʻlchamda).
(function () {
  const { fit, hex, mix, rgb } = window.Grid;
  const num = (n, d = 0) => Number(n).toLocaleString(window.HADID.num, { maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
  const FONT = getComputedStyle(document.body).fontFamily;

  // ── Grilyato: oq fonda, chapda xona rejasi, oʻngda 1 × 1 m boʻlak ──
  function grilyato(canvas, a) {
    const { ctx, w, h } = fit(canvas);
    const ink = '#16130f', mute = '#625d51', bar = '#2a2721';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    const small = w < 520, fs = small ? 12 : 14, pad = small ? 14 : 24, top = pad + fs + 12;
    const text = (t, x, y, o = {}) => { ctx.font = `${o.bold ? 700 : 400} ${fs}px ${FONT}`; ctx.fillStyle = o.color || ink; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic'; ctx.fillText(t, x, y); };

    const strip = 46, side = Math.min(h - top - pad - strip, w * (small ? 0.42 : 0.36));
    const fx = w - pad - side, fy = top;

    // Xona rejasi
    const bw = fx - pad * (small ? 2 : 3.2) - (small ? 34 : 46), bh = h - top - pad - 22;
    const k = Math.min(bw / a.length, bh / a.width), rw = a.length * k, rh = a.width * k, rx = pad + (bw - rw) / 2, ry = top;
    const step = (a.cell / 1000) * k;
    ctx.fillStyle = step < 2 ? '#e9e5da' : '#fff'; ctx.fillRect(rx, ry, rw, rh);
    if (step >= 2) {
      ctx.strokeStyle = bar; ctx.globalAlpha = Math.min(1, 0.35 + step / 26); ctx.lineWidth = Math.max(0.6, Math.min(1.6, step * 0.1));
      ctx.beginPath();
      for (let x = step; x < rw - 0.5; x += step) { ctx.moveTo(rx + x, ry); ctx.lineTo(rx + x, ry + rh); }
      for (let y = step; y < rh - 0.5; y += step) { ctx.moveTo(rx, ry + y); ctx.lineTo(rx + rw, ry + y); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(rx, ry, rw, rh);
    text(T('Xona rejasi'), rx, pad + fs, { color: mute });
    text(`${num(a.length, 1)} ${T('m')}`, rx + rw / 2, ry + rh + fs + 7, { align: 'center', bold: true });
    text(`${num(a.width, 1)} ${T('m')}`, rx + rw + 8, ry + rh / 2, { base: 'middle', bold: true });

    // 1 × 1 m boʻlak: kataklar soni shu yerda sanaladi
    const m = side / 1000, p = a.cell * m, line = Math.max(1.4, 10 * m);
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, side, side); ctx.clip();
    ctx.fillStyle = '#f0d3ba'; ctx.fillRect(fx, fy, p, p);
    ctx.fillStyle = bar;
    for (let x = 0; x <= side + p; x += p) ctx.fillRect(fx + x - line / 2, fy, line, side);
    for (let y = 0; y <= side + p; y += p) ctx.fillRect(fx, fy + y - line / 2, side, line);
    ctx.restore();
    ctx.strokeStyle = bar; ctx.lineWidth = line; ctx.strokeRect(fx, fy, side, side);
    const n = Math.round((1000 / a.cell) ** 2);
    text(small ? T('1 m²: {0} ta', n) : T('1 m² da {0} ta katak', n), fx, pad + fs, { bold: true });

    // Yon kesim: profil balandligi
    const sy = fy + side + 16, ph = a.height * 0.5;
    ctx.fillStyle = bar; ctx.fillRect(fx, sy, side, 1.5);
    for (let x = 0; x <= side + 0.5; x += p) ctx.fillRect(Math.min(fx + x, fx + side - 2), sy, 2, ph);
    text(small ? T('{0} mm', Math.round(a.height)) : T('balandligi {0} mm', Math.round(a.height)), fx, sy + 22 + fs, { color: mute });
  }

  // ── LED: kamera va xona oʻlchami fon rasmidan olingan (px, m) ──
  const PIC = { w: 1376, h: 768, vx: 688, vy: 425, f: 1327 }, LIFT = 0.6;
  const room = new Image();
  const WARM = [255, 206, 142];

  function shapePath(shape, S, bw) { // S, bw — metrda. Qaytaradi: [tashqi, ichki] juftliklari (x, y, z)
    const out = [], TAU = Math.PI * 2;
    if (shape === 'chiziqli' || shape === 'tolqin') {
      const N = shape === 'tolqin' ? 72 : 24, A = shape === 'tolqin' ? Math.min(0.11, S * 0.05) : 0;
      for (let i = 0; i <= N; i++) { const t = i / N, x = (t - 0.5) * S, y = A * Math.sin(t * TAU * 1.5); out.push([[x, y, -bw / 2], [x, y, bw / 2]]); }
      return { out, closed: false };
    }
    const K = { halqa: 72, kvadrat: 4, oltiburchak: 6 }[shape], turn = { halqa: 0, kvadrat: Math.PI / 4, oltiburchak: 0 }[shape];
    const R = shape === 'kvadrat' ? S / Math.SQRT2 : S / 2, ap = R * Math.cos(Math.PI / K), inner = (ap - bw) / ap, sub = K > 10 ? 1 : 12;
    for (let i = 0; i < K; i++) for (let j = 0; j < sub; j++) {
      const p = (q) => { const g = turn + (q * TAU) / K; return [Math.cos(g) * R, Math.sin(g) * R]; };
      const A = p(i), B = p(i + 1), t = j / sub, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
      out.push([[x, 0, z], [x * inner, 0, z * inner]]);
    }
    out.push(out[0]);
    return { out, closed: true };
  }

  function led(canvas, a) {
    const { ctx, w, h } = fit(canvas);
    const s = Math.max(w / PIC.w, h / PIC.h), ox = (w - PIC.w * s) / 2, oy = (h - PIC.h * s) * 0.06;
    ctx.fillStyle = '#4a4036'; ctx.fillRect(0, 0, w, h);
    if (room.complete && room.naturalWidth) ctx.drawImage(room, ox, oy, PIC.w * s, PIC.h * s);
    ctx.fillStyle = `rgba(16,12,8,${0.12 + (1 - a.on) * 0.34})`; ctx.fillRect(0, 0, w, h);

    const S = a.size / 100, bw = a.bw / 1000, bh = a.bh / 1000;
    const zc = 3.54 + Math.max(0, Math.min(1, (S - 1.6) / 2.4)) * 0.8;
    const pr = (p, dy = 0) => { const q = PIC.f / (zc + p[2]); return [ox + (PIC.vx + p[0] * q) * s, oy + (PIC.vy - (LIFT + p[1] + dy) * q) * s]; };
    const { out, closed } = shapePath(a.shape, S, bw);
    const base = a.c, at = (i, t) => out[i][0].map((v, j) => v + (out[i][1][j] - v) * t);
    const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineWidth = 0.7; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); ctx.stroke(); };

    // Osma simlar
    const last = out.length - 1, holds = closed ? { halqa: [8, 32, 56], kvadrat: [0, 12, 24, 36], oltiburchak: [0, 24, 48] }[a.shape] : [Math.round(last * 0.14), Math.round(last * 0.86)];
    ctx.strokeStyle = 'rgba(20,18,15,.75)'; ctx.lineWidth = Math.max(0.8, 1.5 * s);
    for (const i of holds) { const p = at(i, 0.5), A = pr(p, bh), B = pr(p, 1.47 - LIFT); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); }

    // Atrofidagi nur
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = ctx.lineCap = 'round';
    const trace = () => { ctx.beginPath(); out.forEach((_, i) => { const p = pr(at(i, 0.5)); i ? ctx.lineTo(...p) : ctx.moveTo(...p); }); ctx.stroke(); };
    const d = canvas.width / w, far = w * 3;               // faqat soyasi koʻrinadi: nur silliq chiqadi
    ctx.strokeStyle = '#000'; ctx.shadowOffsetX = far * d; ctx.translate(-far, 0);
    for (const [lw, blur, al] of [[26, 150, 0.5], [16, 60, 0.42], [12, 22, 0.35]]) { ctx.shadowColor = rgb(WARM, al * a.on); ctx.shadowBlur = blur * s * d; ctx.lineWidth = lw * s; trace(); }
    ctx.restore();

    // Korpus va yorugʻ yuza: uzoqdan yaqinga
    const seg = [];
    for (let i = 0; i < last; i++) {
      const j = i + 1, O = out[i][0], Q = out[j][0];
      const mx = (O[0] + Q[0]) / 2, mz = (O[2] + Q[2]) / 2;
      let nx = Q[2] - O[2], nz = -(Q[0] - O[0]);
      if (!closed) { nx = 0; nz = -1; } else if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
      seg.push({ i, j, z: mz, outer: nx * -mx + nz * -(zc + mz) > 0 });
    }
    seg.sort((p, q) => q.z - p.z);
    const light = mix(mix(base, [120, 100, 78], 0.35), [255, 247, 230], a.on);
    for (const { i, j, outer } of seg) {
      const t = outer ? 0 : 1, A = at(i, t), B = at(j, t), A0 = pr(A), A1 = pr(A, bh), B0 = pr(B), B1 = pr(B, bh);
      // Gradient qirraga tik yoʻnaladi, shunda boʻlaklar orasida chok koʻrinmaydi
      const ex = B0[0] - A0[0], ey = B0[1] - A0[1], el = Math.hypot(ex, ey) || 1, px = -ey / el, py = ex / el;
      const bx = (A0[0] + B0[0]) / 2, by = (A0[1] + B0[1]) / 2, up = ((A1[0] + B1[0]) / 2 - bx) * px + ((A1[1] + B1[1]) / 2 - by) * py || 1;
      const g = ctx.createLinearGradient(bx + px * up, by + py * up, bx, by);
      g.addColorStop(0, rgb(mix(base, [0, 0, 0], 0.22))); g.addColorStop(1, rgb(mix(base, WARM, (outer ? 0.14 : 0.42) * a.on)));
      poly([A0, B0, B1, A1], g);
      poly([pr(at(i, 0)), pr(at(j, 0)), pr(at(j, 1)), pr(at(i, 1))], rgb(mix(base, WARM, 0.18 * a.on)));
      poly([pr(at(i, 0.1)), pr(at(j, 0.1)), pr(at(j, 0.9)), pr(at(i, 0.9))], rgb(light));
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = rgb(WARM, 0.16 * a.on); ctx.lineWidth = 16 * s; trace(); ctx.restore();

    // Oʻlcham chizigʻi
    let x0 = Infinity, x1 = -Infinity, y = -Infinity;
    out.forEach((_, i) => [0, 1].forEach((t) => { const p = pr(at(i, t)); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y = Math.max(y, p[1]); }));
    y += 26 * s + 10; x0 = Math.max(6, x0); x1 = Math.min(w - 6, x1);
    const t = `${Math.round(a.size)} sm`;
    ctx.font = `700 ${w < 520 ? 13 : 15}px ${FONT}`; const tw = ctx.measureText(t).width + 20;
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x0, y - 6); ctx.lineTo(x0, y + 6); ctx.moveTo(x1, y - 6); ctx.lineTo(x1, y + 6); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect((x0 + x1 - tw) / 2, y - 12, tw, 24);
    ctx.fillStyle = '#16130f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, (x0 + x1) / 2, y + 1);
  }

  window.Views = { grilyato, led, room, hex };
})();
