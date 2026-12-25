/* The spinning pixel globe. Reads the map in world.js and paints an orthographic view, one art pixel at a time. */
(function () {
  const TW = 1440, TH = 720, D = Math.PI / 180;
  const BASE = ['#1b3f86', '#2a62b4', '#5a9c4a', '#3f7d45', '#d9b26a', '#eef3f7'];
  const LAND = [2, 2, 2, 2, 2, 4, 4, 2, 4, 3, 4, 2, 2, 4, 4, 4, 2, 4, 3, 2, 3, 3, 4, 2]; // what countries 10 to 33 look like before Gio gets there
  const tex = new Uint8Array(TW * TH);
  const rgba = (hex, k) => { const n = parseInt(hex.slice(1), 16), c = v => Math.round(v * k); return (255 << 24 | c(n & 255) << 16 | c(n >> 8 & 255) << 8 | c(n >> 16)) >>> 0; };
  const shades = hex => [rgba(hex, .5), rgba(hex, .78), rgba(hex, 1)];
  const base = BASE.map(shades), BEEN = shades('#b4562a'), NOW = shades('#ff9a45'), POP = shades('#ffe9a8');
  const ready = new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, TW, TH).data; for (let i = 0; i < tex.length; i++) tex[i] = d[i * 4]; ok(); };
    im.onerror = no; im.src = window.WORLD_PNG;
  });
  let img = null, drawn = '';
  /* the row of the map for each sine of latitude, and a quick arctangent in degrees (within .01): phones need every dot to be cheap */
  const ROW = new Uint32Array(16385); for (let i = 0; i <= 16384; i++) ROW[i] = Math.min(TH - 1, Math.max(0, Math.floor((90 - Math.asin(i / 8192 - 1) / D) * 4))) * TW;
  const turn = (a, b) => { const p = Math.abs(a), q = Math.abs(b), t = p < q ? p / q : q / (p || 1), s = t * t; let o = ((((-.0464964749 * s + .15931422) * s - .327622764) * s) * t + t) / D; if (p > q) o = 90 - o; if (b < 0) o = 180 - o; return a < 0 ? -o : o; };
  /* v: { cx, cy, R, lat, lon } in canvas pixels and degrees. been, now and pop (just lit, flashes) are sets of country numbers. */
  function draw(ctx, v, been, now, pop = now) {
    const { width: w, height: h } = ctx.canvas;
    if (!img || img.width !== w || img.height !== h) img = ctx.createImageData(w, h);
    /* a globe that has not moved is not worked out again, only put back */
    const key = [w, h, v.cx, v.cy, v.R, v.lat, v.lon, ...been, '/', ...now, '/', ...pop].join(); if (key === drawn) { ctx.putImageData(img, 0, 0); return; } drawn = key;
    const out = new Uint32Array(img.data.buffer), s0 = Math.sin(v.lat * D), c0 = Math.cos(v.lat * D), rim = rgba('#6fb4f0', 1), glow = 1 + 2.2 / v.R;
    const pal = []; for (let i = 0; i < 34; i++) pal[i] = now.has(i) ? (pop !== now && pop.has(i) ? POP : NOW) : been.has(i) ? BEEN : base[i < 6 ? i : i < 10 ? 2 : LAND[i - 10]];
    const lit = pal.map((_, i) => now.has(i) || been.has(i)), row = new Uint8Array(w), edge = glow * glow, lined = v.R > 90, west = v.lon + 180 + 7200; // row: the country in each column, one line up
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const dx = (x + .5 - v.cx) / v.R, dy = (v.cy - y - .5) / v.R, q = dx * dx + dy * dy;
      if (q > 1) { out[i] = q < edge ? rim : 0; row[x] = 0; continue; }
      const z = Math.sqrt(1 - q);
      const tx = ((west + turn(dx, z * c0 - dy * s0)) * 4 | 0) % TW;
      const id = tex[ROW[(z * s0 + dy * c0) * 8192 + 8192.5 | 0] + tx], left = x ? row[x - 1] : 0, above = row[x]; row[x] = id;
      const border = lined && lit[id] && ((left !== id && lit[left]) || (above !== id && lit[above])); // a thin line between two lit countries
      out[i] = pal[id][z < .28 ? 0 : border || z < .5 ? 1 : 2];
    }
    ctx.putImageData(img, 0, 0);
  }
  /* degrees to canvas pixels; front is false on the far side */
  function project(v, lat, lon) {
    const a = lat * D, b = (lon - v.lon) * D, s0 = Math.sin(v.lat * D), c0 = Math.cos(v.lat * D);
    return { x: v.cx + v.R * Math.cos(a) * Math.sin(b), y: v.cy - v.R * (c0 * Math.sin(a) - s0 * Math.cos(a) * Math.cos(b)), front: s0 * Math.sin(a) + c0 * Math.cos(a) * Math.cos(b) > .05 };
  }
  window.Globe = { ready, draw, project };
})();