/* The Inspo section: three homages to artists and eight small mood pictures, all drawn here in code.
   They are new pictures in the spirit of the originals, not copies. Each one is a function of the canvas and a tick t. */
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
  const R = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
  const E = (x, cx, cy, rx, ry, c) => { for (let j = -Math.ceil(ry); j < ry; j++) { const q = 1 - ((j + .5) / ry) ** 2; if (q > 0) { const k = Math.round(rx * Math.sqrt(q)); R(x, cx - k, cy + j, 2 * k, 1, c); } } };
  const L = (x, a, b, c, d, w, col) => { const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b))); for (let i = 0; i <= n; i++) R(x, a + (c - a) * i / n, b + (d - b) * i / n, w, w, col); };
  const bands = (x, w, y0, y1, cols) => cols.forEach((c, i) => { const h = (y1 - y0) / cols.length; R(x, 0, y0 + i * h, w, Math.ceil(h) + 1, c); });
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  /* one colour per pixel */
  const pixels = (x, w, h, f) => { const im = x.createImageData(w, h); for (let b = 0, i = 0; b < h; b++) for (let a = 0; a < w; a++, i += 4) { const c = f(a, b); im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); };

  const MOODS = [['#6d1a1c', '#d9482b', '#f0a03c', '#3f0f1a'], ['#d99a2b', '#f6d365', '#e2662a', '#b8322a'], ['#16204a', '#2f57a6', '#0d1230', '#86a4dc'], ['#3a2036', '#b0486e', '#e9a0a8', '#2a1230']].map(m => m.map(rgb));
  const DRAW = {
    /* soft fields of colour that breathe, and slowly change mood */
    rothko: { w: 84, h: 100, still: 40, f(x, t) {
      const s = t / 110, n = Math.floor(s) % MOODS.length, k = Math.max(0, (s % 1 - .7) / .3), m = MOODS[n].map((c, i) => mix(c, MOODS[(n + 1) % MOODS.length][i], k));
      const F = [[7, 30, 1], [36, 66, 2], [72, 93, 3]];
      pixels(x, 84, 100, (a, b) => {
        let c = m[0]; const g = hash(a, b);
        for (const [y0, y1, i] of F) { const e = 2 + 1.6 * Math.sin(t * .09 + i * 2), d = Math.min(a - 7, 76 - a, b - y0, y1 - b) + e; if (d > g * 5) c = m[i]; }
        const l = .95 + g * .07 + .03 * Math.sin(a * .22 + b * .07); return c.map(v => Math.min(255, v * l));
      });
    } },
    /* loops written in one go, left to run, then written again */
    twombly: { w: 84, h: 100, still: 120, f(x, t) {
      R(x, 0, 0, 84, 100, '#e8e2d4'); for (let i = 0; i < 90; i++) R(x, hash(i, 1) * 84, hash(i, 2) * 100, 2 + hash(i, 3) * 7, 1, i % 3 ? '#ded6c4' : '#f2eee4');
      const q = t % 170, pen = Math.min(1, q / 26), go = Math.min(1, Math.max(0, (q - 18) / 80));
      for (let i = 0; i < 150 * pen; i++) R(x, 10 + i * .3 + Math.sin(i * .34) * 4, 12 + Math.sin(i * .21) * 5 + i * .03, 1, 1, '#77736c');
      for (let i = 0; i < 70 * pen; i++) R(x, 52 + i * .35, 90 + Math.sin(i * .5) * 4, 1, 1, '#4d6a9c');
      const N = 1500, n = Math.floor(N * go);
      for (let i = 0; i < n; i++) { const row = Math.floor(i / 500), u = i % 500 / 500, a = u * TAU * (5 + row), r = 9 + 3 * Math.sin(u * 7 + row * 2), px = 12 + u * 58 + Math.cos(a) * r * .75, py = 30 + row * 21 + Math.sin(a) * r + Math.sin(u * 5) * 3; R(x, px, py, row === 1 ? 2 : 3, 2, row === 1 ? '#d9657a' : '#b3202c'); if (i % 83 === 0) R(x, px, py, 1, Math.min(22 * hash(i, 9), (n - i) / 14), '#b3202c'); }
    } },
    /* a lumpy pink thing on a rod, not quite standing still */
    west: { w: 84, h: 100, still: 10, f(x, t) {
      R(x, 0, 0, 84, 100, '#cfe0e6'); R(x, 0, 80, 84, 20, '#a9bfc8'); E(x, 44, 92, 26, 3, '#8fa8b2'); R(x, 27, 80, 30, 12, '#fbfbf8'); R(x, 49, 80, 8, 12, '#dfe3e2');
      const w = Math.sin(t * .16) * 2.5; L(x, 41, 80, 41 + w, 56, 2, '#5a5f66');
      const cx = 42 + w * 1.6, cy = 38 + Math.sin(t * .32), T = ['#fbc9d6', '#f29bb0', '#d9738f', '#a94a68'], Y = ['#fbe48a', '#f2c94c', '#cf9d2c', '#94691c'], B = ['#a6ece0', '#5fc9bb', '#37998f', '#216760'];
      for (let b = 4; b < 76; b++) for (let a = 4; a < 82; a++) {
        const dx = a - cx, dy = (b - cy) * .86, an = Math.atan2(dy, dx), r = Math.hypot(dx, dy), e = 22 + 5 * Math.sin(2 * an + 1) + 4 * Math.sin(3 * an + 2 + w * .12) + 2 * Math.sin(7 * an);
        if (r > e) continue; const g = hash(a, b), l = (-dx * .55 - dy * .8) / e + (g - .5) * .5 + .25 * Math.sin(a * .5) * Math.cos(b * .45), p = Math.sin(dx * .16 + 1) + Math.cos(dy * .19 - dx * .05), set = p > 1.15 ? Y : p < -1.1 ? B : T;
        R(x, a, b, 1, 1, r > e - 1.2 ? '#5e2436' : set[l > .5 ? 0 : l > -.05 ? 1 : l > -.6 ? 2 : 3]);
      }
    } },
    /* light and art */
    drapes: { f(x, t) {
      const C = ['#8a3a08', '#c25e0c', '#e88a14', '#f7b32b', '#ffd65c', '#fff0ae'];
      for (let a = 0; a < 48; a++) for (let b = 0; b < 42; b += 2) { const v = 2.6 + 1.5 * Math.sin(a * .75 + Math.sin(b * .09 + t * .12) * 1.6) + 1.3 - Math.abs(a - 24) * .075 + .5 * Math.sin(b * .16 + t * .1); R(x, a, b, 1, 2, C[Math.max(0, Math.min(5, Math.floor(v)))]); }
      R(x, 0, 41, 48, 7, '#6b2c06'); R(x, 17, 41, 14, 7, '#c25e0c'); [[20, 32], [25, 33]].forEach(([a, b]) => { R(x, a, b, 2, 2, '#1b0b05'); R(x, a - 1, b + 2, 4, 5, '#1b0b05'); R(x, a, b + 7, 1, 4, '#1b0b05'); R(x, a + 1, b + 7, 1, 4, '#1b0b05'); });
    } },
    corridor: { f(x, t) {
      R(x, 0, 0, 48, 48, '#0b3d2a');
      for (let n = 0; n < 6; n++) { const k = Math.pow(.7, n), w = 24 * k, top = 22 - 20 * k, bot = 26 + 22 * k, on = (Math.floor(t / 3) % 6) === n, c = on ? '#3fe08c' : ['#14794a', '#179257', '#1aa562', '#1eb86d', '#23c878', '#2ad583'][n]; E(x, 24, top + w, w, w, c); R(x, 24 - w, top + w, 2 * w, bot - top - w, c); if (n < 5) { const s = Math.max(.8, 2 * k), h = 13 * k; [-1, 1].forEach(d => { E(x, 24 + d * w * .85, 24 - h * .4, s, s, '#ff4fc4'); R(x, 24 + d * w * .85 - s, 24 - h * .4, 2 * s, h, '#ff4fc4'); }); E(x, 24, top + 4 * k, 7 * k, 1.8 * k, '#c9ffe0'); } }
      E(x, 24, 24, 3, 4, '#ff8bdc');
    } },
    /* jungle house */
    lamp: { f(x, t) {
      R(x, 0, 0, 48, 48, '#c9beab'); const on = t % 47 > 1; if (on) { E(x, 17, 27, 17, 12, '#e6d7ae'); E(x, 17, 27, 11, 8, '#f6e9b8'); }
      R(x, 0, 38, 48, 10, '#8a5a3b'); R(x, 0, 38, 48, 1, '#b07a50'); R(x, 16, 17, 2, 19, '#8a6a2c'); R(x, 11, 35, 12, 3, '#b48a3c'); R(x, 7, 12, 20, 2, '#2fae6a'); R(x, 5, 14, 24, 5, '#177a45'); R(x, 6, 19, 22, 1, on ? '#fff6c8' : '#0e5230');
      R(x, 33, 29, 10, 9, '#c8643a'); R(x, 32, 28, 12, 2, '#e08a5c'); const s = Math.sin(t * .15); [[-7, -10], [-3, -16], [3, -15], [8, -9], [0, -8]].forEach(([a, b], i) => { L(x, 38, 28, 38 + a + s, 28 + b, 1, '#2c6e3a'); E(x, 38 + a + s, 28 + b, 3, 2.5, i % 2 ? '#4c9b4a' : '#357f3f'); });
      R(x, 24, 33, 5, 5, '#6d7a3a'); R(x, 29, 34, 2, 2, '#6d7a3a'); for (let i = 0; i < 3; i++) R(x, 26 + Math.round(Math.sin(t * .3 + i)), 31 - i * 2 - t % 2, 1, 1, '#fff');
    } },
    pool: { f(x, t) {
      for (let b = 0; b < 12; b++) for (let a = 0; a < 12; a++) R(x, a * 4, b * 4, 4, 4, (a + b) % 2 ? '#e9a0a0' : '#f8e6d4');
      R(x, 9, 15, 30, 25, '#fff6ea'); for (let b = 0; b < 23; b++) for (let a = 0; a < 28; a++) { const q = a + Math.round(Math.sin(b * .5 + t * .25)); R(x, 10 + a, 16 + b, 1, 1, (Math.floor((q + 40) / 4) + Math.floor(b / 4)) % 2 ? '#1f8f80' : '#5cc7b2'); }
      const k = 22 + Math.sin(t * .1) * 5; E(x, k, 28, 4, 4, '#ff9a45'); E(x, k, 28, 2, 2, '#1f8f80');
      [[4, 4], [43, 42]].forEach(([a, b]) => { E(x, a, b, 8, 8, '#f5d5c0'); for (let i = 0; i < 8; i++) L(x, a, b, a + Math.cos(i * TAU / 8) * 7, b + Math.sin(i * TAU / 8) * 7, 1, '#d9738f'); }); [[20, 3], [30, 3]].forEach(([a, b]) => { R(x, a, b, 6, 10, '#c98b4a'); R(x, a + 1, b + 1, 4, 8, '#fff'); });
    } },
    /* bikes */
    flowers: { f(x, t) {
      bands(x, 48, 0, 34, ['#bfe0ee', '#d3eaf2']); R(x, 0, 34, 48, 14, '#77787f'); for (let i = -1; i < 4; i++) R(x, i * 16 + 16 - t * 2 % 16, 44, 8, 1, '#f5f5f7'); const y = t % 4 < 2 ? 0 : 1;
      [14, 36].forEach(a => { E(x, a, 37, 6, 6, '#1d1d1f'); E(x, a, 37, 4.5, 4.5, '#a9abb3'); const g = t * .7; L(x, a - Math.cos(g) * 4, 37 - Math.sin(g) * 4, a + Math.cos(g) * 4, 37 + Math.sin(g) * 4, 1, '#1d1d1f'); });
      L(x, 14, 37, 22, 28, 1, '#d9738f'); L(x, 22, 28, 34, 28, 1, '#d9738f'); L(x, 34, 27, 36, 37, 1, '#d9738f'); L(x, 25, 37, 34, 28, 1, '#d9738f');
      R(x, 25, 14 + y, 7, 11, '#2f4f7a'); L(x, 29, 24 + y, 26 + Math.sin(t * .7) * 2, 36, 2, '#2b2b34'); L(x, 30, 17 + y, 35, 25, 1, '#2f4f7a'); R(x, 26, 9 + y, 6, 5, '#e2a47c'); R(x, 23, 8 + y, 12, 2, '#d9b26a'); R(x, 26, 5 + y, 6, 3, '#d9b26a');
      E(x, 13, 20 + y, 12, 12, '#3f7d45'); for (let i = 0; i < 46; i++) { const a = hash(i, 4) * TAU, r = Math.sqrt(hash(i, 5)) * 12; R(x, 13 + Math.cos(a) * r, 20 + y + Math.sin(a) * r, 2, 2, ['#ff86b6', '#ffd35a', '#fff', '#e0453a', '#b98be0', '#ff9a45'][i % 6]); }
    } },
    baobabs: { f(x, t) {
      bands(x, 48, 0, 34, ['#4a3a66', '#7a4f7c', '#b0688a', '#e08a86', '#f6b48a']); R(x, 0, 34, 48, 14, '#8a5038'); for (let b = 34; b < 48; b++) { const k = 2 + (b - 34) * 1.1; R(x, 24 - k, b, 2 * k, 1, '#c98a5c'); }
      [[7, 7, 5], [40, 5, 5], [17, 17, 3], [32, 18, 3]].forEach(([a, b, w]) => { R(x, a - w / 2, b + 3, w, 36 - b, '#3a2430'); for (let i = -3; i < 4; i++) L(x, a, b + 4, a + i * w * .7, b + 1 - (3 - Math.abs(i)), 1, '#3a2430'); for (let i = -2; i < 3; i++) E(x, a + i * w * .75, b - 1 + Math.abs(i), w * .5, 1.5, '#4a3a3a'); });
      const k = calm ? .4 : t % 90 / 90, y = 35 + k * 8, z = k < .5 ? 1 : 2; R(x, 24 - z, y, z, 2 + z, '#1d1420'); R(x, 24 - z, y - z - 1, z, z, '#e2662a'); R(x, 24 - z + (t % 4 < 2 ? 0 : 1), y + 1 + z, 1, 2 + z, '#1d1420');
    } },
    /* vibes */
    disco: { f(x, t) {
      R(x, 0, 0, 48, 48, '#2a1f38'); R(x, 0, 38, 48, 10, '#4b2f5c'); for (let i = 0; i < 26; i++) { const a = hash(i, 6) * 60 + t * (.4 + hash(i, 7) * .5); R(x, a % 52 - 2, hash(i, 8) * 46, 2, 1, ['#ffd35a', '#ff86b6', '#7fd0ff', '#fff'][i % 4]); }
      R(x, 24, 0, 1, 4, '#c3c8d2'); for (let b = -7; b < 8; b++) { const k = Math.sqrt(Math.max(0, 56 - b * b)); for (let a = -Math.floor(k); a <= k; a++) R(x, 24 + a, 11 + b, 1, 1, ['#6f7686', '#aab2c2', '#dfe6f0', '#fff'][Math.floor(hash(Math.floor((a + t * .5 + 90) / 2), Math.floor((b + 8) / 2)) * 4)]); }
      const y = t % 4 < 2 ? 0 : -1; [-1, 1].forEach(d => { L(x, 24 + d * 6, 34 + y, 24 + d * 11, 25 + y, 2, '#4c9b4a'); R(x, 24 + d * 11 - 1, 23 + y, 4, 3, '#4c9b4a'); }); E(x, 24, 32 + y, 8, 7, '#5cb04f'); [-4, 4].forEach(d => { E(x, 24 + d, 26 + y, 3, 3, '#5cb04f'); E(x, 24 + d, 26 + y, 2, 2, '#fff'); R(x, 24 + d, 26 + y, 1, 1, '#1d1d1f'); }); R(x, 20, 32 + y, 8, 1, '#1f5a2c'); [-9, 7].forEach(d => R(x, 24 + d, 26 + y, 3, 6, '#e0453a')); R(x, 17, 22 + y, 15, 1, '#e0453a');
      R(x, 6, 37, 36, 4, '#120c1a'); E(x, 14, 37, 5, 1.5, '#3b3b48'); E(x, 34, 37, 5, 1.5, '#3b3b48'); R(x, 9, 41, 2, 7, '#120c1a'); R(x, 37, 41, 2, 7, '#120c1a');
    } },
    cat: { f(x, t) {
      R(x, 0, 0, 48, 48, '#f3cbd3'); R(x, 0, 16, 48, 32, '#3d8a3a'); R(x, 0, 16, 48, 2, '#5fae55'); R(x, 0, 32, 48, 2, '#2c6b2c'); R(x, 0, 22, 9, 26, '#4c9b48'); R(x, 9, 22, 1, 26, '#2c6b2c'); for (let i = 0; i < 40; i++) R(x, hash(i, 2) * 48, 18 + hash(i, 3) * 30, 2, 1, '#357c33');
      E(x, 28, 38, 9, 8, '#d9b48a'); R(x, 23, 43, 4, 4, '#f3dcc0'); R(x, 30, 43, 4, 4, '#f3dcc0'); for (let i = 0; i < 4; i++) { R(x, 19 + i, 14 - i, 5 - i, 4 + i, '#e88aa5'); R(x, 33 + 0, 14 - i, 5 - i, 4 + i, '#e88aa5'); }
      E(x, 28.5, 23, 10, 10, '#f2a6bb'); for (let b = 15; b < 33; b += 3) for (let a = 21; a < 38; a += 3) R(x, a + b % 2, b, 1, 1, '#d9738f'); E(x, 28.5, 24, 7, 5, '#e6c59c'); const shut = t % 40 > 37; [25, 32].forEach(a => { R(x, a - 1, 23, 3, shut ? 1 : 3, shut ? '#5a4030' : '#ffd35a'); if (!shut) R(x, a, 23, 1, 3, '#1d1d1f'); }); R(x, 28, 26, 2, 1, '#d9738f'); L(x, 37, 42, 43, 38 + Math.sin(t * .2) * 3, 2, '#d9b48a');
    } }
  };
  const all = [...document.querySelectorAll('[data-inspo]')], seen = new Set(); let t = 0;
  const draw = (c, n) => { const d = DRAW[c.dataset.inspo], w = d.w || 48, h = d.h || 48; if (c.width !== w) { c.width = w; c.height = h; } d.f(c.getContext('2d'), n); };
  all.forEach(c => draw(c, DRAW[c.dataset.inspo].still || 6));
  if (!calm) {
    const watch = new IntersectionObserver(es => es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target))); all.forEach(c => watch.observe(c));
    setInterval(() => { if (document.hidden || document.querySelector('dialog[open]')) return; t++; seen.forEach(c => draw(c, t)); }, 100);
  }
}
