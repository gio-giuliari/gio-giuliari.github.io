/* GIO: all pixel art is drawn in code.
   Each sprite is a small grid of colours, outlined, then painted 1:1 into a canvas.
   CSS scales the canvas up with image-rendering: pixelated, so it stays crisp at any zoom.
   To swap in a real sprite sheet later, replace make() with drawImage calls. */
(function () {
  const P = {
    o: '#2b1d1a', skin: '#f6c9a0', skinD: '#e2a47c', hair: '#e2662a', hairL: '#f39345', hairD: '#b44a1d',
    frk: '#c9764a', eye: '#1d1d1f', white: '#ffffff', iris: '#6b4428', tee: '#0066cc', teeD: '#0052a6',
    pants: '#3b3b48', pantsD: '#2a2a33', shoe: '#1d1d1f', sole: '#f5f5f7', mouth: '#9c3b35', mouthD: '#5a1f22',
    tongue: '#e0707a', blush: '#f2a08f',
    wood: '#8a5a3b', woodL: '#b07a50', woodD: '#5e3b26', sheet: '#f5f5f7', sheetD: '#cfd3dc',
    quilt: '#e8a93a', quiltL: '#f5c862', quiltD: '#b97f22',
    pink: '#f29bb0', pinkD: '#d16a8b', pinkL: '#ffc8d5'
  };

  /* ---------- grid primitives ---------- */
  const grid = (w, h) => ({ w, h, px: new Array(w * h).fill(null) });
  const set = (g, x, y, c) => { x = (x | 0) + (g.ox || 0); y = (y | 0) + (g.oy || 0); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.px[y * g.w + x] = c; };
  const get = (g, x, y) => { x += g.ox || 0; y += g.oy || 0; return (x >= 0 && y >= 0 && x < g.w && y < g.h) ? g.px[y * g.w + x] : null; };
  const rect = (g, x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(g, i, j, c); };
  const dots = (g, list, c) => list.forEach(([x, y]) => set(g, x, y, c));
  function ell(g, cx, cy, rx, ry, c, clip) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!clip || clip(x, y))) set(g, x, y, c);
      }
  }
  function recolor(g, from, to, test) {
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++)
      if (get(g, x, y) === from && (!test || test(x, y))) set(g, x, y, to);
  }
  /* 1px outline around everything painted so far (4-neighbour), optionally limited by ok(x,y) */
  function outline(g, c, ok) {
    const add = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      if (get(g, x, y) || (ok && !ok(x, y))) continue;
      if (get(g, x - 1, y) || get(g, x + 1, y) || get(g, x, y - 1) || get(g, x, y + 1)) add.push([x, y]);
    }
    add.forEach(([x, y]) => set(g, x, y, c));
    return g;
  }
  function stamp(dst, src) { for (let i = 0; i < src.px.length; i++) if (src.px[i]) dst.px[i] = src.px[i]; return dst; }
  function tri(g, cx, top, half, h, c) { for (let j = 0; j < h; j++) { const w = Math.round(j * half / h); rect(g, cx - w, top + j, 2 * w + 1, 1, c); } }
  /* thick line and two-bone limb, for moving arms and legs */
  function line(g, x0, y0, x1, y1, t, c) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) rect(g, Math.round(x0 + (x1 - x0) * i / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (t - 1) / 2), t, t, c); }
  function limb(g, x0, y0, x1, y1, len, bend, t, c0, c1) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, len * len - d * d / 4)) * bend;
    const kx = x0 + dx / 2 + dy / d * h, ky = y0 + dy / 2 - dx / d * h;
    line(g, kx, ky, x1, y1, t, c1); line(g, x0, y0, kx, ky, t, c0);
  }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bands(g, cols, y0, y1) { const n = cols.length; for (let i = 0; i < n; i++) { const a = y0 + Math.floor((y1 - y0) * i / n), b = y0 + Math.floor((y1 - y0) * (i + 1) / n); rect(g, 0, a, g.w, b - a, cols[i]); } }

  /* small head, centred on (16, 17); look shifts the face sideways */
  function gioHead(g, eyes, mouth, look, wear) {
    rect(g, 14, 26, 4, 1, P.skinD);
    rect(g, 5, 16, 2, 4, P.skin); rect(g, 25, 16, 2, 4, P.skin);
    rect(g, 6, 17, 1, 2, P.skinD); rect(g, 25, 17, 1, 2, P.skinD);
    ell(g, 16, 17, 9, 9, P.skin);
    ell(g, 16, 13, 10, 8, P.hair, (x, y) => y <= 12);
    rect(g, 6, 12, 3, 6, P.hair); rect(g, 23, 12, 3, 5, P.hair);
    rect(g, 9, 12, 14, 2, P.hair);
    dots(g, [[9, 14], [10, 14], [13, 14], [14, 14], [15, 14], [19, 14], [20, 14], [9, 15], [14, 15]], P.hair);
    rect(g, 14, 2, 3, 3, P.hair); dots(g, [[17, 3], [18, 2], [13, 4]], P.hair);
    rect(g, 10, 7, 5, 1, P.hairL); rect(g, 9, 8, 2, 1, P.hairL); rect(g, 17, 6, 3, 1, P.hairL); set(g, 15, 3, P.hairL);
    dots(g, [[12, 13], [17, 13], [21, 13]], P.hairD);
    for (let x = 7; x <= 24; x++) for (let y = 13; y <= 17; y++) if (get(g, x, y) === P.skin) { set(g, x, y, P.skinD); break; }
    const ex = [11 + look, 19 + look];
    if (eyes === 'open') ex.forEach(x => { rect(g, x, 16, 2, 3, P.eye); set(g, x, 16, P.white); });
    else ex.forEach(x => { set(g, x - 1, 17, P.eye); rect(g, x, 18, 2, 1, P.eye); set(g, x + 2, 17, P.eye); });
    dots(g, [[10, 21], [12, 21], [11, 22], [21, 21], [19, 21], [20, 22]].map(([x, y]) => [x + look, y]), P.frk);
    set(g, 16 + look, 20, P.skinD);
    if (mouth === 'smile') { rect(g, 14 + look, 23, 4, 1, P.mouth); set(g, 13 + look, 22, P.mouth); set(g, 18 + look, 22, P.mouth); }
    else if (mouth === 'o') rect(g, 15 + look, 22, 2, 2, P.mouthD);
    else rect(g, 15 + look, 23, 2, 1, P.mouth);
    if (wear === 'helmet') { for (let y = 0; y < 5; y++) for (let x = 4; x < 29; x++) set(g, x, y, null); ell(g, 16, 11.5, 10.5, 8, P.white, (x, y) => y <= 9); rect(g, 6, 9, 21, 1, '#cfd3dc'); [10, 15, 20].forEach(x => rect(g, x, 5, 2, 4, '#e0453a')); }
    if (wear === 'polo') { for (let y = 0; y < 5; y++) for (let x = 4; x < 29; x++) set(g, x, y, null); ell(g, 16, 12.5, 10.5, 8, '#0066cc', (x, y) => y <= 12); rect(g, 6, 12, 21, 1, '#004a94'); rect(g, 14, 6, 4, 4, P.white); [5, 24].forEach(x => { rect(g, x, 14, 4, 6, '#0066cc'); rect(g, x + 1, 16, 2, 2, P.white); }); rect(g, 8, 24, 2, 1, '#0066cc'); }
    if (wear === 'goggles') { rect(g, 7, 15, 18, 1, P.eye); ex.forEach(x => { rect(g, x - 2, 15, 6, 5, P.eye); rect(g, x - 1, 16, 4, 3, '#58b7f0'); set(g, x - 1, 16, P.white); }); }
  }

  /* ---------- Gio in action, 80 x 72. Every pose stands on (38, 64). f is the frame, 0 to 7 ---------- */
  function act(o) {
    const pose = o.pose || 'stand', f = o.f || 0, a = f * Math.PI / 4, g = grid(80, 72), eyes = o.eyes || 'open', mouth = o.mouth || 'smile';
    const at = (x, y) => { g.ox = x; g.oy = y; }, foot = (x, y) => { rect(g, x - 2, y, 5, 3, P.shoe); rect(g, x - 2, y + 2, 5, 1, P.sole); };
    if (pose === 'swim') {
      const kick = f % 4 < 2 ? 0 : 1;
      rect(g, 14, 59, 24, 6, P.skin); rect(g, 14, 59, 7, 6, P.teeD); rect(g, 7, 60 - kick, 5, 2, '#fff'); rect(g, 4, 62 + kick, 4, 2, '#fff'); rect(g, 10, 57 + kick, 2, 2, '#fff');
      at(28, 38); gioHead(g, 'open', f % 8 < 4 ? 'o' : 'smile', 3, 'goggles'); at(0, 0); outline(g, P.o);
      { const b = grid(80, 72); limb(b, 33, 61, 33 - 26 * Math.cos(a), 61 - 24 * Math.sin(a), 14, .5, 4, P.skin, P.skin); stamp(g, outline(b, P.o)); }
      outline(g, P.o); for (let y = 64; y < 72; y++) for (let x = 0; x < 80; x++) set(g, x, y, null);
      return g;
    }
    if (pose === 'polo') { /* chest out of the water, throwing. The ball leaves the hand after frame 4 */
      const s = (88 - f * 8) * Math.PI / 180, hx = 50 + 13 * Math.cos(s), hy = 57 - 18 * Math.sin(s);
      rect(g, 29, 55, 19, 10, P.skin); rect(g, 23, 60, 7, 4, P.skin); at(22, 31); gioHead(g, eyes, f > 3 ? 'o' : mouth, 1, 'polo'); at(0, 0); line(g, 47, 59, 50, 56, 4, P.skin); line(g, 50, 57, hx, hy, 4, P.skin);
      if (f < 5) { ell(g, hx + 1, hy - 5, 5, 5, '#f2c94c'); rect(g, hx - 3, hy - 5, 8, 1, '#c99a1e'); rect(g, hx, hy - 9, 1, 8, '#c99a1e'); }
      outline(g, P.o); for (let y = 64; y < 72; y++) for (let x = 0; x < 80; x++) set(g, x, y, null);
      return g;
    }
    if (pose === 'bike') {
      const legs = (k, c0, c1) => { const b = grid(80, 72), px = 37 + 5 * Math.cos(a + k), py = 52 + 5 * Math.sin(a + k); limb(b, 31, 38, px, py - 1, 9.5, 1, 4, c0, c1); rect(b, px - 2, py, 6, 3, P.shoe); return outline(b, P.o); };
      const frame = grid(80, 72), Y = '#d9727f', YD = '#a5485a'; // Canyon Grizl 7 eTap, its dusty pink
      [20, 58].forEach(cx => {
        ell(frame, cx, 53, 11, 11, P.eye); for (let k = 0; k < 16; k++) { const s = a / 2 + k * Math.PI / 8; set(frame, cx + 10.6 * Math.cos(s), 53 + 10.6 * Math.sin(s), '#55555c'); } ell(frame, cx, 53, 8.4, 8.4, '#8a8d96'); ell(frame, cx, 53, 7.6, 7.6, null);
        for (let k = 0; k < 3; k++) { const s = a / 2 + k * Math.PI / 3; line(frame, cx - 7 * Math.cos(s), 53 - 7 * Math.sin(s), cx + 6 * Math.cos(s), 53 + 6 * Math.sin(s), 1, '#aab0bc'); }
        ell(frame, cx, 53, 3, 3, '#d5d8de');
        rect(frame, cx - 1, 52, 2, 2, P.eye);
      });
      line(frame, 33, 45, 31, 40, 2, P.eye); // seatpost
      [[37, 53, 52, 43], [37, 53, 20, 54]].forEach(l => line(frame, ...l, 2, YD));
      [[37, 52, 33, 44], [33, 45, 52, 39], [37, 52, 52, 41], [37, 52, 20, 53], [20, 53, 33, 46], [52, 37, 58, 53]].forEach(l => line(frame, ...l, 2, Y));
      [[52, 36, 58, 35], [58, 35, 61, 38], [61, 38, 60, 42], [60, 42, 56, 43]].forEach(l => line(frame, ...l, 2, P.eye)); rect(frame, 21, 56, 2, 4, P.eye); rect(frame, 27, 39, 8, 2, P.eye); ell(frame, 37, 52, 3, 3, P.eye);
      line(g, 31, 36, 40, 27, 9, P.tee); line(g, 29, 38, 33, 38, 5, P.pants);
      at(27, -1); gioHead(g, eyes, mouth, 3, 'helmet'); at(0, 0);
      limb(g, 41, 29, 55, 35, 8.2, -1, 3, P.tee, P.skin); outline(g, P.o);
      return stamp(stamp(stamp(legs(Math.PI, P.pantsD, P.skinD), frame), g), legs(0, P.pants, P.skin));
    }
    const run = pose === 'run', bob = run ? (f % 4 < 2 ? -4 : -2) : 0, short = run || pose === 'tennis';
    at(22, 18);
    if (run) [[Math.PI, P.pantsD, P.skinD], [0, P.pants, P.skin]].forEach(([k, c0, c1]) => { const x = 16 + 8 * Math.cos(a + k), y = 43 + Math.min(0, 4 * Math.sin(a + k)); limb(g, 16, 37 + bob, x, y, 4.6, 1, 4, c0, c1); foot(x, y); });
    else [[11, 10], [17, 17]].forEach(([x, sx], i) => { const step = pose === 'walk' && (f >> 1) % 2 === i ? 1 : 0; rect(g, x, 38, 4, 5 - step, P.pants); if (short) rect(g, x, 40, 4, 3, P.skin); rect(g, sx, 43 - step, 5, 3, P.shoe); rect(g, sx, 45 - step, 5, 1, P.sole); });
    at(22, 18 + bob);
    rect(g, 10, 27, 12, 11, P.tee); rect(g, 20, 28, 2, 9, P.teeD); rect(g, 10, 37, 12, 2, P.pants); rect(g, 14, 27, 4, 1, P.skinD);
    if (run) { limb(g, 9, 30, 9 + 6 * Math.cos(a), 35, 5, 1, 3, P.tee, P.skin); limb(g, 22, 30, 23 - 6 * Math.cos(a), 34, 5, 1, 3, P.tee, P.skin); }
    else { rect(g, 6, 28, 4, 4, P.tee); rect(g, 6, 32, 3, 5, P.skin); }
    if (pose === 'stand' || pose === 'walk') { rect(g, 22, 28, 4, 4, P.tee); rect(g, 23, 32, 3, 5, P.skin); }
    if (pose === 'wave') { const k = (f >> 1) % 2; rect(g, 22, 27, 3, 3, P.tee); rect(g, 24, 25, 4, 3, P.tee); rect(g, 28, 19, 3, 7, P.skin); rect(g, 28 + k, 16, 3, 4, P.skin); rect(g, 27 + 2 * k, 11 + k, 5, 5, P.skin); }
    gioHead(g, eyes, mouth, run || pose === 'paint' || pose === 'tennis' ? 2 : 0);
    if (pose === 'paint') {
      const y = 14 + f * 2.6; limb(g, 23, 30, 33, y, 8.2, -1, 3, P.tee, P.skin); line(g, 34, y, 41, y - 2, 1, P.woodL); rect(g, 40, y - 3, 3, 2, '#e0453a');
      ell(g, 4, 36, 6, 4, P.woodL); dots(g, [[1, 35], [3, 34], [6, 34], [8, 36]], '#e0453a'); dots(g, [[2, 35], [4, 34], [7, 34]], '#f2c94c'); dots(g, [[2, 37], [5, 38]], '#0066cc'); rect(g, 6, 34, 3, 3, P.skin);
    }
    if (pose === 'tennis') {
      const s = (45 - f * 15) * Math.PI / 180, c = Math.cos(s), n = Math.sin(s), hx = 23 + 9 * c, hy = 30 + 9 * n;
      line(g, 23, 30, hx, hy, 3, P.skin); line(g, 22, 29, 23 + 3 * c, 30 + 3 * n, 4, P.tee); line(g, hx, hy, hx + 7 * c, hy + 7 * n, 2, P.eye);
      ell(g, hx + 12 * c, hy + 12 * n, 6, 6, '#e0453a'); ell(g, hx + 12 * c, hy + 12 * n, 4.5, 4.5, P.white);
      for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) if ((x + y) % 2 === 0 && x * x + y * y < 17) set(g, hx + 12 * c + x, hy + 12 * n + y, '#c3c8d2');
    }
    at(0, 0);
    return outline(g, P.o);
  }

  /* ---------- Gio, full body, 40 x 48 (drawn in 32-wide coordinates, 4px margin each side for raised arms) ---------- */
  function gio(o) {
    const pose = o.pose || 'stand', eyes = o.eyes || 'open', mouth = o.mouth || 'smile';
    const g = grid(40, 48); g.ox = 4;
    const LEGS = {
      stand: [[11, 38, 4, 5, 10, 43, 5], [17, 38, 4, 5, 17, 43, 5]],
      walkA: [[10, 38, 4, 4, 8, 42, 6], [17, 38, 4, 5, 17, 43, 5]],
      walkB: [[11, 38, 4, 5, 10, 43, 5], [18, 38, 4, 4, 18, 42, 6]],
      up:    [[11, 38, 4, 4, 10, 42, 5], [17, 38, 4, 4, 17, 42, 5]]
    };
    (LEGS[pose] || LEGS.stand).forEach(([x, y, w, h, sx, sy, sw]) => {
      rect(g, x, y, w, h, P.pants); rect(g, x + w - 1, y, 1, h, P.pantsD);
      rect(g, sx, sy, sw, 3, P.shoe); rect(g, sx, sy + 2, sw, 1, P.sole);
    });
    // torso
    rect(g, 10, 27, 12, 11, P.tee); rect(g, 20, 28, 2, 9, P.teeD);
    rect(g, 10, 37, 12, 2, P.pants);
    rect(g, 14, 27, 4, 1, P.skinD); rect(g, 15, 28, 2, 1, P.skinD);
    // arms
    if (pose === 'up') {
      rect(g, 7, 27, 3, 3, P.tee); rect(g, 4, 25, 4, 3, P.tee); rect(g, 1, 17, 3, 9, P.skin); rect(g, -1, 13, 5, 4, P.skin);
      rect(g, 22, 27, 3, 3, P.tee); rect(g, 24, 25, 4, 3, P.tee); rect(g, 28, 17, 3, 9, P.skin); rect(g, 28, 13, 5, 4, P.skin);
    } else {
      rect(g, 9, 28, 1, 2, P.tee); rect(g, 6, 28, 3, 4, P.tee); rect(g, 6, 32, 3, 5, P.skin);
      if (pose === 'waveA' || pose === 'waveB') {
        const k = pose === 'waveB' ? 1 : 0;
        rect(g, 22, 27, 3, 3, P.tee); rect(g, 24, 25, 4, 3, P.tee);
        rect(g, 28, 19, 3, 7, P.skin); rect(g, 28 + k, 16, 3, 4, P.skin); rect(g, 27 + 2 * k, 11 + k, 5, 5, P.skin);
      } else {
        rect(g, 22, 28, 1, 2, P.tee); rect(g, 23, 28, 3, 4, P.tee); rect(g, 23, 32, 3, 5, P.skin);
      }
    }
    gioHead(g, eyes, mouth, 0);
    g.ox = 0;
    return outline(g, P.o);
  }

  /* ---------- Gio's head close-up, 64 x 64, four layers ---------- */
  function face(o) {
    const eyes = o.eyes || 'open', mouth = o.mouth || 'smile';
    const g = grid(64, 64);
    rect(g, 26, 54, 12, 8, P.skinD);
    rect(g, 12, 60, 40, 4, P.tee); rect(g, 28, 60, 8, 2, P.skinD); rect(g, 44, 61, 8, 3, P.teeD);
    ell(g, 11, 38, 4, 6, P.skin); ell(g, 53, 38, 4, 6, P.skin);
    rect(g, 10, 36, 2, 4, P.skinD); rect(g, 52, 36, 2, 4, P.skinD);
    ell(g, 32, 36, 22, 21, P.skin, (x, y) => y >= 23); // cut flat where the fringe starts, so no scalp shows when the head opens
    rect(g, 9, 24, 6, 14, P.hair); rect(g, 10, 38, 4, 2, P.hair);
    rect(g, 49, 24, 6, 12, P.hair); rect(g, 50, 36, 4, 2, P.hair);
    rect(g, 10, 26, 1, 10, P.hairL); rect(g, 53, 26, 1, 8, P.hairD);
    // eyes
    [23, 41].forEach(cx => {
      if (eyes === 'open') {
        ell(g, cx, 39, 5, 6, P.o); ell(g, cx, 39, 4, 5, P.white);
        recolor(g, P.white, P.o, (x, y) => y <= 34);
        ell(g, cx, 40, 3.2, 4.2, P.iris);
        rect(g, cx - 2, 38, 4, 4, P.eye);
        rect(g, cx - 2, 37, 2, 2, P.white); set(g, cx + 1, 42, P.hairL);
      } else {
        rect(g, cx - 4, 40, 8, 1, P.o); set(g, cx - 5, 39, P.o); set(g, cx + 4, 39, P.o);
      }
    });
    rect(g, 19, 31, 8, 1, P.hairD); rect(g, 37, 31, 8, 1, P.hairD);
    rect(g, 31, 45, 2, 2, P.skinD);
    dots(g, [[16, 47], [18, 48], [20, 47], [17, 46], [47, 47], [45, 48], [43, 47], [46, 46]], P.frk);
    rect(g, 15, 50, 6, 1, P.blush); rect(g, 43, 50, 6, 1, P.blush);
    // mouth
    if (mouth === 'open') {
      ell(g, 32, 51, 6, 4, P.o); ell(g, 32, 51, 5, 3, P.mouthD);
      recolor(g, P.mouthD, P.white, (x, y) => y === 48);
      recolor(g, P.mouthD, P.tongue, (x, y) => y >= 52);
    } else if (mouth === 'o') {
      ell(g, 32, 51, 3.2, 3.5, P.o); ell(g, 32, 51, 2.2, 2.5, P.mouthD);
    } else {
      rect(g, 29, 52, 6, 1, P.o); set(g, 28, 51, P.o); set(g, 35, 51, P.o);
    }
    return outline(g, P.o);
  }
  function brain() {
    const g = grid(64, 64);
    ell(g, 32, 18, 17, 9, P.pink);
    const inB = (x, y) => get(g, x, y) === P.pink || get(g, x, y) === P.pinkL;
    recolor(g, P.pink, P.pinkL, (x, y) => (y <= 11 && x <= 30) || (y <= 10 && x <= 40));
    const arcs = [[23, 15, 6, 4, -180, 0], [41, 15, 6, 4, -180, 0], [27, 21, 5, 3, 0, 180], [37, 21, 5, 3, 0, 180],
      [19, 20, 3, 3, -180, 0], [45, 20, 3, 3, -180, 0], [32, 25, 6, 2.5, -180, 0], [26, 11, 3, 2, 0, 180], [38, 11, 3, 2, 0, 180]];
    arcs.forEach(([cx, cy, rx, ry, a0, a1]) => {
      for (let y = 0; y < 30; y++) for (let x = 10; x < 54; x++) {
        const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, d = dx * dx + dy * dy;
        const a = Math.atan2(y + .5 - cy, x + .5 - cx) * 180 / Math.PI;
        if (d >= .62 && d <= 1.05 && a >= a0 && a <= a1 && inB(x, y)) set(g, x, y, P.pinkD);
      }
    });
    for (let y = 10; y <= 25; y++) if (inB(31, y)) set(g, 31 + ((y >> 1) % 2), y, P.pinkD);
    return outline(g, P.o);
  }
  function fringe() {
    const g = grid(64, 64);
    rect(g, 13, 23, 38, 5, P.hair);
    const jag = { 28: [[13, 16], [20, 23], [28, 31], [37, 39], [44, 48]], 29: [[14, 15], [21, 22], [29, 30], [45, 47]], 30: [[14, 14], [29, 29], [46, 46]] };
    Object.entries(jag).forEach(([y, spans]) => spans.forEach(([a, b]) => rect(g, a, +y, b - a + 1, 1, P.hair)));
    rect(g, 16, 24, 7, 1, P.hairL); rect(g, 33, 24, 5, 1, P.hairL);
    dots(g, [[26, 27], [34, 27], [42, 27], [18, 27]], P.hairD);
    return outline(g, P.o);
  }
  function lid() {
    const g = grid(64, 64);
    ell(g, 32, 22, 23.5, 16, P.hair, (x, y) => y <= 25);
    // tousled crown
    [[14, 9, 3, 7], [21, 5, 4, 7], [28, 2, 4, 8], [36, 3, 4, 8], [43, 6, 4, 7], [50, 10, 3, 7]].forEach(([x, y, hw, h], i) => {
      for (let j = 0; j < h; j++) { const w = Math.round(j * hw / h), lean = Math.round((h - j) * (i < 2 ? -.35 : .45)); rect(g, x - w + lean, y + j, 2 * w + 1, 1, P.hair); }
    });
    rect(g, 18, 9, 10, 1, P.hairL); rect(g, 15, 10, 4, 1, P.hairL); rect(g, 37, 9, 6, 1, P.hairL);
    dots(g, [[22, 15], [23, 16], [24, 17], [40, 13], [41, 14], [42, 15], [31, 17], [32, 18], [14, 19], [15, 20], [48, 18], [49, 19], [27, 22], [37, 21]], P.hairD);
    return outline(g, P.o, (x, y) => y <= 25);
  }

  /* ---------- bed, 64 x 48, back and front layers so Gio can lie between them ---------- */
  function bedBack() {
    const g = grid(64, 48);
    rect(g, 2, 4, 4, 44, P.wood); rect(g, 58, 4, 4, 44, P.wood);
    rect(g, 5, 7, 1, 40, P.woodD); rect(g, 61, 7, 1, 40, P.woodD);
    rect(g, 1, 2, 6, 3, P.woodL); rect(g, 57, 2, 6, 3, P.woodL);
    rect(g, 6, 6, 52, 22, P.wood); rect(g, 6, 6, 52, 2, P.woodL);
    rect(g, 9, 10, 46, 15, P.woodD);
    [15, 21, 27, 36, 42, 48].forEach(x => rect(g, x, 10, 1, 15, P.wood));
    outline(g, P.o);
    const p = grid(64, 48);
    rect(p, 14, 19, 36, 8, P.sheet);
    dots(p, [[14, 19], [49, 19], [14, 26], [49, 26]], null);
    rect(p, 15, 25, 34, 1, P.sheetD); dots(p, [[20, 21], [21, 21], [42, 21], [43, 21]], P.sheetD);
    return stamp(g, outline(p, P.o));
  }
  function bedFront() {
    const g = grid(64, 48);
    rect(g, 6, 26, 52, 16, P.quilt);
    for (let y = 29; y < 41; y++) for (let x = 6; x < 58; x++) if ((((x - 6) >> 2) + ((y - 29) >> 2)) % 2) set(g, x, y, P.quiltL);
    rect(g, 6, 41, 52, 1, P.quiltD);
    rect(g, 6, 26, 52, 3, P.sheet); rect(g, 6, 28, 52, 1, P.sheetD);
    rect(g, 2, 42, 60, 3, P.wood); rect(g, 2, 42, 60, 1, P.woodL);
    return outline(g, P.o);
  }

  /* ---------- sky things ---------- */
  function moon() {
    const g = grid(18, 18);
    ell(g, 9, 9, 7.5, 7.5, '#f4efd2');
    ell(g, 12.5, 7, 6, 6, null);
    dots(g, [[4, 10], [5, 12], [6, 9]], '#d9d2ae');
    return g;
  }
  function sun() {
    const g = grid(26, 26);
    ell(g, 13, 13, 11, 11, '#f6a531'); ell(g, 13, 13, 9.5, 9.5, '#ffd34d'); ell(g, 10, 10, 3, 3, '#ffe89a');
    return g;
  }
  function cloud() {
    const g = grid(34, 14);
    ell(g, 10, 8, 7, 4.5, '#fff'); ell(g, 18, 6, 8, 5.5, '#fff'); ell(g, 26, 9, 6, 3.5, '#fff');
    const edge = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (get(g, x, y) && !get(g, x, y + 1)) edge.push([x, y]);
    dots(g, edge, '#d6e6f5');
    return g;
  }
  function ground(w, h, c, seed) {
    const g = grid(w, h), r = rng(seed);
    rect(g, 0, 3, w, h - 3, c[1]);
    for (let x = 0; x < w; x++) { const th = 1 + (r() * 3 | 0); rect(g, x, 4 - th, 1, th, c[0]); }
    rect(g, 0, 3, w, 2, c[0]);
    for (let i = 0; i < w * h * .04; i++) set(g, r() * w, 5 + r() * (h - 5), c[2]);
    for (let i = 0; i < w * .07; i++) { const x = r() * w | 0, y = 4 + (r() * 4 | 0); set(g, x, y, c[3]); set(g, x, y + 1, c[2]); }
    return g;
  }

  /* ---------- portal door, 24 x 32, swirl animated by phase ---------- */
  const TONES = {
    lab: ['#0066cc', '#2997ff', '#8fd0ff', '#1d4f9c'],
    gallery: ['#e2662a', '#f39345', '#ffd08a', '#b44a1d'],
    poems: ['#d16a8b', '#f29bb0', '#ffd6e0', '#9c3b5c']
  };
  function door(phase, tone) {
    const g = grid(24, 32), col = TONES[tone] || TONES.lab;
    const stone = '#8e8e93', stoneD = '#636366', stoneL = '#aeaeb2';
    rect(g, 2, 10, 20, 20, stone); ell(g, 12, 10, 10, 9, stone, (x, y) => y <= 10);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 24; x++) if (get(g, x, y) === stone && (x * 7 + y * 3) % 11 === 0) set(g, x, y, stoneD);
    rect(g, 11, 1, 2, 3, stoneL);
    const inner = (x, y) => (x >= 5 && x <= 18 && y >= 11 && y <= 29) || (((x + .5 - 12) / 7) ** 2 + ((y + .5 - 11) / 7) ** 2 <= 1 && y <= 11);
    for (let y = 0; y < 30; y++) for (let x = 0; x < 24; x++) if (inner(x, y)) {
      const dx = x + .5 - 12, dy = y + .5 - 18, r = Math.hypot(dx, dy);
      const v = Math.atan2(dy, dx) / (2 * Math.PI) * 2 + r / 3 - phase;
      set(g, x, y, r < 1.6 ? '#fff' : col[((Math.floor(v) % 4) + 4) % 4]);
    }
    rect(g, 0, 29, 24, 3, stoneD); rect(g, 0, 29, 24, 1, stoneL);
    return outline(g, P.o);
  }

  /* ---------- placeholder paintings and photos, 48 x 36 ---------- */
  function scene(type, seed) {
    const g = grid(48, 36), r = rng(seed);
    const sprinkle = (n, y0, y1, c) => { for (let i = 0; i < n; i++) set(g, r() * 48, y0 + r() * (y1 - y0), c); };
    switch (type) {
      case 'sea':
        bands(g, ['#fbd38d', '#f6ad7b', '#f08a7e', '#c56b8a'], 0, 20);
        ell(g, 30, 19, 6, 6, '#fff3c4', (x, y) => y < 20);
        bands(g, ['#3c5a9a', '#33508a', '#2a457a', '#213a6a'], 20, 36);
        for (let y = 21; y < 36; y += 2) rect(g, 26 + (r() * 4 | 0) - (y - 20) / 4, y, 6 + (y - 20) / 2, 1, '#f6c89a');
        sprinkle(25, 22, 36, '#5b7cc0');
        break;
      case 'mountains':
        bands(g, ['#9fd3f5', '#b9e0f7', '#d6edf9'], 0, 26);
        [[12, 6, 14, 24, '#7a8fb0'], [32, 3, 16, 27, '#5f7598'], [44, 10, 10, 20, '#7a8fb0']].forEach(([cx, top, half, h, c]) => {
          tri(g, cx, top, half, h, c); tri(g, cx, top, Math.round(half * 4 / h), 4, '#ffffff');
        });
        rect(g, 0, 28, 48, 8, '#5d8f4a'); rect(g, 0, 28, 48, 1, '#7cbf5a'); sprinkle(30, 29, 36, '#467a37');
        break;
      case 'city': {
        bands(g, ['#1b1f3b', '#262b52', '#3a3566'], 0, 36); sprinkle(18, 0, 14, '#fff');
        let x = 0;
        while (x < 48) {
          const w = 4 + (r() * 6 | 0), h = 10 + (r() * 18 | 0);
          rect(g, x, 36 - h, w, h, '#12142a');
          for (let yy = 38 - h; yy < 35; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (r() < .35) set(g, xx, yy, '#ffd36b');
          x += w + 1;
        }
        break;
      }
      case 'forest':
        bands(g, ['#cfe8d8', '#b5dcc4', '#9fd0b2'], 0, 22);
        for (let i = 0; i < 9; i++) tri(g, 3 + i * 5.5 | 0, 8 + (r() * 4 | 0), 3, 14, '#7fb38f');
        rect(g, 0, 26, 48, 10, '#3f7d4f');
        for (let i = 0; i < 6; i++) { const cx = 4 + i * 8 + (r() * 3 | 0); tri(g, cx, 10 + (r() * 5 | 0), 5, 16, '#2f6b45'); rect(g, cx - 1, 26, 2, 4, '#5e3b26'); }
        break;
      case 'abstract': {
        rect(g, 0, 0, 48, 36, '#f5f5f7');
        const pal = ['#e2662a', '#0066cc', '#1d1d1f', '#f2c94c', '#f29bb0', '#7cbf5a'];
        for (let i = 0; i < 9; i++) rect(g, r() * 40 | 0, r() * 28 | 0, 4 + (r() * 14 | 0), 3 + (r() * 10 | 0), pal[i % pal.length]);
        ell(g, 34, 12, 6, 6, '#e2662a');
        break;
      }
      case 'market':
        bands(g, ['#7cc4ef', '#a3d6f4', '#c9e8f9'], 0, 28); rect(g, 0, 28, 48, 8, '#d9b582');
        [['#e0453a', 2], ['#0066cc', 26]].forEach(([c, x]) => {
          rect(g, x + 1, 14, 1, 18, P.woodD); rect(g, x + 18, 14, 1, 18, P.woodD);
          for (let i = 0; i < 10; i++) rect(g, x + i * 2, 9, 2, 6 + i % 2, i % 2 ? c : '#ffffff');
          rect(g, x + 1, 23, 18, 8, P.wood); rect(g, x + 1, 23, 18, 1, P.woodL);
          for (let i = 0; i < 8; i++) ell(g, x + 3 + i * 2, 22, 1.5, 1.5, ['#f2c94c', '#e2662a', '#5ea445', '#e0453a'][(i + x) % 4]);
        });
        break;
      case 'dashboard': // a laptop at the market: prices in, analysis out
        bands(g, ['#7cc4ef', '#a3d6f4', '#c9e8f9'], 0, 26);
        for (let i = 0; i < 24; i++) rect(g, i * 2, 2, 2, 5 + i % 2, (i >> 1) % 2 ? '#e2662a' : '#ffffff'); rect(g, 0, 1, 48, 1, P.woodD); rect(g, 1, 7, 1, 20, P.woodD); rect(g, 46, 7, 1, 20, P.woodD);
        rect(g, 0, 26, 48, 10, P.wood); rect(g, 0, 26, 48, 1, P.woodL); rect(g, 0, 31, 48, 1, P.woodD);
        rect(g, 10, 8, 28, 19, '#1d1d1f'); rect(g, 11, 9, 26, 16, '#f5f5f7'); rect(g, 11, 9, 26, 2, '#0066cc'); dots(g, [[12, 9], [14, 9]], '#fff');
        [4, 6, 5, 8, 7, 10].forEach((v, i) => rect(g, 13 + i * 2, 23 - v, 1, v, i === 5 ? '#e2662a' : '#2997ff')); rect(g, 12, 23, 13, 1, '#8e8e93');
        ell(g, 31, 15.5, 4, 2.6, '#5a9c4a'); ell(g, 30, 16, 2, 1.6, '#ff9a45'); rect(g, 27, 20, 8, 1, '#c3c8d2'); rect(g, 27, 22, 6, 1, '#c3c8d2');
        rect(g, 7, 27, 34, 2, '#c3c8d2'); rect(g, 7, 29, 34, 1, '#8e8e93'); rect(g, 21, 27, 6, 1, '#8e8e93');
        [[2, 25, '#e0453a'], [5, 25, '#f2c94c'], [3.5, 23, '#e0453a'], [43, 25, '#5ea445'], [46, 25, '#e2662a'], [44.5, 23, '#f2c94c']].forEach(([x, y, c]) => ell(g, x, y, 1.6, 1.6, c));
        break;
      case 'parliament': // a public building with its doors open
        bands(g, ['#5fb0e8', '#86c4ee', '#b2daf5'], 0, 28); ell(g, 8, 6, 5, 2, '#fff'); ell(g, 11, 5, 3, 2, '#fff'); ell(g, 41, 9, 4, 1.6, '#fff');
        rect(g, 0, 28, 48, 8, '#5ea445'); rect(g, 0, 28, 48, 1, '#7cbf5a');
        rect(g, 24, 1, 1, 7, P.woodD); rect(g, 25, 1, 5, 3, '#e2662a'); tri(g, 24, 6, 16, 6, '#e9e0cc'); tri(g, 24, 8, 9, 3, '#cbbfa4'); rect(g, 8, 12, 33, 2, '#f7f1e3'); rect(g, 8, 14, 33, 1, '#b8ab8e');
        rect(g, 9, 15, 31, 12, '#cdc1a6'); [10, 15, 32, 37].forEach(x => { rect(g, x, 15, 3, 12, '#f7f1e3'); rect(g, x + 2, 15, 1, 12, '#ddd2b8'); });
        rect(g, 19, 16, 11, 11, '#ffd35a'); rect(g, 21, 17, 7, 10, '#fff0b8'); rect(g, 18, 16, 2, 11, '#0066cc'); rect(g, 29, 16, 2, 11, '#0066cc');
        rect(g, 7, 27, 35, 1, '#f7f1e3'); rect(g, 5, 28, 39, 1, '#ddd2b8'); rect(g, 3, 29, 43, 1, '#f7f1e3'); for (let y = 30; y < 36; y++) rect(g, 20 - (y - 29), y, 9 + (y - 29) * 2, 1, '#f3e2b0');
        [6, 41].forEach(x => { ell(g, x, 32, 3, 2.4, '#3f7d45'); ell(g, x - .5, 31.5, 1.6, 1.2, '#5a9c4a'); });
        break;
      case 'data':
        rect(g, 0, 0, 48, 36, '#131c42'); for (let y = 6; y < 32; y += 6) rect(g, 4, y, 40, 1, '#26336b');
        for (let i = 0; i < 9; i++) { const v = 6 + i * 1.7 + r() * 5 | 0; rect(g, 5 + i * 4.4, 32 - v, 3, v, i === 8 ? '#f39345' : '#2997ff'); }
        rect(g, 4, 32, 41, 1, '#f5f5f7');
        break;
      case 'field':
        bands(g, ['#5fb0e8', '#86c4ee', '#b2daf5'], 0, 20);
        rect(g, 0, 20, 48, 16, '#7cbf5a'); ell(g, 12, 30, 26, 12, '#7cbf5a'); ell(g, 38, 32, 22, 12, '#5ea445');
        for (let i = 0; i < 40; i++) { const x = r() * 48 | 0, y = 22 + (r() * 14 | 0); set(g, x, y, i % 3 ? '#ffd34d' : '#ffffff'); }
        ell(g, 10, 6, 5, 2, '#fff'); ell(g, 14, 5, 4, 2, '#fff');
        break;
      case 'desert':
        bands(g, ['#f7d9a8', '#f3c48a', '#f0b070'], 0, 22);
        ell(g, 36, 10, 5, 5, '#fff3c4');
        ell(g, 10, 34, 24, 12, '#e2b57a'); ell(g, 40, 36, 22, 12, '#d39b5a');
        rect(g, 12, 15, 3, 14, '#4f8a4a'); rect(g, 8, 19, 2, 5, '#4f8a4a'); rect(g, 8, 23, 4, 2, '#4f8a4a'); rect(g, 17, 17, 2, 5, '#4f8a4a'); rect(g, 15, 21, 4, 2, '#4f8a4a');
        break;
      default: // moon over a lake
        bands(g, ['#0b1026', '#141c44', '#1f2a5a'], 0, 22); sprinkle(22, 0, 20, '#fff');
        ell(g, 34, 9, 5, 5, '#f4efd2');
        bands(g, ['#0d1533', '#111a3d', '#152047'], 22, 36);
        for (let y = 23; y < 36; y += 2) rect(g, 32 + (r() * 3 | 0) - 1, y, 4, 1, '#c9c19a');
        tri(g, 8, 14, 7, 8, '#0a0f22'); rect(g, 0, 22, 48, 1, '#0a0f22');
    }
    return g;
  }

  /* ---------- painting & caching ---------- */
  function paint(c, g) {
    if (c.width !== g.w) c.width = g.w;
    if (c.height !== g.h) c.height = g.h;
    const x = c.getContext('2d');
    x.clearRect(0, 0, g.w, g.h);
    for (let y = 0; y < g.h; y++) for (let i = 0; i < g.w; i++) { const col = g.px[y * g.w + i]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } }
  }
  const MAKERS = { gio, act, face, brain, fringe, lid, bedBack, bedFront, moon, sun, cloud, scene: o => scene(o.type, o.seed) };
  const cache = new Map();
  function sprite(name, o = {}) {
    const k = name + JSON.stringify(o);
    let src = cache.get(k);
    if (!src) { src = document.createElement('canvas'); paint(src, MAKERS[name](o)); cache.set(k, src); }
    return src;
  }
  function draw(c, name, o = {}) {
    const k = name + JSON.stringify(o);
    if (c._k === k) return;
    const src = sprite(name, o);
    if (c.width !== src.width) c.width = src.width;
    if (c.height !== src.height) c.height = src.height;
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(src, 0, 0);
    c._k = k;
  }

  window.Sprites = { draw, sprite, paint, ground, door, rng, P, tools: { grid, rect, ell, tri, outline } };
})();
