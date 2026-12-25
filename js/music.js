/* The music of the site: an original song, played live by the browser, so there is no sound file to download.
   One beat, one key and one small melody run through the whole page. Each section plays them in the general style of one of Gio's
   favourite artists, and the sections blend into each other. Nothing is copied from their songs. It only starts when the button in the top bar is pressed. */
{
  const $ = q => document.querySelector(q), btn = $('#sound'), hz = n => 440 * Math.pow(2, (n - 69) / 12), seg = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));

  /* ---------- instruments ---------- */
  const memo = new WeakMap(), keep = (a, id, make) => { let m = memo.get(a); if (!m) memo.set(a, m = {}); return m[id] || (m[id] = make()); };
  const env = (a, out, t, vol, atk, len) => { const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0006, t + Math.max(len, atk + .02)); g.connect(out); return g; };
  const osc = (a, to, type, f, t, end, cents = 0) => { const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = cents; o.connect(to); o.start(t); o.stop(end); return o; };
  const filt = (a, to, type, f, q = .7) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  /* a plucked string, worked out sample by sample: a burst of noise going round and losing its brightness (Karplus and Strong) */
  const STRING = { nylon: [.32, .4965, 1.6, 0], steel: [.75, .4985, 2.8, 0], clean: [.6, .4962, 1.2, 0], electric: [.9, .4982, 1.1, 5], muted: [.5, .475, .3, 1.5] };
  const string = (a, kind, n) => keep(a, kind + n, () => {
    const [bright, loss, secs, drive] = STRING[kind], sr = a.sampleRate, N = Math.round(sr / hz(n) - .5), L = Math.floor(sr * secs), b = a.createBuffer(1, L, sr), d = b.getChannelData(0), ring = new Float32Array(N); let y = 0, top = 0;
    for (let i = 0; i < N; i++) { y += (Math.random() * 2 - 1 - y) * bright; ring[i] = y; } const src = ring.slice(), pos = Math.max(1, Math.round(N * .18)); for (let i = 0; i < N; i++) ring[i] = src[i] - src[(i + pos) % N];
    for (let i = 0, p = 0; i < L; i++) { const q = p + 1 === N ? 0 : p + 1, v = ring[p]; ring[p] = (v + ring[q]) * loss; p = q; d[i] = v; } let mean = 0; for (const v of d) mean += v / L;
    for (let i = 0; i < L; i++) { let v = d[i] - mean; if (drive) v = Math.tanh(v * drive); d[i] = v; top = Math.max(top, Math.abs(v)); } const tail = Math.floor(sr * .04); for (let i = 0; i < L; i++) d[i] *= Math.min(1, (L - i) / tail) / top;
    b.rate = hz(n) * (N + .5) / sr; return b;
  });
  const pluck = kind => (a, o, n, t, len, v) => { const s = a.createBufferSource(), g = a.createGain(), b = string(a, kind, n); s.buffer = b; s.playbackRate.value = b.rate; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + len); g.gain.setTargetAtTime(0, t + len, .06); s.connect(g).connect(o); s.start(t); s.stop(t + len + .4); };
  const noise = a => keep(a, 'noise', () => { const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; });
  const burst = (a, o, t, type, f, q, len, vol) => { const s = a.createBufferSource(), e = env(a, o, t, vol, .001, len); s.buffer = noise(a); s.connect(filt(a, e, type, f, q)); s.start(t, Math.random() * .5); s.stop(t + len + .02); };
  const PLAY = {
    nylon: pluck('nylon'), steel: pluck('steel'), clean: pluck('clean'), electric: pluck('electric'), muted: pluck('muted'),
    /* a sung "ooh": two rough waves through the shape of a mouth, with a little vibrato */
    voice: (a, o, n, t, len, v) => { const e = env(a, o, t, v, Math.min(.35, len * .3), len * 1.25), end = t + len * 1.25 + .05, A = filt(a, e, 'bandpass', 480, 2.5), B = filt(a, e, 'bandpass', 1050, 5), l = a.createOscillator(), d = a.createGain(); l.frequency.value = 5.1; d.gain.value = 9; l.connect(d); l.start(t); l.stop(end); [-9, 8].forEach(c => { const w = osc(a, A, 'sawtooth', hz(n), t, end, c); w.connect(B); d.connect(w.detune); }); },
    /* electric piano: one sine wave shaking another */
    rhodes: (a, o, n, t, len, v) => { const f = hz(n), e = env(a, o, t, v, .004, len * 1.3), end = t + len * 1.3 + .05, w = osc(a, e, 'sine', f, t, end), m = env(a, w.frequency, t, f * 1.3, .003, len * .6), k = env(a, w.frequency, t, f * .9, .001, .09); osc(a, m, 'sine', f, t, end); osc(a, k, 'sine', f * 7, t, t + .15); },
    box: (a, o, n, t, len, v) => { const f = hz(n); osc(a, env(a, o, t, v, .002, 1.8), 'sine', f, t, t + 1.9); osc(a, env(a, o, t, v * .35, .001, .5), 'sine', f * 3.01, t, t + .6); osc(a, env(a, o, t, v * .15, .001, .12), 'sine', f * 6.2, t, t + .2); },
    marimba: (a, o, n, t, len, v) => { const f = hz(n); osc(a, env(a, o, t, v, .002, .38), 'sine', f, t, t + .45); osc(a, env(a, o, t, v * .4, .001, .07), 'sine', f * 3.93, t, t + .1); },
    saws: (a, o, n, t, len, v) => { const F = filt(a, env(a, o, t, v, .02, len * 1.15), 'lowpass', 2600), end = t + len * 1.15 + .05; [-11, 11].forEach(c => osc(a, F, 'sawtooth', hz(n), t, end, c)); },
    synth: (a, o, n, t, len, v) => { const F = filt(a, env(a, o, t, v, .012, len + .12), 'lowpass', 3400, 2), end = t + len + .2; osc(a, F, 'sawtooth', hz(n), t, end, -6); osc(a, F, 'square', hz(n), t, end, 6); },
    arp: (a, o, n, t, len, v) => { const F = filt(a, env(a, o, t, v, .003, .16), 'lowpass', 900, 6); F.frequency.setValueAtTime(3800, t); F.frequency.exponentialRampToValueAtTime(500, t + .15); osc(a, F, 'sawtooth', hz(n), t, t + .2); },
    bass: (a, o, n, t, len, v) => { const F = filt(a, env(a, o, t, v, .006, len + .05), 'lowpass', 520, 1.5), end = t + len + .1; osc(a, F, 'sawtooth', hz(n), t, end); osc(a, F, 'sine', hz(n), t, end); },
    sub: (a, o, n, t, len, v) => { const e = env(a, o, t, v, .005, len + .15), end = t + len + .2, w = osc(a, e, 'sine', hz(n), t, end); w.frequency.setValueAtTime(hz(n) * 2.2, t); w.frequency.exponentialRampToValueAtTime(hz(n), t + .06); osc(a, env(a, o, t, v * .16, .005, len * .7), 'triangle', hz(n) * 2, t, end); },
  };
  const HIT = {
    kick: (a, o, t, v) => { const w = osc(a, env(a, o, t, v, .001, .26), 'sine', 50, t, t + .3); w.frequency.setValueAtTime(170, t); w.frequency.exponentialRampToValueAtTime(48, t + .09); burst(a, o, t, 'highpass', 2500, .7, .012, v * .25); },
    snare: (a, o, t, v) => { burst(a, o, t, 'bandpass', 2300, .6, .17, v * .8); osc(a, env(a, o, t, v * .5, .001, .1), 'triangle', 195, t, t + .15); },
    rim: (a, o, t, v) => { burst(a, o, t, 'bandpass', 1750, 6, .05, v * 1.6); osc(a, env(a, o, t, v * .3, .001, .03), 'square', 820, t, t + .05); },
    hat: (a, o, t, v) => burst(a, o, t, 'highpass', 7500, .7, .045, v), shaker: (a, o, t, v) => burst(a, o, t, 'bandpass', 5200, 1.2, .07, v),
    clap: (a, o, t, v) => [0, .009, .019].forEach((d, i) => burst(a, o, t + d, 'bandpass', 1250 + 260 * Math.random(), 1.4, i === 2 ? .1 : .012, v)),
    tom: (a, o, t, v) => { const w = osc(a, env(a, o, t, v, .001, .2), 'sine', 150, t, t + .25); w.frequency.setValueAtTime(260, t); w.frequency.exponentialRampToValueAtTime(140, t + .1); },
  };

  /* ---------- the song: one beat, one key and one melody for the whole page ----------
     Each section plays it with its own instruments, chords, drums and speed. write(s, p, c) says what is heard at sixteenth s of a bar:
     p(instrument, note, sixteenths, loudness, delay), c.root(lo) and c.up(lo, how many) are notes of the chord, c.lead(f) is the shared melody */
  const CHORD = { C: [0, 4, 7, 11], G: [7, 11, 2, 5], Am: [9, 0, 4, 7], F: [5, 9, 0, 4], Em: [4, 7, 11, 2], Dm: [2, 5, 9, 0], E: [4, 8, 11, 2] };
  const TUNE = [[[0, 2, 3], [4, 1, 2], [6, 0, 4], [11, 1, 2], [14, 2, 4]], [[3, 3, 4], [8, 1, 7]], [[0, 2, 3], [4, 1, 2], [6, 0, 4], [11, 3, 2], [14, 4, 4]], [[4, 1, 3], [8, 0, 8]]], on = (pattern, s) => pattern[s] === 'x';
  const PIECES = {
    /* waking up and poems, after Bon Iver: a steel guitar in a big cold room, voices arriving one by one */
    cabin: { bpm: 80, chords: ['C', 'G', 'Am', 'F'], room: .5, gain: .95, write(s, p, c) {
      const n = [c.root(41), ...c.up(52, 5)], i = { 0: 0, 2: 3, 4: 2, 6: 4, 8: 1, 10: 5, 12: 2, 14: 3 }[s]; if (i !== undefined) p('steel', n[i], 9, i < 2 ? .3 : .2);
      if (s === 0 && c.k > .05) c.up(57, 3).forEach((m, j) => p('voice', m, 16, .1 * seg(c.k, .05, .35), j * .05)); if (s === 0 && c.k > .55) c.up(72, 2).forEach(m => p('voice', m, 16, .035)); if (c.k > .2) c.lead((m, l) => p('voice', m, l, .2)); if (c.k > .7 && s === 10) p('tom', 0, 1, .25);
    } },
    /* career, after The Strokes: two dry electric guitars locked together, drums in double time */
    road: { bpm: 88, chords: ['C', 'Em', 'F', 'G'], room: .05, gain: .6, write(s, p, c) {
      const h = s % 8, g = c.up(55, 3); g.forEach((n, j) => p('electric', n, .9, h ? .085 : .125, j * .004)); p('bass', c.root(33), .9, .3); if (!c.lead((m, l) => { p('electric', m, l, .22); p('electric', m + 12, l, .08); })) p('electric', c.up(64, 5)[[4, 3, 2, 4, 3, 2, 1, 2][h]], 1, .13);
      p('hat', 0, 1, s % 2 ? .08 : .14); if (h === 0 || h === 3 || h === 5) p('kick', 0, 1, .55); if (s % 4 === 2) p('snare', 0, 1, .34);
    } },
    /* the reading parts: the same band, alone in the rehearsal room, muted strings and a shaker */
    desk: { bpm: 86, chords: ['C', 'Em', 'F', 'G'], room: .18, gain: .9, write(s, p, c) {
      const g = c.up(60, 3), i = '0.1.2.10.1.2.0.1'[s]; if (i !== '.') p('muted', g[+i], 2, .3); if (s === 0) c.up(50, 4).forEach((n, j) => p('clean', n, 14, .1, j * .03)); if (s === 0 || s === 7 || s === 10) p('bass', c.root(33), 2.5, .22); c.lead((m, l) => p('clean', m, l * 1.5, .17)); if (s % 2 === 0) p('shaker', 0, 1, s % 4 === 2 ? .08 : .04);
    } },
    /* gallery, after Frank Ocean: wide electric piano chords over warm strings, a round bass, a slow heavy beat and a guitar that answers */
    sea: { bpm: 82, chords: ['F', 'Em', 'Dm', 'C'], room: .32, gain: 1.05, write(s, p, c) {
      const late = s % 2 ? .025 : 0, n = c.up(57, 4, 1); if (s === 0 || s === 6 || s === 10) n.forEach((m, j) => p('rhodes', m, s ? 4 : 6, s === 6 ? .09 : .14, j * .014)); if (s === 0) c.up(64, 3, 1).forEach(m => p('saws', m, 16, .03));
      if (s === 0 || s === 7 || s === 10) { p('bass', c.root(33), s ? 2.5 : 6, .27, late); p('sub', c.root(33), s ? 2.5 : 6, .13, late); } if (s === 0 || s === 7 || s === 10) p('kick', 0, 1, s ? .36 : .46, late); if (s === 4 || s === 12) { p('snare', 0, 1, .34, .01); p('clap', 0, 1, .16, .014); } if (s % 2 === 0 || s === 15) p('hat', 0, 1, s % 4 ? .1 : .06, late);
      if (!c.lead((m, l) => { p('voice', m, l, .34, .01); p('rhodes', m + 12, l, .09); })) { const i = '..4.3.2...4.5.3.'[s]; if (i !== '.') p('clean', c.up(64, 6, 1)[+i], 5, .26); }
      if (c.bar % 4 === 3 && s > 12) p('tom', 0, 1, .26);
    } },
    /* inspo, after Rosalia: a nylon guitar, handclaps answering each other, a very low drum, the flamenco way down to E */
    fan: { bpm: 92, chords: ['Am', 'G', 'F', 'E'], room: .2, gain: .8, write(s, p, c) {
      const all = [c.root(40), ...c.up(50, 4)], strum = (v, d) => all.forEach((n, j) => p('nylon', n, 5, v, j * d)); p('clap', 0, 1, on('x..x..x...x.x...', s) ? .3 : s % 2 ? .05 : .08); if (s === 14) p('clap', 0, 1, .12, .07);
      if (s === 0) { strum(.26, .012); p('sub', c.root(33), 8, .5); } if (s === 6 || s === 10) strum(.15, .008); if (c.bar % 4 === 3 && s > 11) [0, .055].forEach(d => all.slice(2).forEach((n, j) => p('nylon', n, 1, .13, d + j * .006))); if (s === 11) p('tom', 0, 1, .28);
      if (!c.lead((m, l) => { p('nylon', m, l + 2, .42); p('nylon', m, 1, .2, .06); })) { const u = c.up(64, 3), i = '..0121.0.12.1.0.'[s]; if (i !== '.') p('nylon', u[+i], 2, .3); }
    } },
    /* I vibe to, after faccianuvola: bright dance synths that breathe with the kick */
    cloud: { bpm: 108, chords: ['F', 'G', 'Em', 'Am'], room: .22, gain: .85, pump: 1, write(s, p, c) {
      if (s === 0) c.up(59, 4).forEach(n => p('saws', n, 16, .05)); p('arp', c.up(72, 4)[[0, 2, 1, 3, 2, 1, 3, 0][s % 8]], 1, .17); if (s % 4 === 2) p('bass', c.root(33), 1.8, .34); if (s % 4 === 0) p('kick', 0, 1, .42); if (s % 4 === 2) p('hat', 0, 1, .15); if (s === 4 || s === 12) p('clap', 0, 1, .2); c.lead((m, l) => p('synth', m + 12, l, .12));
    } },
    /* sport, after Bad Bunny: a reggaeton beat, a bass you feel more than hear, a marimba */
    beach: { bpm: 94, chords: ['Am', 'F', 'C', 'G'], room: .1, gain: .68, write(s, p, c) {
      const r = [0, 3, 6, 8, 11, 14].indexOf(s); if (s % 4 === 0) p('kick', 0, 1, .6); if (on('...x..x....x..x.', s)) p('snare', 0, 1, s % 8 === 3 ? .4 : .3); if (s === 0 || s === 6 || s === 8) p('sub', c.root(29), s === 8 ? 6 : 2, .45); p('shaker', 0, 1, s % 2 ? .03 : .06); if (r >= 0) { const n = c.up(60, 3)[[0, 1, 2, 1, 2, 0][r]]; p('marimba', n, 2, .32); if (c.k > .3) p('marimba', n + 12, 2, .16); } c.lead((m, l) => p('synth', m, l * .8, .11)); if (c.bar % 4 === 3 && s > 11) p('tom', 0, 1, .2);
    } },
    /* bedtime: the melody on a music box that is running down */
    bed: { bpm: 70, chords: ['C', 'G', 'Am', 'F'], room: .5, gain: 1, write(s, p, c) {
      if (s === 0) { c.up(57, 3).forEach(n => p('voice', n, 16, .055)); p('steel', c.root(41), 14, .16); } if (!c.lead(m => p('box', m + 12, 4, .22)) && s % 4 === 0) p('box', c.up(76, 4)[[0, 2, 1, 3][s / 4]], 4, .1);
    } },
  };

  /* ---------- the mixing desk: a room to echo in, a limiter, the volume ---------- */
  const chain = a => {
    const mix = a.createGain(), room = a.createConvolver(), lim = a.createDynamicsCompressor(), gain = a.createGain(), L = Math.floor(a.sampleRate * 2.6), b = a.createBuffer(2, L, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { y += (Math.random() * 2 - 1 - y) * (.75 - .6 * i / L); d[i] = y * Math.pow(1 - i / L, 3); } } room.buffer = b; lim.threshold.value = -10; lim.ratio.value = 5; gain.gain.value = 0; room.connect(mix); const top = a.createWaveShaper(); top.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, u = Math.abs(x); return Math.sign(x) * (u < .6 ? u : .6 + .35 * Math.tanh((u - .6) / .35)); }); // a soft ceiling, so that nothing crackles
    mix.connect(lim).connect(gain).connect(top).connect(a.destination); return { mix, room, gain };
  };
  /* the conductor keeps the beat. A new section comes in on the half bar and blends with the old one for a bar and a half:
     both follow the new chords meanwhile, the speed slides, and the melody carries on in the new instrument */
  const BLEND = 24, conduct = (a, out) => {
    let i = 32, bpm = 0, cur = null, olds = [];
    const open = (name, t, fade) => { const P = PIECES[name], bus = a.createGain(), soft = a.createGain(), send = a.createGain(); send.gain.value = P.room; bus.gain.setValueAtTime(.0001, t); bus.gain.linearRampToValueAtTime(P.gain * .85, t + fade * .45); bus.gain.linearRampToValueAtTime(P.gain, t + fade); soft.connect(bus); bus.connect(out.mix); bus.connect(send).connect(out.room); return { name, P, bus, soft, send, k: 0 }; };
    const leave = (o, t, fade) => { const g = o.bus.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(o.P.gain, t); } g.linearRampToValueAtTime(o.P.gain * .85, t + fade * .5); g.linearRampToValueAtTime(.0001, t + fade); o.end = i + BLEND; };
    return { get name() { return cur && cur.name; }, get mixing() { return olds.length; }, get bpm() { return bpm; }, next(t, name, k) {
      if (!bpm) bpm = PIECES[name].bpm; const len = 15 / bpm; if (!cur) cur = open(name, t, .4); if (cur.name === name) cur.k = k;
      else if (i % 8 === 0) { const fade = BLEND * len; leave(cur, t, fade); olds.push(cur); cur = open(name, t, fade); cur.k = k; }
      olds = olds.filter(o => { if (i < o.end) return true; setTimeout(() => { o.bus.disconnect(); o.send.disconnect(); }, 3500); return false; });
      const s = i % 16, bar = Math.floor(i / 16), tones = CHORD[cur.P.chords[bar % 4]], up = (lo, n, seventh) => { const set = seventh ? tones : tones.slice(0, 3), o = []; for (let m = lo; o.length < n; m++) if (set.includes(m % 12)) o.push(m); return o; }, root = lo => { while (lo % 12 !== tones[0]) lo++; return lo; };
      const singing = bar % 8 > 3, high = up(64, 5);
      for (const o of [...olds, cur]) {
        if (o.P.pump && s % 4 === 0) { o.soft.gain.setValueAtTime(.3, t); o.soft.gain.linearRampToValueAtTime(1, t + len * 3); }
        const c = { bar, k: o.k, up, root, lead: f => { if (singing && o === cur) TUNE[bar % 4].forEach(([at, n, l]) => { if (at === s) f(high[n], l); }); return singing; } };
        o.P.write(s, (v, n, l, vol, late = 0) => HIT[v] ? HIT[v](a, o.bus, t + late, vol) : PLAY[v](a, o.P.pump ? o.soft : o.bus, n, t + late, l * len, vol), c);
      }
      /* the common beat, always there: a soft heartbeat and a brushed off-beat */
      if (s === 0 || s === 8) HIT.kick(a, out.mix, t, .24); if (s % 8 === 4) HIT.shaker(a, out.mix, t, .07); if (s % 4 === 2) HIT.shaker(a, out.mix, t, .03);
      bpm += (PIECES[cur.name].bpm - bpm) * .06; i++; return len;
    } };
  };

  /* ---------- where the reader is: the last of these parts to pass the middle of the screen ---------- */
  const next = q => $(q).closest('section').nextElementSibling;
  const PARTS = [['#wake', 'cabin'], ['#world', 'road'], [$('#career').closest('section'), 'desk'], [next('#career'), 'desk'], ['#eyes', 'sea'], [next('#eyes'), 'sea'], ['#inspo', 'fan'], ['#tunes', 'cloud'], ['.verses', 'cabin'], ['#body', 'beach'], ['#contact', 'bed']].map(([q, n]) => [typeof q === 'string' ? $(q) : q, n]);
  const where = () => {
    if ($('#room-gallery').open) return ['sea', .5]; if ($('#room-lab').open) return ['desk', .5];
    let e = PARTS[0]; for (const p of PARTS) if (p[0].getBoundingClientRect().top <= innerHeight * .55) e = p;
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 60) e = PARTS[PARTS.length - 1]; // the footer is short, so the end of the page counts too
    const q = e[0].getBoundingClientRect(), k = e[0].matches('.film') ? seg(-q.top, 0, q.height - innerHeight) : .5; return [e[1] === 'beach' && k > .95 ? 'bed' : e[1], k];
  };

  const LOUD = .8, bars = btn.querySelectorAll('i'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let a = null, out, ear, data, now = null, due = 0, playing = false, quiet = 0, want = '', since = 0;
  const words = () => { btn.querySelector('span').textContent = tr(playing ? 'Sound off' : 'Sound on'); btn.classList.toggle('on', playing); if (!playing) bars.forEach(b => { b.style.height = ''; }); };
  /* the four little bars in the button follow the low, middle and high notes */
  const draw = () => { ear.getByteFrequencyData(data); bars.forEach((b, j) => { b.style.height = 3 + Math.round(Math.min(1, data[[2, 7, 18, 44][j]] / 255 * 1.15) * 5) * 2 + 'px'; }); };
  const busy = () => document.hidden || [...document.querySelectorAll('video')].some(v => !v.paused && !v.muted); // silent in another tab, and while a video plays
  const beat = () => {
    const v = playing && !busy() ? 1 : 0, t = a.currentTime; out.gain.gain.setTargetAtTime(v * LOUD, t, v ? .3 : .2);
    if (v) { quiet = 0; if (a.state === 'suspended') a.resume(); } else if (a.state === 'running' && ++quiet > 18) a.suspend(); if (a.state !== 'running') return; if (playing && !calm) draw(); if (quiet) return;
    const [name, k] = where(); if (name !== want) { want = name; since = t; } if (!now) { now = conduct(a, out); due = t + .08; } if (due < t) due = t + .05;
    const go = !now.name || t - since > .3 ? name : now.name; while (due < t + .35) due += now.next(due, go, go === name ? k : .5); // a short wait, so that jumping down the page does not play every part on the way
  };
  btn.addEventListener('click', () => { playing = !playing; words(); if (!a) { a = new (window.AudioContext || window.webkitAudioContext)(); out = chain(a); ear = a.createAnalyser(); ear.fftSize = 512; ear.smoothingTimeConstant = .6; data = new Uint8Array(ear.frequencyBinCount); out.gain.connect(ear); setInterval(beat, 70); } if (playing) a.resume(); beat(); });
  addEventListener('lang', words);
  window.Music = { PIECES, chain, conduct, LOUD, now: () => a && [a.state, +out.gain.gain.value.toFixed(2), now && now.name] };
}
