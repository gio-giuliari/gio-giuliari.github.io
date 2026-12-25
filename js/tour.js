/* The globe at the top of the gallery. It spins in, then visits each place, and that place's photos pop up around it.
   Places are matched to photos by the country in photos.js. To add one, add a line to SPOTS. */
{
  const $ = s => document.querySelector(s), G = Globe, tr = window.tr, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = $('#tour'), c = $('#tour-map'), x = c.getContext('2d'), globe = G.painter(c, () => { still = ''; if (from && open) paint(); }), ring = $('#tour-ring'), title = $('#tour-place'), play = $('#tour-play');
  /* in travelling order: country as in photos.js, latitude, longitude */
  const SPOTS = [
    ['Cape Verde', 17.1, -25.1], ['Senegal', 14.7, -17.4], ['Lanzarote, Spain', 29, -13.6], ['Portugal', 37.1, -8.7], ['France', 48.8, 2.4], ['Switzerland', 46.5, 7.5], ['Slovenia', 46.4, 14.1],
    ['Italy', 40.7, 13.9], ['Greece', 38, 22.4], ['Egypt', 30, 31.1], ['Jordan', 31.3, 35.6], ['Uganda', .4, 32.6], ['Central African Republic', 4.4, 18.6], ['South Africa', -33.9, 18.4]
  ].map(([name, lat, lon]) => ({ name, lat, lon, pics: PHOTOS.filter(q => q[2] === name), seen: 0 })).filter(q => q.pics.length);
  /* where the photos sit around the globe, in percent of the stage */
  const WIDE = [[22, 19], [78, 81], [90, 50], [10, 50], [78, 19], [22, 81]], SMALL = [[16, 13], [84, 87], [84, 13], [16, 87]];
  const SPIN = 1900, MOVE = 1000, STAY = 4200, clamp = v => Math.min(1, Math.max(0, v)), ease = t => t * t * (3 - 2 * t);
  const NONE = new Set(), snap = v => Math.round(v * A) / A;
  let W = 0, H = 0, A = 4, at = 0, from, clock = 0, span = SPIN, shown = false, auto = !calm, open = false, near = true, loaded = false, last = 0, drawn = 0, raf = 0, slots = [], wide = null, gone = null, still = '';

  const view = q => ({ lat: q.lat * .6, lon: q.lon });
  const words = () => {
    const q = SPOTS[at], n = q.pics.length; title.innerHTML = '<b></b><span></span>'; title.firstChild.textContent = tr(q.name); title.lastChild.textContent = `${n} ${tr(n === 1 ? 'photo' : 'photos')}`;
    play.textContent = auto ? 'II' : '▶'; play.setAttribute('aria-label', tr(auto ? 'Pause the globe' : 'Play the globe')); title.setAttribute('aria-live', auto ? 'off' : 'polite');
    ring.querySelectorAll('button').forEach(b => b.setAttribute('aria-label', `${tr('See in the gallery:')} ${tr(b.dataset.title)}`));
  };
  const small = file => `photos/small/${file}.jpg`;
  const hide = () => { shown = false; ring.querySelectorAll('button').forEach(b => { b.classList.remove('on'); b.disabled = true; }); };
  const show = () => {
    shown = true; const q = SPOTS[at], n = Math.min(slots.length, q.pics.length);
    /* a place with many photos shows different ones on each visit */
    ring.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const [file, name] = q.pics[(q.seen + i) % q.pics.length], b = document.createElement('button'), im = new Image(); b.type = 'button'; b.dataset.file = file; b.dataset.title = name;
      b.style.cssText = `left:${slots[i][0]}%;top:${slots[i][1]}%`; im.alt = ''; im.src = small(file); b.append(im);
      /* a photo pops up once it is ready to be seen, never as an empty frame */
      const pop = () => { if (!b.disabled && b.isConnected) { b.classList.add('on'); b.since = clock; } };
      Promise.all([im.decode().catch(() => {}), new Promise(z => setTimeout(z, 30 + i * 110))]).then(pop); return b;
    }));
    q.seen += n; words();
    const next = SPOTS[(at + 1) % SPOTS.length]; for (let i = 0; i < Math.min(slots.length, next.pics.length); i++) new Image().src = small(next.pics[(next.seen + i) % next.pics.length][0]);
  };
  /* the globe grows while it spins in; moving on early lets it finish growing */
  const size = () => { const k = from.size ?? 1; return span && k < 1 ? k + (1 - k) * ease(clamp(clock / span * 1.25)) : 1; };
  const travel = i => { gone = shown ? { spot: SPOTS[at], n: ring.children.length } : null; from = { ...now(), size: size() }; at = (i + SPOTS.length) % SPOTS.length; clock = 0; span = calm ? 0 : MOVE; hide(); words(); };
  const now = () => { const to = view(SPOTS[at]), k = span ? ease(clamp(clock / span)) : 1, turn = ((to.lon - from.lon + 540) % 360 + 360) % 360 - 180, d = from.spin ? to.lon - from.lon : turn; return { lat: from.lat + (to.lat - from.lat) * k, lon: from.lon + d * k }; };
  const start = () => { at = 0; gone = null; still = ''; const v = view(SPOTS[0]); from = { lat: 25, lon: v.lon - 560, spin: true, size: 0 }; clock = 0; span = calm ? 0 : SPIN; auto = !calm; hide(); words(); };

  function layout() {
    W = box.clientWidth; H = box.clientHeight; if (!W) return; const was = wide; wide = W >= 700; slots = wide ? WIDE : SMALL; A = wide ? 4 : 3;
    const w = Math.ceil(W / A), h = Math.ceil(H / A);
    /* phones report a new size each time the address bar slides: keep the photos, and redraw only if the globe's own box changed */
    if (!c.art || c.art[0] !== w || c.art[1] !== h) { c.art = [w, h]; c.width = w * A; c.height = h * A; x.setTransform(A, 0, 0, A, 0, 0); still = ''; c.style.width = w * A + 'px'; c.style.height = h * A + 'px'; }
    if (shown && was !== wide) show(); if (loaded && from) paint();
  }
  function paint() {
    const [w, h] = c.art, grow = size(), v = { ...now(), cx: Math.round(w / 2), cy: Math.round(h / 2), R: Math.max(2, Math.min(h * .4, w * (W >= 700 ? .23 : .36)) * grow) };
    /* once the globe and its lines have settled there is nothing to redraw, so nothing can flicker */
    const reach = [...ring.children].map(b => !shown || !b.classList.contains('on') ? 0 : calm ? 1 : clamp((clock - b.since) / 420)), back = !shown && gone && !calm ? 1 - clamp(clock / 280) : 0;
    const key = [v.lat, v.lon, v.R, at, grow, shown, back, ...reach].join(); if (key === still) return; still = key;
    globe(x, v, NONE, NONE);
    const dot = (a, b, s, col) => { x.fillStyle = col; x.fillRect(snap(a - s / 2), snap(b - s / 2), s, s); };
    if (grow < 1) return;
    const q = SPOTS[at], s = G.project(v, q.lat, q.lon);
    const line = (o, [px, py], k) => { const a = snap(o.x), b = snap(o.y), ex = Math.round(px / 100 * w), ey = Math.round(py / 100 * h), n = Math.floor(Math.hypot(ex - a, ey - b) / 4); for (let j = 2; j < n * k; j++) dot(a + (ex - a) * j / n, b + (ey - b) * j / n, 1, '#fff'); };
    if (shown) reach.forEach((k, i) => { if (k && slots[i]) line(s, slots[i], k); });
    if (back) { const o = G.project(v, gone.spot.lat, gone.spot.lon); if (o.front) slots.slice(0, gone.n).forEach(q => line(o, q, back)); }
    SPOTS.forEach(o => { const e = G.project(v, o.lat, o.lon); if (e.front && o !== q) { dot(e.x, e.y, 4, '#070b1f'); dot(e.x, e.y, 2, '#fff'); } });
    if (s.front) { dot(s.x, s.y, 8, '#070b1f'); dot(s.x, s.y, 6, '#fff'); dot(s.x, s.y, 4, '#ff9a45'); }
  }
  function frame(t) {
    raf = 0; if (!open || !near || !loaded) return; raf = requestAnimationFrame(frame);
    clock += Math.min(120, t - last); last = t; if (t - drawn < 10) return; drawn = t;
    if (!shown && clock >= span) { from = { ...view(SPOTS[at]) }; show(); }
    if (auto && shown && clock > span + STAY) travel(at + 1);
    paint();
  }
  const run = () => { if (!raf && open && near && loaded) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  $('#tour-prev').addEventListener('click', () => { auto = false; travel(at - 1); });
  $('#tour-next').addEventListener('click', () => { auto = false; travel(at + 1); });
  play.addEventListener('click', () => { auto = !auto; if (auto && shown) clock = span + STAY; words(); });
  c.addEventListener('click', e => { /* a pin on the globe */
    const r = c.getBoundingClientRect(), v = { ...now(), cx: Math.round(c.art[0] / 2), cy: Math.round(c.art[1] / 2), R: Math.min(c.art[1] * .4, c.art[0] * (W >= 700 ? .23 : .36)) };
    const [d, i] = SPOTS.map((q, j) => { const s = G.project(v, q.lat, q.lon); return [s.front ? Math.hypot(s.x * A - (e.clientX - r.left), s.y * A - (e.clientY - r.top)) : 1e9, j]; }).sort((a, b) => a[0] - b[0])[0];
    if (d < 32) { auto = false; travel(i); }
  });
  ring.addEventListener('click', e => { /* down to the same photo in the gallery */
    const b = e.target.closest('button'); if (!b) return; auto = false; words();
    const f = [...document.querySelectorAll('.wall figure')].find(o => o.innerHTML.includes(`photos/${b.dataset.file}.jpg`)); if (!f) return;
    f.tabIndex = -1; f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  });
  addEventListener('lang', words);
  addEventListener('resize', () => { if (open) layout(); });
  addEventListener('room', e => { open = e.detail === 'gallery'; if (!open) return; start(); layout(); run(); });
  new IntersectionObserver(([e]) => { near = e.isIntersecting; run(); }).observe(box);
  G.ready.then(() => { loaded = true; run(); }, () => { $('.tour').remove(); });
}
