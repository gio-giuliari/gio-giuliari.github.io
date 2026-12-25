/* GIO: the scroll story. Each .film is a tall section with a sticky stage; render(p) paints it for p from 0 to 1. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, seg = (p, a, b) => clamp((p - a) / (b - a)), ease = t => t * t * (3 - 2 * t);
  const S = Sprites, G = Globe, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, hs, wide, bar = 0, tick = 0, Y = scrollY, end = 0; // bar: how much of a scene a phone's address bar covers
  const probe = document.createElement('div'); probe.id = 'probe'; document.body.append(probe);

  /* ---------- shared pieces ---------- */
  const PICS = PHOTOS.slice(0, 6).map(([file, title, where]) => { const im = new Image(); im.src = `photos/${file}.jpg`; return { im, text: `${title}, ${where}` }; }), tr = window.tr;
  /* the camera dives into the last photo, so a full-size copy replaces it once the page has loaded */
  addEventListener('load', () => { const im = new Image(), use = () => { PICS[5].im = im; $$('.eye canvas').forEach(c => { if (c.dataset.n === '5') delete c.dataset.n; }); }; im.src = 'photos/river-mouth-large.jpg'; im.decode().then(use, () => {}); });
  /* the night sky: 90 stars on three small canvases that take turns to dim. One moving element per star is too much for a phone */
  const SKIES = $$('.stars').map((e, k) => { const g = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.className = 'px'; e.append(c); return c; }), q = S.rng(5 + k); return { g, dots: Array.from({ length: 90 }, (_, i) => [q(), q(), i % 8 === 0]) }; });
  const starry = () => SKIES.forEach(({ g, dots }) => { const u = Math.max(3, hs - 2) * .5, w = Math.ceil(W / u), h = Math.ceil(H / u), xs = g.map(c => { c.width = w; c.height = h; c.style.width = w * u + 'px'; c.style.height = h * u + 'px'; return c.getContext('2d'); }); dots.forEach(([a, b, big], i) => { const x = xs[i % 3], X = Math.floor(a * w), Y = Math.floor(b * h); if (big) { x.fillStyle = '#b9c6ff'; x.fillRect(X - 1, Y, 3, 1); x.fillRect(X, Y - 1, 1, 3); } x.fillStyle = '#fff'; x.fillRect(X, Y, 1, 1); }); });
  const twinkle = () => SKIES.forEach(({ g }) => g.forEach((c, i) => { const o = calm || (tick + i * 9) % 26 < 17 ? '1' : '.2'; if (c.style.opacity !== o) c.style.opacity = o; }));
  class Head {
    constructor(el) {
      this.el = el; const tag = (t, s) => `<span class="tag" style="${s}">${t}</span>`;
      el.innerHTML = `<div class="layer l-face"><canvas class="px"></canvas><div class="eye l"><canvas class="px"></canvas></div><div class="eye r"><canvas class="px"></canvas></div>${tag('Freckles, many', 'top:68%')}</div><div class="layer l-brain"><canvas class="px"></canvas>${tag('Brain, runs on R', 'top:26%;left:80%')}</div><div class="layer l-fringe"><canvas class="px"></canvas>${tag('Fringe, windswept', 'top:41%')}</div><div class="layer l-lid"><canvas class="px"></canvas>${tag('Hair, 100% ginger', 'top:22%')}</div>`;
      this.L = {}; ['face', 'brain', 'fringe', 'lid'].forEach(n => { this.L[n] = $('.l-' + n, el); if (n !== 'face') S.draw($('canvas', this.L[n]), n); });
      this.face = $('canvas', this.L.face); this.eyes = $$('.eye', el); this.tags = $$('.tag', el);
    }
    /* keys: [p, grid x, grid y, screen x, screen y, scale] */
    camera(keys, p) {
      let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
      const t = ease(seg(p, keys[i][0], keys[i + 1][0])), [, gx, gy, sx, sy, sc] = keys[i].map((v, j) => j === 5 ? v * Math.pow(keys[i + 1][5] / v, t) : lerp(v, keys[i + 1][j], t));
      this.el.style.transform = `translate(${(sx - .5) * W - (gx - 32) * hs * sc}px, ${(sy - .5) * H - (gy - 32) * hs * sc}px) scale(${sc})`; this.sc = sc;
    }
    look(o) { S.draw(this.face, 'face', o); }
    apart(a, beat) { const shift = { lid: -32, brain: -14, fringe: 8, face: 12 }; for (const n in shift) this.L[n].style.transform = `translateY(${shift[n] * a + (n === 'brain' ? beat : 0)}%)`; }
    label(t) { const k = t && t + '/' + this.sc; if (k === this.k) return; this.k = k; this.tags.forEach(e => { e.style.setProperty('--t', t); e.style.fontSize = 17 / this.sc + 'px'; }); }
    pictures(o, n) { this.eyes.forEach(e => { e.style.opacity = Math.round(o * 4) / 4; const { im } = PICS[n], c = $('canvas', e); if (!o || !im.naturalWidth || c.dataset.n === String(n)) return; /* the sharpest 4 by 5 crop the photo has */ c.dataset.n = n; const a = Math.min(im.naturalWidth, im.naturalHeight * .8), b = a / .8; const z = Math.min(1, W * 1.4 * Math.min(3, devicePixelRatio) / a); c.width = a * z; c.height = b * z; c.getContext('2d').drawImage(im, (im.naturalWidth - a) / 2, (im.naturalHeight - b) / 2, a, b, 0, 0, c.width, c.height); }); }
  }
  class Film {
    constructor(sel, rest) { this.el = $(sel); this.stage = $('.stage', this.el); this.rest = rest; this.p = 0; this.panels = $$('.panel', this.stage).map(e => ({ e, t: e.dataset.in.split(',').map(Number) })); films.push(this); }
    size() { this.top = this.el.offsetTop; this.tall = this.el.offsetHeight; }
    span() { return this.tall - H; }
    want() { const v = clamp((Y - this.top) / this.span()); return calm ? this.rest.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a) : v; }
    near() { const y = this.top - Y; return y + this.tall > -80 && y < H + 80; }
    show() { this.panels.forEach(q => { const { e, t: [a, b, c, d] } = q, o = seg(this.p, a, b) * (1 - seg(this.p, c, d)); if (o === q.o) return; q.o = o; e.style.setProperty('--o', o); e.style.visibility = o > .02 ? 'visible' : 'hidden'; }); }
    layout() {} render() {}
  }
  const films = [], blink = () => !calm && tick % 34 > 31;
  const say = (e, t) => { if (e.textContent !== t) e.textContent = t; };

  /* ---------- 1. asleep, awake, taken apart, then up into orbit ---------- */
  {
    const f = new Film('#wake', [0, .32, .6, .78]), head = new Head($('.head', f.stage)), giant = $('.giant'), hint = $('.hint', f.stage), stars = $('.stars', f.stage);
    const SKY = ['#070b1f', '#131c42', '#3e356c', '#8466a0', '#e0858a', '#f3b48c', '#b9dcf0', '#8cc8ee'], UP = ['#8cc8ee', '#5a95cf', '#33599e', '#1c2f66', '#0f1838', '#070b1f'];
    let keys;
    /* more shirt below the head, for phones: Gio starts above the address bar, and nothing is empty when it hides */
    head.look({ eyes: 'closed' }); const more = document.createElement('canvas'), F = head.face; more.className = 'px more'; more.width = F.width; more.height = 1; more.getContext('2d').drawImage(F, 0, F.height - 1, F.width, 1, 0, 0, F.width, 1); head.L.face.append(more);
    f.layout = () => {
      const small = wide ? .72 : Math.min(.62, H * .25 / (64 * hs)), low = Math.max(1, (.5 + 32 * hs / H) * .98), x = wide ? .27 : .36, y = wide ? .6 : .39;
      keys = [[0, 32, 64, .5, low - bar / H, 1.12], [.18, 32, 64, .5, 1, 1.12], [.38, 32, 64, .5, 1, 1.12], [.52, 32, 32, x, y, small], [.88, 32, 32, x, y, small], [1, 32, 32, x, 1.7, small]];
    };
    f.render = p => {
      head.camera(keys, p); more.style.visibility = p < .3 ? 'inherit' : 'hidden';
      const up = Math.floor(seg(p, .87, .97) * 5.99); f.stage.style.background = up ? UP[up] : SKY[Math.floor(seg(p, .06, .2) * 7.99)];
      stars.style.opacity = Math.max(1 - seg(p, .05, .12), seg(p, .93, .98));
      giant.style.opacity = 1 - seg(p, .14, .18); giant.style.transform = `translateY(${-seg(p, .03, .18) * 12}vh)`; hint.style.opacity = 1 - seg(p, .008, .04);
      head.apart(ease(seg(p, .44, .56)) * (1 - ease(seg(p, .86, .93))), p > .56 && p < .86 && tick % 4 < 2 && !calm ? -1 : 0);
      head.label(seg(p, .5, .56) * (1 - seg(p, .85, .88)));
      head.look({ eyes: p < .15 || (p > .165 && p < .172) || (p > .2 && blink()) ? 'closed' : 'open', mouth: p > .15 && p < .19 ? 'o' : 'smile' });
    };
  }

  /* ---------- 2. the career globe ---------- */
  {
    const PLACES = [ // name, lat, lon, been, countries it lights up
      ['Venice', 45.44, 12.33, 1], ['Vicenza', 45.55, 11.54, 1], ['Paris', 48.71, 2.17, 1], ['Zurich', 47.37, 8.55, 1], ['Copenhagen', 55.68, 12.57, 1], ['Beijing', 39.9, 116.4, 1],
      ['Geneva', 46.2, 6.15, 1], ['Amman', 31.95, 35.93, 1], ['Uganda', .35, 32.58, 1], ['Sudan', 15.6, 32.5, 0], ['Senegal', 14.72, -17.3, 1], ['Mali', 12.65, -8, 1], ['CAR', 4.4, 18.56, 1], ['Chad', 12.13, 15.05, 0], ['Benin', 6.5, 2.6, 0],
      ['Somalia', 2.05, 45.3, 0], ['Syria', 35.9, 36.6, 0], ['Afghanistan', 34.5, 69.2, 0]
    ].map(([name, lat, lon, been]) => ({ name, lat, lon, been }));
    const at = n => PLACES.find(q => q.name === n);
    /* camera lat, lon, zoom (1 = whole globe), places labelled, countries lit now */
    const STOPS = [
      [44, 12.5, 7, ['Venice'], [10]],
      [47, 3.5, 6.5, ['Paris'], [11]],
      [38, 108, 2.1, ['Beijing'], [14]],
      [55.5, 11.5, 7, ['Copenhagen'], [13]],
      [47, 8.5, 7.5, ['Zurich'], [12]],
      [46.4, 7, 8, ['Geneva'], [12]],
      [46.2, 6.15, 3.2, [], [12]], // the milestone, see party()
      [24, 30, 2, ['Geneva', 'Amman', 'Syria', 'Somalia'], [15, 24, 23]],
      [40, 50, 1.8, ['Geneva', 'Afghanistan'], [12, 25]],
      [8.5, 30, 3.1, ['Uganda', 'Sudan'], [22, 16]],
      [14.6, -14.5, 6.5, ['Senegal'], [17]],
      [8, 6.5, 2.5, ['Senegal'], [17, 18, 19, 20, 21, 26, 27, 28, 29, 30, 31, 32, 33]], // the region, see REGION
      [10, 2, 2.7, ['Senegal', 'Mali', 'CAR', 'Chad', 'Benin'], [17, 18, 19, 20, 21]],
      [24, 32, 1, ['Geneva', 'Amman', 'Uganda', 'Sudan', 'Senegal', 'Mali', 'CAR', 'Chad', 'Benin', 'Beijing', 'Copenhagen', 'Somalia', 'Afghanistan'], []]
    ];
    const REMOTE = { 7: [['Geneva', 'Somalia'], ['Amman', 'Syria']], 8: [['Geneva', 'Afghanistan']], 9: [['Uganda', 'Sudan']] }, MILE = 6; // stop: where Gio was, and the country supported from there
    const PATH = ['Venice', 'Paris', 'Beijing', 'Copenhagen', 'Zurich', 'Geneva', 'Geneva', 'Amman', 'Geneva', 'Uganda', 'Senegal'], N = STOPS.length, REG = PATH.length, OUT = REG + 1, f = new Film('#world', STOPS.map((_, i) => (i + .5) / N));
    /* the countries Gio covers: name, where the name sits, country number. They light up when the pulse from Dakar reaches them */
    const REGION = [['Mauritania', 21.3, -9.3, 32], ['Mali', 17.8, -2, 18], ['Côte d’Ivoire', 8.6, -6.2, 31], ['Ghana', 6, -.9, 33], ['Burkina Faso', 12.4, -1.8, 26], ['Benin', 9, 2.4, 21], ['Niger', 17.2, 9.5, 27], ['Nigeria', 9.8, 8.4, 29], ['Cameroon', 5, 13, 28], ['Chad', 15, 18.8, 20], ['CAR', 6.6, 20.8, 19], ['DR Congo', -3, 23.5, 30]]
      .map(([name, lat, lon, id]) => ({ name, lat, lon, id, d: Math.hypot(lat - 14.7, (lon + 17.3) * .97) }));
    const c = $('.map', f.stage), x = c.getContext('2d'), globe = G.painter(c, () => { last = ''; }), box = $('.pins', f.stage); let A = 4; const snap = v => Math.round(v * A) / A;
    box.innerHTML = PLACES.map(q => `<span class="pin${q.been ? '' : ' work'}">${q.name}</span>`).join('') + '<b class="levelup">Level up!</b>' + REGION.map(q => `<span class="area">${q.name}</span>`).join(''); const areas = $$('.area', box), count = $('#count'), levelup = $('.levelup', box), labels = $$('.pin', box);
    f.panels.forEach((q, i) => { q.t = [(i + .16) / N, (i + .26) / N, i === N - 1 ? 1.1 : (i + .86) / N, i === N - 1 ? 1.2 : (i + .96) / N]; });
    /* joining IMPACT: Gio drops onto Geneva, plants a flag and sets off fireworks. Scrolling only brings Gio in and sends Gio off, the rest plays by the clock.
       here: 0 = above the screen, 1 = landed. since: milliseconds since landing */
    const FIRE = [[-52, -52, '#ffd35a'], [56, -56, '#ff86b6'], [-66, -12, '#7fd0ff'], [68, -16, '#ff9a45'], [6, -76, '#ffd35a']];
    const WAVE = Array.from({ length: 8 }, (_, i) => { const q = S.sprite('act', { pose: 'wave', f: i, mouth: 'smile' }), k = document.createElement('canvas'); k.width = q.width; k.height = q.height; k.getContext('2d', { willReadFrequently: true }).drawImage(q, 0, 0); return k; });
    let here = 0, since = 0, then = 0;
    const clock = u => {
      const now = performance.now(), dt = Math.min(150, now - then), off = Math.abs(u - MILE); then = now;
      if (calm) { here = off < .3 ? 1 : 0; since = 800; return; }
      if (off > .9) here = 0; else if (off < .3) here = Math.min(1, here + dt / 420); else here = Math.max(0, here - dt / 260);
      if (!here) since = 0; else if (since || here === 1) since += dt;
    };
    const party = (g, u, w, h) => {
      levelup.style.visibility = since && here === 1 ? 'visible' : 'hidden'; if (!here) return;
      const px = (a, b, s, t, col) => { x.fillStyle = col; x.fillRect(snap(a), snap(b), s, t); };
      const size = Math.min(1, w / 230), beat = Math.floor(since / 110);
      const ring = seg(since, 0, 650); if (ring > 0 && ring < 1) for (let j = 0; j < 32; j++) { const a = j * Math.PI / 16; px(g.x + Math.cos(a) * ring * 62, g.y + Math.sin(a) * ring * 24, 2, 2, '#fff'); }
      if (here > .5) FIRE.forEach(([a, b, col], n) => { const s = seg(since, 150 + n * 330, 1100 + n * 330); if (s <= 0 || s >= 1) return; const q = s < .7 ? 3 : 2; for (let j = 0; j < 12; j++) { const d = j * Math.PI / 6, r = (1 - (1 - s) * (1 - s)) * 20; [1, .55].forEach(m => px(g.x + a * size + Math.cos(d) * r * m, g.y + b * size + Math.sin(d) * r * m + s * s * 6, m === 1 ? q : 2, m === 1 ? q : 2, m === 1 ? col : '#fff')); } });
      const up = Math.round(46 * ease(seg(since, 80, 420)) * here), fx = g.x - 24, fy = g.y - up;
      if (up > 2) { px(fx - 1, fy - 1, 4, up + 2, '#070b1f'); px(fx, fy, 2, up, '#f5f5f7'); }
      if (up > 14) { const n = Math.round(20 * seg(since, 250, 600) * here), wave = j => Math.round(Math.sin(j * .5 + beat * .8) * j / 14); for (let j = 1; j <= n; j++) px(fx - j - 1, fy + wave(j) - 1, 3, 14, '#070b1f'); for (let j = 1; j <= n; j++) { px(fx - j, fy + wave(j), 1, 12, '#ffd35a'); if (j > 7 && j < 14) px(fx - j, fy + wave(j) + 3, 1, 6, '#e2662a'); } }
      const hop = Math.abs(Math.sin(seg(since, 250, 1750) * Math.PI * 3)) * 7, y = g.y - 64 - hop - (1 - here * here) * (g.y + 10);
      x.drawImage(WAVE[beat % 8], snap(g.x - 38), snap(y));
      levelup.style.transform = `translate(${Math.round(g.x * A)}px, ${Math.round((wide && H >= 500 ? g.y - 80 : g.y + (wide ? 5 : 12)) * A)}px) translateX(-50%)`;
    };
    let loaded = false, last = '', wides = []; addEventListener('lang', () => { last = ''; wides = []; });
    G.ready.then(() => { loaded = true; last = ''; }, () => box.remove());
    f.layout = () => { A = Math.max(3, Math.round(Math.sqrt(W * H / 57600))); /* about the same number of art pixels on every screen */ const w = Math.ceil(W / A), h = Math.ceil(H / A); c.art = [w, h]; c.width = w * A; c.height = h * A; c.style.width = w * A + 'px'; c.style.height = h * A + 'px'; x.setTransform(A, 0, 0, A, 0, 0); x.imageSmoothingEnabled = false; last = ''; };
    f.pos = i => (i + .5) / N;
    f.render = p => {
      if (!loaded) return;
      const u = p * N - .5, i = clamp(Math.floor(u), 0, N - 2), k = ease(seg(u - i, .3, .7)), a = STOPS[i], b = STOPS[i + 1], [w, h] = c.art;
      const unit = Math.min(w * (wide ? .52 : .9), h * (wide ? .8 : .5)) / 2, far = Math.hypot(a[0] - b[0], a[1] - b[1]), dip = Math.pow(1.15 / Math.min(a[2], b[2]), Math.sin(k * Math.PI) * clamp(far / 60));
      const intro = calm ? 1 : ease(seg(p, 0, .5 / N)), zoom = lerp(1, a[2] * Math.pow(b[2] / a[2], k) * (Math.min(a[2], b[2]) > 1.2 ? dip : 1), intro);
      const v = { cx: Math.round(w * (wide ? .66 : .5)), cy: Math.round(h * (wide ? .53 + (H < 500 ? .19 * clamp(1.4 - Math.abs(u - MILE)) : 0) : .33)), /* on a phone held sideways the globe sinks a little, to leave room for Gio */ R: unit * zoom, lat: lerp(a[0], b[0], k), lon: lerp(a[1], b[1], k) - (1 - intro) * 150 };
      clock(u);
      const near = k < .5 ? i : i + 1, key = [v.R.toFixed(1), v.lat.toFixed(2), v.lon.toFixed(2), near, w, h, Math.abs(u - REG) < .8 ? u.toFixed(3) : 0, here, since < 2600 ? since : Math.floor(since / 110)].join(); // after the fireworks only the waving goes on
      if (key === last) return; last = key;
      const been = new Set(STOPS.slice(0, near).flatMap(s => s[4])), now = new Set(STOPS[near][4]);
      if (near === N - 1) been.forEach(n => now.add(n));
      const pulse = calm ? 60 : seg(u, REG - .3, REG + .15) * 60, pop = new Set();
      if (near === REG) REGION.forEach(q => { if (pulse < q.d) now.delete(q.id); else if (pulse < q.d + 5) pop.add(q.id); });
      globe(x, v, been, now, pop);
      const dot = (q, s, col) => { x.fillStyle = col; x.fillRect(snap(q.x - s / 2), snap(q.y - s / 2), s, s); };
      const trail = (m, n, upto, plane) => { const steps = 44; let end; for (let j = 0; j <= steps * upto; j++) { const t = j / steps, q = G.project(v, lerp(m.lat, n.lat, t) + Math.sin(t * Math.PI) * Math.hypot(m.lat - n.lat, m.lon - n.lon) * .12, lerp(m.lon, n.lon, t)); if (q.front) { if (j % 2 === 0) dot(q, 1, '#fff'); end = q; } } if (plane && end) { dot(end, 7, '#070b1f'); dot(end, 5, '#fff'); } };
      if (i < PATH.length - 1 && PATH[i] !== PATH[i + 1]) trail(at(PATH[i]), at(PATH[i + 1]), k, k > .02 && k < .98);
      (REMOTE[near] || []).forEach(([m, n]) => trail(at(m), at(n), near > i ? seg(k, .5, 1) : 1 - seg(k, 0, .5)));
      if (near >= OUT) { const s = at('Senegal'), t = near > OUT || i >= OUT ? 1 : seg(k, .5, 1); ['Mali', 'CAR', 'Chad', 'Benin'].forEach(n => trail(s, at(n), t)); }
      if (near === N - 1) for (let j = 0; j < PATH.length - 1; j++) trail(at(PATH[j]), at(PATH[j + 1]), 1);
      const named = k < .12 || k > .88, show = STOPS[near][3].filter(n => wide || near < N - 1 || !['Mali', 'Chad', 'Benin', 'Somalia', 'Copenhagen'].includes(n)), sx = A, sy = A;
      PLACES.forEach((q, j) => {
        const s = G.project(v, q.lat, q.lon), on = show.includes(q.name) && s.front && s.x > 0 && s.x < w && s.y > 12 && s.y < h;
        if (s.front && (on || near === N - 1)) { dot(s, 6, '#070b1f'); dot(s, 4, '#fff'); if (!q.been) dot(s, 2, '#070b1f'); }
        labels[j].style.visibility = on && named ? 'visible' : 'hidden'; if (on && named) labels[j].style.transform = `translate(${Math.round(Math.min(snap(s.x) * sx, W - (wides[j] = wides[j] || labels[j].offsetWidth) + 4))}px, ${Math.round(snap(s.y) * sy)}px)`; // the name moves in step with its square
      });
      party(G.project(v, 46.2, 6.15), u, w, h);
      if (near === REG) {
        [0, 9, 18].forEach((lag, n) => { const r = pulse - lag; if (r > 0 && pulse < 60) for (let j = 0; j < 72; j++) { const e = j * Math.PI / 36, s = G.project(v, 14.7 + r * Math.cos(e), -17.3 + r * Math.sin(e)); if (s.front) dot(s, n ? 1 : 2, n ? '#ffd35a' : '#fff'); } });
        const n = REGION.filter(q => pulse >= q.d).length; say(count, `${n} ${tr(n === 1 ? 'country' : 'countries')}`);
      }
      REGION.forEach((q, j) => {
        const on = near === REG && Math.abs(u - REG) < .34 && pulse >= q.d; areas[j].style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
        const s = G.project(v, q.lat, q.lon), hop = Math.sin(seg(pulse, q.d, q.d + 6) * Math.PI) * 10; areas[j].style.transform = `translate(${Math.round(s.x * sx)}px, ${Math.round(s.y * sy - hop)}px) translate(-50%, -50%)`;
      });
    };
    /* country stills for the project cards, from the same map. data-land: country number, lat, lon, zoom */
    G.ready.then(() => $$('[data-land]').forEach(m => { const [id, lat, lon, R] = m.dataset.land.split(',').map(Number); m.width = 96; m.height = 72; const y = m.getContext('2d'); y.fillStyle = '#070b1f'; y.fillRect(0, 0, 96, 72); G.draw(y, { cx: 48, cy: 36, R, lat, lon }, new Set(), new Set([id])); }), () => {});
  }

  /* ---------- 3. eyes ---------- */
  {
    const f = new Film('#eyes', [.29, .39, .49, .59, .69, .79]), head = new Head($('.head', f.stage)), cap = $('#cap'); let keys;
    f.layout = () => { const z = Math.min(W * .74, H * .82) / (26 * hs); keys = [[0, 32, 32, .5, .62, .9], [.22, 32, 39, .5, .4, z], [.84, 32, 39, .5, .4, z], [.9, 41, 39, .5, .45, z], [1, 41, 39, .5, .5, Math.max(W, H * 1.2) / (6 * hs)]]; };
    f.render = p => {
      const n = Math.min(5, Math.floor(seg(p, .24, .84) * 6)); head.camera(keys, p); head.look({ eyes: p < .16 && blink() ? 'closed' : 'open' }); head.pictures(seg(p, .18, .25), n); say(cap, tr(PICS[n].text));
    };
  }

  /* ---------- 4. the rest of the body: hands, then legs ---------- */
  {
    /* times below run from 0 to T, as in the page's data-in for this section */
    const T = .93, f = new Film('#body', [.08, .2, .31, .41, .51, .63, .745, .84, .92].map(v => v / T)), head = new Head($('.head', f.stage)), c = $('.map', f.stage), x = c.getContext('2d');
    f.panels.forEach(q => { q.t = q.t.map(v => v / T); });
    let s, w, h, gy, keys;
    const R = (a, b, ww, hh, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(ww), Math.round(hh)); };
    const disc = (cx, cy, rx, ry, col) => { for (let j = -ry; j < ry; j++) { const k = Math.round(rx * Math.sqrt(1 - ((j + .5) / ry) ** 2)); R(cx - k, cy + j, 2 * k, 1, col); } };
    const peak = (cx, top, half, hh, col, snow) => { for (let j = 0; j < hh; j++) { const k = Math.round(half * j / hh); R(cx - k, top + j, 2 * k + 1, 1, snow && j < snow - (j % 3) ? '#fff' : col); } };
    const sky = cols => { const n = cols.length; cols.forEach((q, i) => R(0, Math.floor(gy * i / n), w, Math.ceil(gy / n) + 1, q)); };
    const wrap = (v, m) => ((v % m) + m) % m;
    const DAY = ['#7cc0ea', '#8cc8ee', '#a3d4f2', '#bde0f5'], cloud = off => [[.1, .12], [.55, .2], [.9, .09]].forEach(([a, b], i) => x.drawImage(S.sprite('cloud'), Math.round(wrap(a * w - off * (.2 + i * .05), w + 40) - 36), Math.round(b * h + 6)));
    const grass = (a = '#7cbf5a', b = '#5ea445') => { R(0, gy, w, h - gy, b); R(0, gy, w, 3, a); for (let i = 0; i < w / 5; i++) R(i * 5 + i % 3, gy + 3, 2, 1 + i % 3, a); };
    const gravel = off => { R(0, gy - 4, w, 26, '#c9a983'); R(0, gy - 4, w, 1, '#e3cba8'); R(0, gy + 21, w, 1, '#a5865f'); for (let i = 0; i < 70; i++) R(wrap(i * 37 - off, w + 4) - 2, gy - 2 + (i * 7) % 22, 1 + i % 2, 1, i % 3 ? '#a5865f' : '#e3cba8'); };
    const SETS = [
      () => { sky(DAY); cloud(tick * .4); disc(w * .2, gy + 14, w * .5, 26, '#8ccb6a'); grass(); },
      () => { sky(DAY); cloud(tick * .4); R(0, gy - 26, w, 26, '#2f6b45'); for (let i = 0; i < w; i += 5) R(i, gy - 26, 1, 26, '#275a3a'); R(0, gy, w, h - gy, '#c9683c'); R(0, gy + 12, w, 2, '#fff'); R(0, gy + 1, w, 1, '#e08a5c'); const n = w * .92; for (let i = n; i < w; i += 3) R(i, gy - 14, 1, 20, '#e8e8ec'); for (let j = 0; j < 20; j += 3) R(n, gy - 14 + j, w, 1, '#e8e8ec'); R(n, gy - 16, w, 2, '#fff'); R(n - 1, gy - 16, 2, 26, '#1d1d1f'); },
      () => { sky(DAY); cloud(tick * .4); R(0, gy - 20, w, 14, '#c3c8d2'); for (let i = 0; i < w / 6; i++) { R(i * 6 + 1, gy - 18, 3, 3, ['#e0453a', '#f2c94c', '#0066cc', '#fff'][i * 7 % 4]); R(i * 6 + 4, gy - 12, 3, 3, ['#fff', '#0066cc', '#e0453a'][i * 5 % 3]); } R(0, gy - 6, w, 6, '#e8e8ec'); R(0, gy, w, h - gy, '#2a8fd0'); R(0, gy, w, 2, '#d6ecfb'); for (let j = 1; j < (h - gy) / 6; j++) for (let i = -1; i < w / 22 + 1; i++) R(i * 22 + 22 - wrap(tick * .5 * (j % 2 ? 1 : -1) + j * 9, 22), gy + j * 6, 8, 1, j % 2 ? '#7cc4ee' : '#1f73ad'); const a = Math.round(w * .86); for (let i = a + 3; i < w; i += 4) R(i, gy - 28, 1, 28, '#f5f5f7'); for (let j = 4; j < 28; j += 4) R(a, gy - 28 + j, w, 1, '#f5f5f7'); R(a - 1, gy - 31, w, 5, '#1d1d1f'); R(a, gy - 30, w, 3, '#fff'); R(a - 1, gy - 31, 5, 31, '#1d1d1f'); R(a, gy - 30, 3, 30, '#fff'); },
      off => { sky(DAY); cloud(off * .3); disc(w * .75 - off * .1, gy, 46, 13, '#5a9c4a'); R(0, gy, w, h - gy, '#2a62b4'); R(0, gy, w, 2, '#d6ecfb'); for (let j = 1; j < (h - gy) / 6; j++) for (let i = -1; i < w / 22 + 1; i++) R(i * 22 + 22 - wrap(off * (1 + j * .3) + j * 9, 22), gy + j * 6, 8, 1, j % 2 ? '#5b9be0' : '#1b3f86'); for (let i = -1; i < 4; i++) { const a = i * 70 + 70 - wrap(off, 70); disc(a, gy + 9, 4, 3, i % 2 ? '#e0453a' : '#f2c94c'); } },
      off => { sky(DAY); cloud(off * .3); for (let i = -1; i < w / 60 + 2; i++) { const n = i + Math.floor(off * .12 / 60); peak(i * 60 + 60 - wrap(off * .12, 60), gy - 46 - 14 * (n & 1), 42, 48 + 14 * (n & 1), n & 1 ? '#6f8fae' : '#86a3bd', 9); } disc(w * .5, gy + 12, w * .8, 22, '#6fae5c'); grass(); for (let i = -1; i < w / 34 + 1; i++) { const a = i * 34 + 34 - wrap(off * .7, 34); peak(a, gy - 24, 7, 20, '#3f7d45'); } gravel(off); },
      off => { sky(['#5fb0e8', '#86c4ee', '#b2daf5']); cloud(off * .3); for (let i = -1; i < w / 34 + 1; i++) { const a = i * 34 + 34 - wrap(off * .15, 34), k = 24 + 11 * ((i + Math.floor(off * .15 / 34)) & 1); R(a, gy - k, 24, k, '#9db4c8'); for (let q = 3; q < k - 3; q += 5) for (let e = 3; e < 21; e += 6) R(a + e, gy - k + q, 3, 2, '#dbe8f2'); } grass(); R(0, gy - 3, w, 22, '#d0705a'); [2, 9, 16].forEach(j => R(0, gy + j, w, 1, '#f5e6df')); for (let i = -1; i < w / 46 + 1; i++) { const a = i * 46 + 46 - wrap(off, 46); R(a, gy + 26, 12, 6, i % 2 ? '#fff' : '#ffd34d'); R(a + 1, gy + 32, 1, 5, '#3b3b48'); R(a + 10, gy + 32, 1, 5, '#3b3b48'); } },
      () => { SETS[5](2300); const m = Math.round(w * gxs()[6]), y = gy - 80; [-32, 29].forEach(a => { R(m + a - 1, y, 5, 80, '#1d1d1f'); R(m + a, y, 3, 80, '#0066cc'); }); R(m - 33, y - 1, 68, 14, '#1d1d1f'); for (let i = 0; i < 22; i++) for (let j = 0; j < 4; j++) R(m - 32 + i * 3, y + j * 3, 3, 3, (i + j) % 2 ? '#fff' : '#1d1d1f'); const r = S.rng(6); for (let i = 0; i < 46; i++) R(r() * w, wrap(r() * gy + tick * (1 + r()), gy), 2, 2, ['#ffd35a', '#ff86b6', '#7fd0ff', '#ff9a45'][i % 4]); },
      () => { sky(['#131c42', '#2b2a5c', '#5c4a86', '#a0628c', '#e0858a']); const r = S.rng(3); for (let i = 0; i < 40; i++) R(r() * w, r() * gy * .5, 1, 1, '#fff'); x.drawImage(S.sprite('moon'), Math.round(w * .82), 18); disc(w * .7, gy + 14, w * .5, 26, '#3a5a4c'); grass('#5d8a52', '#3f6b45'); }
    ];
    /* p, which set, zoom, focus x and y in art pixels from Gio's feet */
    const CAM = [
      [0, 0, 1, 0, -30], [0.1, 0, 1, 0, -30], [0.14, 1, 1, 0, -30], [0.17, 1, 1.5, 9, -28], [0.2, 1, 1.5, 9, -28],
      [0.22, 1, 1, 6, -30], [0.27, 1, 1, 6, -30], [0.3, 1, 2.4, 0, -8], [0.34, 1, 2.4, 0, -8], [0.355, 1, 1, 0, -30],
      [0.38, 2, 1, 0, -30], [0.455, 2, 1, 0, -30], [0.48, 3, 1, 0, -30], [0.54, 3, 1, 0, -30], [0.57, 4, 1, 0, -30],
      [0.69, 4, 1, 0, -30], [0.72, 5, 1, 0, -30], [0.77, 5, 1, 0, -30], [0.8, 6, 1, 0, -30], [0.88, 6, 1, 0, -30],
      [0.91, 7, 1, 0, -30], [0.93, 7, 1, 0, -30],
    ];
    const POSE = ['stand', 'tennis', 'polo', 'swim', 'bike', 'run', 'wave', 'wave'], gxs = () => wide ? [.6, .54, .6, .65, .63, .6, .63, .6] : [.5, .36, .42, .5, .5, .5, .5, .5];
    f.layout = () => {
      s = Math.max(3, Math.min(Math.floor(H * .52 / 58), Math.floor(W / 84))); w = Math.ceil(W / s); h = Math.ceil(H / s); gy = Math.round(h * (wide ? .8 : .56)); c.width = w; c.height = h; c.style.width = w * s + 'px';
      const fit = 20 * s / (45 * hs), sx = (Math.round(w * gxs()[0]) + .5) * s / W, sy = (gy + 1 - 64 + 35) * s / H;
      keys = [[0, 32, 36, .5, .55, 1], [.012, 32, 36, .5, .55, 1], [.05, 32, 36, sx, sy, fit], [1, 32, 36, sx, sy, fit]];
    };
    f.render = q => {
      const p = q * T;
      let i = 0; while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++;
      const t = ease(seg(p, CAM[i][0], CAM[i + 1][0])), [, pos, zoom, fx, fy] = CAM[i].map((v, j) => lerp(v, CAM[i + 1][j], t)), n = Math.floor(pos), k = pos - n, now = Math.round(pos), xs = gxs();
      const off = p * 2600 + (calm ? 0 : tick * 2.2), gx = Math.round(w * lerp(xs[n], xs[Math.min(7, n + 1)], k)), hop = Math.round(Math.sin(k * Math.PI) * (n >= 1 && n < 6 ? 16 : 0));
      [n, n + 1].forEach((m, j) => { if (m > 7 || (j && !k)) return; x.save(); x.translate(Math.round((j - k) * w), 0); x.beginPath(); x.rect(0, 0, w, h); x.clip(); SETS[m](off); x.restore(); });
      const left = Math.round((1 - k) * w), pose = POSE[now], moving = calm ? 1 : tick;
      let fr = 0;
      if (now === 1) { /* a rally: the ball leaves the racket, crosses the net, comes back */
        const q = wrap(p * 14 + (calm ? 0 : tick * .024), 1), out = q < .5 ? q * 2 : 2 - q * 2, bx = gx + 27 + out * (w - gx), by = gy - 30 - Math.sin(out * Math.PI) * 15 + out * 8;
        fr = Math.round(2 * (q < .2 ? 3 + q * 20 : q < .55 ? 7 - (q - .2) * 20 : q > .75 ? (q - .75) * 12 : 0)) / 2; if (pos > .9 && pos < 1.1) { R(bx - 2, by - 1, 5, 3, '#2b1d1a'); R(bx - 1, by - 2, 3, 5, '#2b1d1a'); R(bx - 1, by - 1, 3, 3, '#dff24a'); }
      }
      if (now === 2) { /* wind up, throw, goal */
        const q = wrap(p * 40 + (calm ? .55 : tick * .04), 1), t = seg(q, .4, .72), a = gx + 21, b = gy - 24; fr = q < .3 ? 0 : q < .5 ? Math.round((q - .3) * 35) : q < .85 ? 7 : 5;
        if (fr > 4 && t < 1 && Math.abs(pos - 2) < .1) { const bx = lerp(a, w * .93, t), y = lerp(b, gy - 10, t) - Math.sin(t * Math.PI) * 8; disc(bx, y, 5, 5, '#2b1d1a'); disc(bx, y, 4, 4, '#f2c94c'); }
      }
      if (['run', 'bike', 'swim'].includes(pose)) fr = Math.floor(moving * (pose === 'swim' ? .7 : 1) + p * 300) % 8; if (pose === 'wave') fr = moving % 8;
      const by = gy - 64 - hop + (now === 2 || now === 3 ? Math.round(Math.sin(moving * .5)) : 0) + (pose === 'bike' ? 6 : 1);
      if (p >= .05) x.drawImage(S.sprite('act', { pose, f: pose === 'stand' ? 0 : fr, eyes: blink() ? 'closed' : 'open' }), gx - 38, by);
      else { x.save(); x.beginPath(); x.rect(0, gy + 1 - 64 + 44, w, h); x.clip(); x.drawImage(S.sprite('act', { pose: 'stand', f: 0, eyes: 'open' }), gx - 38, by); x.restore(); }
      head.el.style.visibility = p < .05 ? 'visible' : 'hidden'; if (p < .05) { /* the world shrinks together with the close-up head, so both stay joined */
        head.camera(keys, p); head.look({ eyes: 'open' }); const [, , , sx, sy, fit] = keys[2], e = ease(seg(p, .012, .05)), z = head.sc / fit;
        c.style.transform = `translate(${lerp(.5, sx, e) * W - sx * W * z}px, ${lerp(.55, sy, e) * H - sy * H * z}px) scale(${z})`; return;
      }
      const ox = (gx + fx) * s, oy = clamp((gy + fy) * s, 0, H), hold = v => clamp(v, W - W * zoom, 0), holdY = v => clamp(v, H - H * zoom, 0);
      c.style.transform = zoom > 1.001 ? `translate(${hold(W * (wide ? .62 : .5) - ox * zoom)}px, ${holdY(H * (wide ? .5 : .34) - oy * zoom)}px) scale(${zoom})` : '';
    };
  }

  /* ---------- run ---------- */
  const go = (f, p) => scrollTo({ top: f.top + p * f.span(), behavior: 'auto' });
  $$('[data-go]').forEach(a => a.addEventListener('click', e => { const [sel, p] = a.dataset.go.split(','), f = films.find(q => q.el.id === sel); if (f) { e.preventDefault(); go(f, +p); } }));
  function layout() { /* phones call this each time the address bar slides; the scenes only change when their own size does */
    if (films[0].stage.clientWidth === W && films[0].stage.clientHeight === H && probe.offsetHeight === bar) return;
    const turned = W && W !== films[0].stage.clientWidth, marks = () => [0, ...films.flatMap(f => [f.top, f.top + f.tall - H]), end], old = turned && marks(), was = Y;
    const st = films[0].stage; W = st.clientWidth; H = st.clientHeight; bar = probe.offsetHeight; wide = W >= 900 || W > H * 1.3; document.documentElement.classList.toggle('short', H <= 760); hs = Math.max(3, Math.floor(Math.min(W * .8, H * .62) / 64));
    document.documentElement.style.setProperty('--hs', hs + 'px'); document.documentElement.style.setProperty('--s', Math.max(3, hs - 2) + 'px'); starry(); films.forEach(f => f.layout());
    if (turned) { /* the phone was turned: stay at the same moment of the story, although the page now has another length */
      films.forEach(f => f.size()); end = document.documentElement.scrollHeight - innerHeight; const now = marks(); old[old.length - 1] = Math.max(old[old.length - 1], old[old.length - 2] + 1); let i = 0; while (i < old.length - 2 && was > old[i + 1]) i++;
      const to = now[i] + (now[i + 1] - now[i]) * clamp((was - old[i]) / (old[i + 1] - old[i])), jump = () => { scrollTo({ top: to, behavior: 'instant' }); Y = scrollY; films.forEach(f => { f.p = f.want(); }); }; jump(); requestAnimationFrame(jump);
    }
  }
  let last = 0, wait = 0, hidden = false;
  addEventListener('room', e => { hidden = !!e.detail; document.documentElement.classList.toggle('away', hidden); }); // the story rests while a room covers it
  function frame(now) {
    if (now - last < 10) { requestAnimationFrame(frame); return; } // 120 Hz screens: 60 pictures a second are plenty
    const dt = Math.min(50, now - last); last = now; if (hidden) { requestAnimationFrame(frame); return; }
    if ((wait += dt) > 100) { wait = 0; if (!calm) { tick++; twinkle(); } }
    Y = scrollY; // read once, before anything is drawn
    films.forEach(f => { const v = f.want(), d = v - f.p; if (!f.near()) { f.p = v; return; } f.p = calm || Math.abs(d) < .0002 ? v : f.p + d * (1 - Math.exp(-dt / 110)); f.show(); f.render(f.p); });
    requestAnimationFrame(frame);
  }
  addEventListener('resize', layout); layout(); films.forEach(f => { f.size(); f.p = f.want(); });
  /* where the scenes sit on the page is measured only when the page changes size, not for every picture */
  const sized = new ResizeObserver(() => { if (films[0].stage.clientWidth !== W) return; films.forEach(f => f.size()); end = document.documentElement.scrollHeight - innerHeight; }); sized.observe(document.body); films.forEach(f => sized.observe(f.el));
  const rest = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting))); $$('.film').forEach(e => rest.observe(e));  requestAnimationFrame(frame);
}