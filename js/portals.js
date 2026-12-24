/* Pictures, swirling doors, and the rooms behind them.
   A room opens when the URL hash is #lab, #gallery or #poems, so each can be linked to. #lab-cash opens the lab at that project. */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const S = window.Sprites;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let live = false; // block wipes switch on once GSAP has loaded

  /* ---------- photos, listed in photos.js ---------- */
  const figure = ([file, title, where, kind, w, h, video], cls = '') => `<figure class="${cls}" data-kind="${kind}">${video ? `<video src="photos/${file}.${video}" poster="photos/${file}.jpg" width="${w}" height="${h}" controls playsinline preload="none" aria-label="${where ? `${title}, ${where}` : title}"></video>` : `<img src="photos/${file}.jpg" width="${w}" height="${h}" loading="lazy" alt="${where ? `${title}, ${where}` : title}">`}<figcaption><b>${title}</b>${where ? `<span>${where}</span>` : ''}</figcaption></figure>`;
  /* a row that scrolls sideways, with two buttons and the arrow keys */
  const sideways = (row, item, prev, next) => {
    const move = d => row.scrollBy({ left: d * ($(item, row).offsetWidth + 20), behavior: calm ? 'auto' : 'smooth' });
    $(prev).addEventListener('click', () => move(-1)); $(next).addEventListener('click', () => move(1));
    row.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); move(d); } });
  };
  const sign = (row, s) => { const look = () => $(s).classList.toggle('end', row.scrollLeft + row.clientWidth > row.scrollWidth - 40); row.addEventListener('scroll', look, { passive: true }); return look; };
  const cards = $('#cards'); sideways(cards, '.card', '#cards-prev', '#cards-next'); sign(cards, '#swipe');
  const shots = $('#shots');
  if (shots) shots.innerHTML = PHOTOS.map(q => figure(q, 'shot')).join('');
  $('.wall').innerHTML = PHOTOS.map(q => figure(q)).join('');
  $$('canvas[data-scene]').forEach(c => S.draw(c, 'scene', { type: c.dataset.scene, seed: +c.dataset.seed }));

  if (shots) {
  sideways(shots, '.shot:not([hidden])', '#prev', '#next'); const look = sign(shots, '#swipe-shots');
  $$('.chips button').forEach(b => b.addEventListener('click', () => {
    $$('.chips button').forEach(o => o.setAttribute('aria-pressed', o === b));
    $$('.shot', shots).forEach(f => { f.hidden = b.dataset.f !== 'all' && f.dataset.kind !== b.dataset.f; });
    shots.scrollTo({ left: 0 }); look();
  }));
  }

  Lang.start(); // every text is on the page now

  /* ---------- doors ---------- */
  const doors = $$('.door'), seen = new Set();
  let phase = 0;
  doors.forEach(c => S.paint(c, S.door(0, c.dataset.tone)));
  if (!calm) {
    const watch = new IntersectionObserver(es => es.forEach(e => seen[e.isIntersecting ? 'add' : 'delete'](e.target)));
    doors.forEach(c => watch.observe(c));
    setInterval(() => { phase += .25; seen.forEach(c => S.paint(c, S.door(phase, c.dataset.tone))); }, 110);
  }

  /* ---------- rooms ---------- */
  const ROOMS = ['lab', 'gallery', 'poems'], page = $('#wipe');
  const hash = () => location.hash.slice(1), room = h => { const id = h.split('-')[0]; return ROOMS.includes(id) ? id : null; };
  /* scroll the open room to the project named in the hash, or to its top */
  const aim = d => { const box = $('.room-scroll', d), to = document.getElementById(hash()); box.scrollTop = to && box.contains(to) ? to.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - $('.room-bar', d).offsetHeight : 0; };
  let open = null, busy = false;

  function wipe(el, color, cover) {
    const cols = Math.ceil(innerWidth / 80), rows = Math.ceil(innerHeight / 80);
    el.style.cssText = `--wc:${color};grid-template:repeat(${rows},1fr)/repeat(${cols},1fr)`;
    el.innerHTML = '<i></i>'.repeat(cols * rows);
    return new Promise(done => { setTimeout(done, 1200); /* never wait for a stalled animation */ gsap.fromTo(el.children, { scale: cover ? 0 : 1.03 }, { scale: cover ? 1.03 : 0, duration: .16, ease: 'steps(4)', stagger: { amount: .34, from: 'random' }, onComplete: done }); });
  }
  async function enter(id) {
    const d = $('#room-' + id), inner = $('.wipe', d), color = d.dataset.wipe;
    if (live) await wipe(page, color, true);
    d.showModal(); aim(d); open = id; dispatchEvent(new CustomEvent('room', { detail: id })); // tour.js spins its globe
    if (live) { const w = wipe(inner, color, false); page.innerHTML = ''; await w; inner.innerHTML = ''; }
  }
  async function leave() {
    const d = $('#room-' + open), inner = $('.wipe', d), color = d.dataset.wipe;
    if (live) await wipe(inner, color, true);
    $$('video', d).forEach(v => v.pause()); d.close(); open = null; dispatchEvent(new CustomEvent('room', { detail: null }));
    if (live) { const w = wipe(page, color, false); inner.innerHTML = ''; await w; page.innerHTML = ''; }
  }
  /* bring what is on screen in line with the hash; loops if it changed mid-transition */
  async function sync() {
    if (busy) return;
    busy = true;
    try {
      for (let want; (want = room(hash())) !== open;) { if (open) await leave(); else await enter(want); }
      if (open) aim($('#room-' + open)); // the hash may have moved on during the transition
    } finally { busy = false; }
  }
  const change = () => { if (open && !busy && room(hash()) === open) aim($('#room-' + open)); else sync(); };
  function close() {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = 'contact'; }
    sync();
  }
  addEventListener('hashchange', change);
  $$('.room').forEach(d => {
    d.addEventListener('cancel', e => { e.preventDefault(); close(); });
    $('.close', d).addEventListener('click', close);
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && room(a.hash.slice(1)) && a.hash === location.hash) { e.preventDefault(); sync(); }
  });
  addEventListener('DOMContentLoaded', () => { live = !calm && !!window.gsap; sync(); });
}
