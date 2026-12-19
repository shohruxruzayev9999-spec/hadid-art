// Grilyato shiftni pastdan qaragandek chizadi. Oʻlchamlar millimetrda,
// shuning uchun katak va balandlik haqiqiy nisbatda koʻrinadi.
(function () {
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const GOLD = [255, 222, 160];

  /* o: w,h (px) · cell, height, blade (mm) · focal (px) · dist (mm) · vx,vy (px) · color · lights (0..1) · fade (0..1) */
  function drawGrid(ctx, o) {
    const { w, h, cell, height, blade = 10, focal, dist } = o;
    const vx = o.vx ?? w / 2, vy = o.vy ?? h / 2;
    const s = focal / Math.max(dist, 1);
    const r = dist / (dist + height);
    const pitch = cell * s, half = Math.max(blade * s, 0.8) / 2;
    const base = hex(o.color || '#1d1c1b');

    // Shift ustidagi yorugʻlik
    ctx.fillStyle = '#1b150b';
    ctx.fillRect(0, 0, w, h);
    const R = Math.max(w, h), glow = o.glow ?? 1;
    const lamps = o.lamps || [[0.22, 0.3], [0.72, 0.22], [0.5, 0.82], [0.95, 0.75], [0.02, 0.85]];
    const px = (vx - w / 2) * 0.35, py = (vy - h / 2) * 0.35;
    for (const [lx, ly] of lamps) {
      const x = lx * w + px, y = ly * h + py;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.42);
      g.addColorStop(0, 'rgba(255,240,208,1)');
      g.addColorStop(0.18, 'rgba(240,203,134,.82)');
      g.addColorStop(0.5, 'rgba(176,128,62,.34)');
      g.addColorStop(1, 'rgba(150,104,46,0)');
      ctx.globalAlpha = glow;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    if (o.fade) { ctx.fillStyle = `rgba(247,246,243,${o.fade})`; ctx.fillRect(0, 0, w, h); }

    // Katak markazi ekran markazida turadi
    const cx = o.ox ?? w / 2, cy = o.oy ?? h / 2;
    const i0 = Math.floor((0 - cx) / pitch - 0.5), i1 = Math.ceil((w - cx) / pitch + 0.5);
    const j0 = Math.floor((0 - cy) / pitch - 0.5), j1 = Math.ceil((h - cy) / pitch + 0.5);
    const side = [mix(base, GOLD, 0.3), mix(base, GOLD, 0.16), mix(base, GOLD, 0.38), mix(base, GOLD, 0.1)];
    const big = pitch > 70;
    const quad = (c, gx0, gy0, gx1, gy1, x1, y1, x2, y2, x3, y3, x4, y4) => {
      if (big) { // pastdan tepaga yorugʻlashadi
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, rgb(mix(c, base, 0.75)));
        g.addColorStop(1, rgb(mix(c, GOLD, 0.42)));
        ctx.fillStyle = g;
      } else ctx.fillStyle = rgb(c);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.fill();
    };
    for (let i = i0; i <= i1; i++) {
      const x0 = cx + (i - 0.5) * pitch + half, x1 = cx + (i + 0.5) * pitch - half;
      if (x1 < 0 || x0 > w) continue;
      const a0 = vx + (x0 - vx) * r, a1 = vx + (x1 - vx) * r;
      for (let j = j0; j <= j1; j++) {
        const y0 = cy + (j - 0.5) * pitch + half, y1 = cy + (j + 0.5) * pitch - half;
        if (y1 < 0 || y0 > h) continue;
        const b0 = vy + (y0 - vy) * r, b1 = vy + (y1 - vy) * r;
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
        if (b0 > y0) quad(side[2], 0, y0, 0, b0, x0, y0, a0, b0, a1, b0, x1, y0);
        if (b1 < y1) quad(side[3], 0, y1, 0, b1, x0, y1, a0, b1, a1, b1, x1, y1);
        if (a0 > x0) quad(side[0], x0, 0, a0, 0, x0, y0, a0, b0, a0, b1, x0, y1);
        if (a1 < x1) quad(side[1], x1, 0, a1, 0, x1, y0, a1, b0, a1, b1, x1, y1);
        ctx.restore();
      }
    }
    // Profilning pastki qirrasi
    ctx.fillStyle = rgb(base);
    for (let i = i0; i <= i1 + 1; i++) ctx.fillRect(cx + (i - 0.5) * pitch - half, 0, half * 2, h);
    for (let j = j0; j <= j1 + 1; j++) ctx.fillRect(0, cy + (j - 0.5) * pitch - half, w, half * 2);
    return s;
  }

  function fit(canvas) {
    const b = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(b.width)), h = Math.max(1, Math.round(b.height));
    if (canvas.width !== w * d || canvas.height !== h * d) { canvas.width = w * d; canvas.height = h * d; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w, h };
  }

  window.Grid = { draw: drawGrid, fit, hex, mix, rgb };
})();
