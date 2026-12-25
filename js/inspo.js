/* The Inspo section: three homages to artists and small mood pictures for music and for the Pinterest boards, all drawn here in code.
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

  const eq = (x, t, c) => { R(x, 0, 44, 48, 4, '#0c0c10'); for (let i = 0; i < 12; i++) { const h = 1 + Math.round(1.5 + 1.5 * Math.sin(t * (.35 + hash(i, 1) * .4) + i * 1.7)); R(x, i * 4 + 1, 48 - h, 2, h, c); } };
  const MOODS = [['#6d1a1c', '#d9482b', '#f0a03c', '#3f0f1a'], ['#d99a2b', '#f6d365', '#e2662a', '#b8322a'], ['#16204a', '#2f57a6', '#0d1230', '#86a4dc'], ['#3a2036', '#b0486e', '#e9a0a8', '#2a1230']].map(m => m.map(rgb));
  /* the parts of the Baeza homage. The left half is worked out once and mirrored, so the figure and its crown always belong together */
  const BAEZA = {
    /* the film is 180 growing frames and 20 flowering ones. Each is drawn once, in quiet moments, and then only shown */
    GROW: 180, BLOOM: 20, on: -1, frames: [],
    frame(k) {
      if (this.frames[k]) return this.frames[k]; if (!this.back) this.make();
      const c = document.createElement('canvas'), g = Math.min(1, k / this.GROW), grow = .12 + .88 * g * (2 - g), bloom = Math.max(0, k - this.GROW) / this.BLOOM; c.width = 84; c.height = 100; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(this.back, 0, 0); this.vines.forEach(v => v.front || this.vine(x, v, grow, bloom)); x.drawImage(this.body, 0, 0); this.vines.forEach(v => v.front && this.vine(x, v, grow, bloom)); return this.frames[k] = c;
    },
    prepare(k = 0) { if (k > this.GROW + this.BLOOM) return; const idle = window.requestIdleCallback || (f => setTimeout(f, 60)); idle(() => { this.frame(k); this.prepare(k + 1); }); },
    make() {
      const layer = f => { const c = document.createElement('canvas'); c.width = 84; c.height = 100; f(c.getContext('2d', { willReadFrequently: true })); return c; };
      this.back = layer(x => {
        const G = ['#3a0f24', '#4a1328', '#5c1a30', '#6e2238'].map(rgb);
        pixels(x, 84, 100, (a, b) => { const d = Math.hypot(a - 41.5, b - 44), k = 3.3 - d / 19 + (hash(a, b) - .5) * .7; return G[Math.max(0, Math.min(3, Math.floor(k)))]; });
        for (let b = 0; b < 100; b++) for (let a = 0; a < 84; a++) { const d = Math.hypot(a - 41.5, b - 44); if (d > 27.5 && d < 29.6) R(x, a, b, 1, 1, a + b < 78 ? '#f0b860' : '#c98a4a'); }
      });
      this.body = layer(x => {
        const shape = (a, b) => { const k = Math.abs(a - 41.5); return (k / 10.5) ** 2 + ((b - 46) / 13.5) ** 2 < 1 || (k < 4.6 + Math.max(0, b - 68) * .5 && b > 56 && b < 80) || (k / 31) ** 2 + ((b - 101) / 25) ** 2 < 1; };
        for (let b = 0; b < 100; b++) for (let a = 0; a < 84; a++) if (shape(a, b)) {
          const edge = !shape(a - 1, b) || !shape(a + 1, b) || !shape(a, b - 1), under = b > 58 && b < 63 && Math.abs(a - 41.5) < 6, lit = a < 41 - (b < 60 ? 3 : 10) + hash(a, b) * 3;
          R(x, a, b, 1, 1, edge ? '#0d1a22' : under ? '#17303a' : lit ? '#2f6466' : a > 48 + hash(b, a) * 3 ? '#1a3843' : '#245058');
        }
        [35, 45].forEach(a => { R(x, a - 1, 46, 1, 1, '#f0b860'); R(x, a, 47, 4, 1, '#f0b860'); R(x, a + 4, 46, 1, 1, '#f0b860'); }); /* closed eyes */
        R(x, 41, 48, 2, 4, '#1a3843'); R(x, 40, 52, 4, 1, '#17303a'); R(x, 39, 55, 6, 1, '#c98a4a'); R(x, 40, 56, 4, 1, '#a8643c');
        [[35, 50], [37, 51], [46, 51], [48, 50]].forEach(([a, b]) => R(x, a, b, 1, 1, '#c98a4a'));
      });
      /* start, direction, length, bend, in front of the figure or behind it */
      const HALF = [[40, 36, -1.72, 30, -.004], [37, 37, -2.0, 35, .002], [35, 39, -2.35, 33, .012], [33, 42, -2.75, 26, .02], [41, 92, -2.3, 24, -.02, 1], [41, 92, -1.85, 15, -.012, 1]];
      this.vines = HALF.flatMap(([a, b, an, len, bend, front], i) => { const pts = []; for (let k = 0; k < len; k++) { pts.push([a, b, an]); an += bend; a += Math.cos(an); b += Math.sin(an); } return [{ pts, front, i }, { pts: pts.map(([u, v, g]) => [83 - u, v, Math.PI - g]), front, i }]; });
    },
    leaf(x, a, b, an, size, c, dark) { const n = Math.round(size); for (let k = 0; k <= n; k++) { const w = Math.sin(Math.PI * Math.min(1, (k + .6) / (n + 1))) * size * .3; for (let s = -w; s <= w; s += .5) R(x, a + Math.cos(an) * k - Math.sin(an) * s, b + Math.sin(an) * k + Math.cos(an) * s, 1, 1, c); } for (let k = 0; k < n; k++) R(x, a + Math.cos(an) * k, b + Math.sin(an) * k, 1, 1, dark); },
    vine(x, { pts, i }, grow, bloom) {
      const n = pts.length * grow, C = [['#4f9f62', '#2c6e4a'], ['#7cc474', '#3f8f5a']];
      for (let k = 0; k < n; k++) R(x, pts[Math.min(pts.length - 1, k)][0], pts[k][1], k < pts.length * .3 ? 2 : 1, 1, '#2c6e4a');
      for (let k = 5; k < n; k += 6) { const [a, b, an] = pts[k], size = 6 * Math.min(1, (n - k) / 9); if (size > 1) [-1, 1].forEach(d => { const [c, dark] = C[(k + i + (d > 0 ? 1 : 0)) % 2]; this.leaf(x, a, b, an + d * .85, size, c, dark); }); }
      if (bloom > .05) { const [a, b] = pts[pts.length - 1], k = 2.4 * bloom; for (let j = 0; j < 5; j++) { const g = j * TAU / 5 - TAU / 4; E(x, a + Math.cos(g) * k, b + Math.sin(g) * k, 1.6 * bloom, 1.6 * bloom, j % 2 ? '#f29bb0' : '#f7b6c4'); } R(x, a - .5, b - .5, 2, 2, '#ffd35a'); }
    }
  };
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
    /* a quiet figure in front of a gold ring; a crown of leaves grows out of it, flowers, then draws back in */
    baeza: { w: 84, h: 100, still: 80, f(x, t) {
      const N = BAEZA.GROW, M = BAEZA.BLOOM, up = t * 100 % 19500 / 25, n = up < N + M ? up : up < 600 ? N + M : up < 600 + M ? N + M - (up - 600) : Math.max(0, N - (up - 600 - M) * 1.5);
      const k = Math.round(n); if (k === BAEZA.on) return; BAEZA.on = k; x.drawImage(BAEZA.frame(k), 0, 0);
    } },
    /* food. A lemon tart on its plate: it cracks, scatters, waits, and is put back together */
    bottura: { w: 84, h: 100, still: 70, f(x, t) {
      const q = t % 150, go = q < 28 ? 0 : q < 36 ? (q - 28) / 8 : q < 118 ? 1 : Math.max(0, 1 - (q - 118) / 16), s = go * (2 - go), shake = q > 21 && q < 28 ? (q % 2 ? 1 : -1) : 0;
      R(x, 0, 0, 84, 100, '#22384a'); for (let b = 0; b < 100; b += 4) R(x, 0, b, 84, 1, '#294255'); E(x, 43, 53, 39, 39, '#172835'); E(x, 42, 50, 39, 39, '#d8d2c6'); E(x, 42, 50, 37.5, 37.5, '#f7f4ee'); E(x, 42, 50, 28, 28, '#e6e0d4'); E(x, 42, 50, 27, 27, '#f2eee6');
      for (let i = 0; i < 95; i++) { const g = hash(i, 11) * TAU, d = (6 + hash(i, 12) * 27) * s, n = i % 9 === 0 ? 3 : i % 3 ? 1 : 2; if (s > .05) R(x, 42 + Math.cos(g) * d, 50 + Math.sin(g) * d, n, n, i % 13 === 0 ? '#5fae55' : i % 11 === 0 ? '#d9482b' : i % 4 ? '#ffd35a' : '#fff1b0'); }
      const cut = [-2.7, -1.3, .1, 1.2, 2.3], way = [[-10, 5], [-5, -10], [10, -7], [9, 7], [-1, 12]];
      for (let b = -16; b < 16; b++) for (let a = -16; a < 16; a++) {
        const d = Math.hypot(a + .5, b + .5); if (d > 16) continue; const g = Math.atan2(b + .5, a + .5) + (hash(Math.floor(d / 3), 5) - .5) * .5; let k = cut.findIndex(c => g < c); if (k < 0) k = 0;
        const c = d > 14.6 ? '#8f5a2c' : d > 12 ? ((a + b) % 4 ? '#d79a55' : '#b87a3c') : d > 11 ? '#e0a92e' : a + b < -7 && d < 9 ? '#fff1b0' : '#ffd35a'; R(x, 42 + a + way[k][0] * s + shake, 50 + b + way[k][1] * s, 1, 1, c);
      }
    } },
    /* a short on a phone: a pan tossing pasta, tomatoes and basil over the flame */
    nicky: { w: 84, h: 100, still: 8, f(x, t) {
      R(x, 0, 0, 84, 100, '#f0b23a'); for (let i = 0; i < 24; i++) R(x, i % 6 * 15 + (Math.floor(i / 6) % 2) * 7, Math.floor(i / 6) * 27 + 7, 3, 3, '#f7c863');
      R(x, 13, 5, 62, 92, '#b87a1e'); R(x, 11, 3, 62, 92, '#15151a'); R(x, 14, 7, 56, 84, '#2f4a52'); for (let b = 0; b < 5; b++) for (let a = 0; a < 7; a++) R(x, 14 + a * 8, 7 + b * 8, 7, 7, (a * 3 + b) % 5 ? '#3a5a63' : '#446b74'); R(x, 35, 4, 14, 2, '#2c2c34');
      R(x, 14, 72, 56, 19, '#1f2a30'); R(x, 14, 71, 56, 2, '#8f9aa3'); R(x, 25, 68, 28, 3, '#4a545c');
      const k = t % 14 / 14, up = Math.sin(k * Math.PI), tilt = k < .2 ? 2 : k > .85 ? 1 : 0, y = 58 - tilt;
      for (let i = 0; i < 9; i++) { const h = 3 + hash(i, t % 7) * 5; R(x, 26 + i * 3, 69 - h, 2, h, i % 2 ? '#ff9a45' : '#ffd35a'); R(x, 26 + i * 3, 69 - h * .4, 2, h * .4, '#5aa7e8'); }
      for (let i = 0; i < 20; i++) { const u = hash(i, 21), high = up * (12 + hash(i, 22) * 24), a = 26 + u * 24 + Math.sin(k * Math.PI) * (u - .6) * 9, b = y - 1 - (i % 3) * 2 - high, c = i % 5; if (c === 0) { E(x, a + 1, b, 2, 2, '#e0453a'); R(x, a, b - 1, 1, 1, '#ff9a86'); } else if (c === 1) R(x, a, b, 3, 2, '#5fae55'); else { const v = (i + Math.floor(t / 2)) % 2; R(x, a, b, v ? 5 : 3, v ? 3 : 5, '#f3cf72'); R(x, a, b, v ? 1 : 3, v ? 3 : 1, '#c9983c'); } }
      R(x, 22, y, 34, 2, '#7d8790'); for (let i = 0; i < 6; i++) R(x, 23 + i, y + 2 + i, 32 - 2 * i, 1, i ? '#3b434a' : '#56616a'); L(x, 55, y + 2, 68, y - 3 - tilt, 2, '#7a4a2a');
      R(x, 18, 80, 24, 2, '#f5f5f7'); R(x, 18, 84, 16, 1, '#a9b4bc'); R(x, 14, 90, 56, 1, '#55616a'); R(x, 14, 90, 56 * (t % 140 / 140), 1, '#e0302f'); [50, 57, 64].forEach((b, i) => E(x, 65, b - 34, 2, 2, ['#ff6a6a', '#f5f5f7', '#f5f5f7'][i]));
    } },
    /* a nonna rolling out the dough, which then becomes tagliatelle */
    grannies: { w: 84, h: 100, still: 60, f(x, t) {
      const q = t % 170, roll = q < 96, big = Math.min(1, q / 90), s = roll ? Math.sin(q * .42) : 0, nod = roll && s > 0 ? 1 : 0;
      R(x, 0, 0, 84, 70, '#e8b98a'); for (let a = 0; a < 84; a += 12) R(x, a, 0, 6, 70, '#eec59a'); R(x, 4, 10, 17, 22, '#7a4a2a'); R(x, 6, 12, 13, 18, '#a9d6ee'); E(x, 13, 30, 6, 3.4, '#7cbf5a'); R(x, 6, 30, 13, 2, '#7a4a2a'); R(x, 12, 12, 1, 18, '#7a4a2a'); R(x, 3, 32, 19, 2, '#5c361d');
      R(x, 62, 22, 19, 2, '#7a4a2a'); [[63, '#e0453a'], [69, '#f3cf72'], [75, '#5fae55']].forEach(([a, c]) => { R(x, a, 14, 5, 8, '#f5f0e6'); R(x, a, 17, 5, 5, c); R(x, a, 12, 5, 2, '#7a4a2a'); });
      E(x, 42, 74, 21, 27, '#3f5f8f'); for (let i = 0; i < 26; i++) { const a = 24 + hash(i, 31) * 36, b = 53 + hash(i, 32) * 18; if (Math.hypot((a - 42) / 19, (b - 74) / 25) < 1) R(x, a, b, 1, 1, '#c9d8f2'); } R(x, 33, 55, 18, 17, '#fff6ea'); L(x, 34, 48, 34, 56, 2, '#fff6ea'); L(x, 48, 48, 48, 56, 2, '#fff6ea');
      R(x, 38, 42 + nod, 8, 7, '#d99f78'); E(x, 42, 13 + nod, 6, 5.5, '#b9bdc9'); E(x, 42, 12 + nod, 5, 4, '#d9dbe2'); E(x, 42, 28 + nod, 14, 14, '#c6c9d3'); E(x, 42, 25 + nod, 13, 11, '#e2e4ea'); E(x, 42, 32 + nod, 11, 12, '#efbf98'); E(x, 42, 21 + nod, 10, 4, '#e2e4ea');
      const y = 30 + nod, shut = t % 37 < 3; [34, 44].forEach(a => { R(x, a, y, 7, 6, '#6b3f2a'); R(x, a + 1, y + 1, 5, 4, '#fdf3e4'); R(x, a + 2, y + (shut ? 3 : 2), 2, shut ? 1 : 2, '#2b2b34'); }); R(x, 41, y + 2, 3, 1, '#6b3f2a'); R(x, 41, y + 5, 3, 3, '#dd9f78'); E(x, 35, y + 9, 2, 1.5, '#f08f82'); E(x, 50, y + 9, 2, 1.5, '#f08f82'); R(x, 37, y + 8, 1, 1, '#8f3a34'); R(x, 38, y + 9, 1, 1, '#8f3a34'); R(x, 39, y + 9, 7, 2, '#fff'); R(x, 39, y + 11, 7, 1, '#8f3a34'); R(x, 38, y + 10, 1, 1, '#8f3a34'); R(x, 46, y + 9, 1, 2, '#8f3a34'); R(x, 47, y + 8, 1, 1, '#8f3a34');
      R(x, 0, 70, 84, 30, '#a8703f'); R(x, 0, 70, 84, 2, '#c98f58'); [79, 88, 96].forEach(b => R(x, 0, b, 84, 1, '#97602f')); for (let i = 0; i < 34; i++) R(x, hash(i, 41) * 84, 73 + hash(i, 42) * 26, 1, 1, '#f5ead6');
      const rx = 11 + 20 * big, ry = 5 + 6 * big; E(x, 42, 87, rx, ry, '#d9b868'); E(x, 42, 86, rx, ry, '#f7e2a0'); E(x, 40, 84, rx * .7, ry * .5, '#fcefc2');
      const cut = Math.max(0, Math.min(1, (q - 104) / 26)); for (let a = 12; a < 12 + 60 * cut; a += 3) { const v = 1 - ((a + .5 - 42) / rx) ** 2; if (v > 0) { const h = ry * Math.sqrt(v); R(x, a, 86 - h, 1, 2 * h, '#b98f45'); } }
      const p = roll ? 85 + s * 6 : 74, skin = '#efbf98', arm = '#3f5f8f'; [-1, 1].forEach(d => { L(x, 41 + d * 17, 58, 41 + d * 25, 66, 5, arm); L(x, 41 + d * 25, 66, 41 + d * 23, p - 2, 4, skin); }); R(x, 14, p, 56, 3, '#7a4a2a'); R(x, 22, p - 2, 40, 7, '#c98f58'); R(x, 22, p - 2, 40, 2, '#e3b27c'); R(x, 22, p + 4, 40, 1, '#97602f'); [-1, 1].forEach(d => E(x, 43 + d * 23, p + 1, 3.5, 3.5, skin));
    } },
    /* music: a mood for each, with a little equaliser along the bottom */
    boniver: { f(x, t) { /* a cabin in the snow */
      bands(x, 48, 0, 34, ['#5b6b8c', '#7d8dab', '#a7b4c8', '#cfd6e0']); [[4, 12, 7], [13, 16, 6], [43, 11, 7], [35, 17, 5]].forEach(([a, b, k]) => { for (let i = 0; i < 24; i++) R(x, a - k * i / 24 * (1 - (i % 6) * .05), b + i, 2 * k * i / 24, 1, i % 6 < 2 ? '#e8edf3' : '#2c4640'); });
      E(x, 24, 46, 40, 12, '#eef2f6'); R(x, 16, 26, 17, 12, '#6b4630'); for (let i = 0; i < 6; i++) R(x, 16, 27 + i * 2, 17, 1, '#54361f'); for (let i = 0; i < 7; i++) R(x, 14 + i, 26 - i, 21 - 2 * i, 1, i > 3 ? '#fff' : '#f3f6f9'); R(x, 28, 17, 3, 6, '#54361f'); R(x, 20, 29, 5, 5, t % 23 ? '#ffd35a' : '#f0a03c'); R(x, 22, 29, 1, 5, '#54361f'); R(x, 28, 30, 3, 8, '#3a2415');
      for (let i = 0; i < 4; i++) { const k = (t * .4 + i * 4) % 16; E(x, 29 + Math.sin(k * .5) * 2, 16 - k, 1 + k * .14, 1 + k * .12, '#dfe5ec'); } for (let i = 0; i < 28; i++) R(x, (hash(i, 1) * 48 + Math.sin(t * .1 + i) * 2 + 48) % 48, (hash(i, 2) * 48 + t * (.3 + hash(i, 3) * .3)) % 48, 1, 1, '#fff'); eq(x, t, '#5b6b8c');
    } },
    nuvola: { f(x, t) { /* a cloud with a face drifting over the mountains, with sun, stars and rainbow */
      bands(x, 48, 0, 40, ['#5a7fd6', '#7fa6ea', '#a9c8f5', '#f6cfe0']); [[4, 4], [15, 2], [27, 5], [21, 9], [3, 13]].forEach(([a, b], i) => { if ((Math.floor(t / 5) + i) % 4) R(x, a, b, 1, 1, '#fff'); }); E(x, 41, 8, 5, 5, '#ffd35a'); E(x, 40, 7, 3, 3, '#fff1b0');
      ['#e0453a', '#ff9a45', '#ffe066', '#5fbf6a', '#4f86e0'].forEach((c, i) => { for (let a = 0; a <= 60; a++) { const g = Math.PI * a / 60; R(x, 24 - Math.cos(g) * (23 - i), 36 - Math.sin(g) * (23 - i), 1, 1, c); } });
      [[7, 27, '#6f7fae'], [41, 25, '#6f7fae'], [24, 31, '#566596']].forEach(([a, b, c]) => { for (let y = b; y < 44; y++) R(x, a - (y - b), y, 2 * (y - b) + 1, 1, y - b < 3 ? '#fff' : c); });
      R(x, 0, 39, 48, 5, '#4f9a55'); for (let i = 0; i < 9; i++) R(x, i * 5 + 2 + (Math.floor(t / 6) + i) % 2, 40 + i % 3, 1, 1, ['#ff86b6', '#fff', '#ffe066'][i % 3]);
      const a = 24 + Math.round(Math.sin(t * .05) * 4), b = 25 + Math.round(Math.sin(t * .11) * 1.4); [['#c9d8f2', 1], ['#fff', 0]].forEach(([c, d]) => { E(x, a - 9, b + 3 + d, 4.6, 4, c); E(x, a + 9, b + 3 + d, 4.6, 4, c); E(x, a - 3, b - 1 + d, 5.6, 5.6, c); E(x, a + 5, b + 1 + d, 4.6, 4.6, c); R(x, a - 9, b + 1 + d, 18, 6, c); });
      const shut = t % 34 < 3; [a - 5, a + 4].forEach(e => R(x, e, b + (shut ? 1 : 0), 2, shut ? 1 : 3, '#1d1d1f')); R(x, a - 8, b + 3, 3, 1, '#ff9ec0'); R(x, a + 6, b + 3, 3, 1, '#ff9ec0'); R(x, a - 2, b + 3, 1, 1, '#1d1d1f'); R(x, a - 1, b + 4, 3, 1, '#1d1d1f'); R(x, a + 2, b + 3, 1, 1, '#1d1d1f'); eq(x, t, '#7fa6ea');
    } },
    bunny: { f(x, t) { /* a rabbit in sunglasses at the beach */
      bands(x, 48, 0, 26, ['#ff8a5c', '#ffa95c', '#ffd06b']); E(x, 38, 20, 6, 6, '#fff1b0'); R(x, 0, 24, 48, 9, '#1fa7b8'); for (let i = 0; i < 6; i++) R(x, (i * 9 + t * .4) % 50 - 2, 26 + i % 3 * 2, 5, 1, '#a6ece0'); R(x, 0, 32, 48, 16, '#f0d49a');
      const s = Math.sin(t * .12); L(x, 7, 40, 9 + s, 14, 2, '#7a5236'); for (let i = 0; i < 7; i++) { const g = -Math.PI + i * .55 - .1; L(x, 9 + s, 13, 9 + s + Math.cos(g) * 10, 14 + Math.sin(g) * 6 + 2, 2, '#2c8a4a'); }
      const y = t % 6 < 3 ? 0 : 1; [23, 30].forEach((a, i) => { E(x, a + (i ? 1 : 0), 14 + y, 2.5, 8, '#fff'); E(x, a + (i ? 1 : 0), 14 + y, 1.2, 6, '#ff9ec0'); }); E(x, 27, 26 + y, 8, 7, '#fff'); E(x, 27, 41 + y, 7, 8, '#e0453a'); R(x, 20, 23 + y, 6, 4, '#1d1d1f'); R(x, 28, 23 + y, 6, 4, '#1d1d1f'); R(x, 26, 24 + y, 2, 1, '#1d1d1f'); R(x, 21, 24 + y, 2, 1, '#7fd0ff'); R(x, 29, 24 + y, 2, 1, '#7fd0ff'); R(x, 26, 28 + y, 2, 1, '#ff86b6'); L(x, 33, 38 + y, 38, 33 - y * 3, 2, '#fff'); eq(x, t, '#e0453a');
    } },
    strokes: { f(x, t) { /* a guitar over the city at night */
      R(x, 0, 0, 48, 48, '#141220'); for (let i = 0; i < 9; i++) { const h = 12 + hash(i, 5) * 20; R(x, i * 6 - 1, 44 - h, 5, h, '#2a2740'); for (let b = 2; b < h - 2; b += 3) for (let a = 0; a < 2; a++) if (hash(i * 9 + a, b + Math.floor(t / 25 + i) * .01) > .45) R(x, i * 6 + a * 2, 44 - h + b, 1, 1, '#f2c94c'); }
      const s = Math.sin(t * .5) > .2 ? 1 : 0; L(x, 21, 27, 39, 6, 3, '#1d1d1f'); L(x, 22, 27, 39, 7, 2, '#c98b4a'); R(x, 38, 3, 6, 5, '#e8e2d4'); E(x, 15, 34, 8, 7, '#e0453a'); E(x, 21, 28, 6, 5, '#e0453a'); E(x, 17, 32, 5, 4, '#f5f5f7'); R(x, 12, 34, 5, 2, '#1d1d1f'); L(x, 13, 35 + s, 39, 6, 1, '#dfe6f0');
      if (s) [[5, 22], [8, 18], [28, 38], [31, 34]].forEach(([a, b]) => R(x, a, b, 2, 2, '#ffd35a')); eq(x, t, '#e0453a');
    } },
    ocean: { f(x, t) { /* an orange car along the sea */
      bands(x, 48, 0, 22, ['#ff9e6b', '#ffb98a', '#ffd9b0']); R(x, 0, 21, 48, 13, '#2f6fb0'); for (let i = 0; i < 9; i++) R(x, (i * 7 + Math.sin(t * .08 + i) * 3 + 48) % 48, 22 + i % 5 * 2, 5, 1, '#8fc4ee'); E(x, 24, 21, 6, 6, '#fff1c4'); R(x, 0, 21, 48, 1, '#8fc4ee'); R(x, 18, 23, 12, 1, '#ffe2b0'); R(x, 20, 25, 8, 1, '#ffe2b0');
      R(x, 0, 33, 48, 15, '#4a4a55'); for (let i = -1; i < 4; i++) R(x, i * 16 + 16 - t * 2 % 16, 42, 8, 1, '#f5f5f7'); const y = t % 5 < 1 ? 1 : 0; R(x, 7, 32 + y, 34, 6, '#e2662a'); R(x, 7, 32 + y, 34, 1, '#ff9a45'); for (let i = 0; i < 5; i++) R(x, 16 - i, 27 + i + y, 14 + 2 * i, 1, '#e2662a'); R(x, 17, 28 + y, 5, 3, '#bfe0ee'); R(x, 24, 28 + y, 5, 3, '#bfe0ee'); R(x, 40, 33 + y, 2, 2, '#fff1b0'); [14, 34].forEach(a => { E(x, a, 38, 4, 4, '#1d1d1f'); E(x, a, 38, 2, 2, '#c3c8d2'); }); eq(x, t, '#ff9a45');
    } },
    rosalia: { f(x, t) { /* a red fan opening and closing under the moon */
      R(x, 0, 0, 48, 48, '#3a0a18'); E(x, 24, 20, 18, 18, '#5c1226'); const k = .78 + .22 * Math.sin(t * .12), n = 13; for (let i = 0; i < n; i++) { const g = -Math.PI / 2 + (i - 6) * .21 * k; for (let q = 0; q < 6; q++) L(x, 24, 40, 24 + Math.cos(g + q * .035 * k) * 27, 40 + Math.sin(g + q * .035 * k) * 27, 1, i % 2 ? '#e0302f' : '#b81d2c'); L(x, 24, 40, 24 + Math.cos(g) * 28, 40 + Math.sin(g) * 28, 1, '#ffd35a'); E(x, 24 + Math.cos(g) * 28, 40 + Math.sin(g) * 28, 1.5, 1.5, '#ff86b6'); }
      E(x, 24, 40, 3, 3, '#ffd35a'); for (let i = 0; i < 9; i++) { const b = (hash(i, 3) * 48 + t * .35) % 48; R(x, hash(i, 4) * 48 + Math.sin(t * .1 + i) * 2, b, 2, 1, '#ff5a5f'); } eq(x, t, '#ffd35a');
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
  const draw = (c, n) => { const d = DRAW[c.dataset.inspo], w = d.w || 48, h = d.h || 48; if (c.width !== w) { c.width = w; c.height = h; } d.f(c.getContext('2d', { willReadFrequently: true }), n); };
  all.forEach(c => draw(c, DRAW[c.dataset.inspo].still || 6));
  if (!calm) {
    const watch = new IntersectionObserver(es => es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target))); all.forEach(c => watch.observe(c));
    const busy = () => document.hidden || document.querySelector('dialog[open]'), film = all.find(c => c.dataset.inspo === 'baeza'); let start = 0;
    setInterval(() => { if (busy()) return; t++; [...seen].forEach((c, i) => { if (c !== film && (!DRAW[c.dataset.inspo].w || (i + t) % 2)) draw(c, t); }); /* the two big ones take turns */ }, 100);
    /* this one runs smoothly, on the screen's own clock, and starts from the beginning when it comes into view */
    if (film) { let going = false; const run = now => { if (!seen.has(film)) { going = false; return; } if (!busy()) draw(film, (now - start) / 100); requestAnimationFrame(run); };
      new IntersectionObserver(([e]) => { if (e.isIntersecting && !going) { going = true; seen.add(film); start = performance.now(); requestAnimationFrame(run); } }).observe(film);
      new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); BAEZA.prepare(); } }, { rootMargin: '3000px' }).observe(film); }
  }
}
