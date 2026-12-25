/* The song of the site: original music, played live by the browser, so there is no sound file to download.
   One small melody runs through the whole page. Each section plays it with other chords, drums and instruments, in the general
   style of one of Gio's favourite artists. Nothing is copied from their songs. It only starts when the button in the top bar is pressed. */
{
  const $ = q => document.querySelector(q), btn = $('#sound'), strip = $('#sound-strip'), hz = n => 440 * Math.pow(2, (n - 69) / 12), seg = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
  const F = [53, 57, 60, 64], G = [55, 59, 62, 65], C = [48, 52, 55, 59], C2 = [48, 52, 55, 64], Am = [57, 60, 64, 67], Al = [45, 52, 57, 60], Em = [52, 55, 59, 62], Dm = [50, 53, 57, 60], E = [52, 56, 59, 64];
  /* the melody, two bars of sixteenths: [when, which note of the chord, how long]. The second time it ends differently */
  const TUNE = [[[0, 6, 3], [4, 5, 2], [6, 4, 4], [11, 5, 2], [14, 6, 5]], [[3, 7, 4], [8, 5, 7]], [[0, 6, 3], [4, 5, 2], [6, 4, 4], [11, 3, 2], [14, 4, 5]], [[4, 5, 3], [8, 4, 8]]];
  /* mix(k): how loud each instrument is, k going from 0 to 1 through the section */
  const SCENES = {
    cabin: { bpm: 76, color: '#9fb4d8', chords: [F, C2, Am, G], pick: '0..2..3.1..2..3.', mix: k => ({ choir: 1, pick: .35 + .65 * seg(k, .05, .4), lead: .8 * seg(k, .3, .55), bass: .8 * seg(k, .45, .75), hat: .5 * seg(k, .7, .95) }) }, // Bon Iver: hushed voices, a picked guitar
    road: { bpm: 104, color: '#e0453a', chords: [C2, Em, F, G], kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', mix: k => ({ guitar: 1, bass: 1, kick: .9, snare: .8, hat: .7, lead: .8 * seg(k, .15, .35) }) }, // The Strokes: straight eighths, dry drums
    desk: { bpm: 98, color: '#e0453a', chords: [C2, Em, F, G], kick: 'x.......x.......', hat: '..x...x...x...x.', mix: () => ({ guitar: .55, bass: .8, kick: .5, hat: .5, choir: .5 }) }, // the same band, further away, for reading
    sea: { bpm: 84, color: '#ff9a45', chords: [F, Em, Dm, C], kick: 'x.........x.....', snare: '........x.......', hat: '..x...x...x..xx.', mix: k => ({ keys: 1, bass: .9, kick: .6, snare: .5, hat: .35, choir: .4, lead: .6 * seg(k, .2, .5) }) }, // Frank Ocean: warm electric piano, half time
    fan: { bpm: 92, color: '#ff5a6e', chords: [Al, G, F, E], pick: '0.123.21.3.2123.', clap: 'x..x..x...x.x...', kick: 'x.......x.......', mix: () => ({ pick: 1, clap: 1, kick: .5, bass: .8, lead: .7, choir: .4 }) }, // Rosalia: handclaps and flamenco chords
    cloud: { bpm: 100, color: '#7fa6ea', chords: [F, G, Em, Am], kick: 'x...x...x...x...', hat: '..x...x...x...x.', snare: '....x.......x...', mix: () => ({ bells: 1, lead: 1, bass: .9, kick: .8, hat: .7, snare: .4, choir: .7 }) }, // faccianuvola: bright, dreamy synth pop
    beach: { bpm: 94, color: '#ffd35a', chords: [Am, F, C2, G], pick: '0...2.1...3.2...', kick: 'x...x...x...x...', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.', mix: k => { const e = 1 - seg(k, .9, 1); return { pick: .8, bass: 1, kick: e, snare: .9 * e, hat: .4 * e, lead: .8 * seg(k, .12, .3), choir: .3 + .6 * (1 - e), keys: .4 }; } }, // Bad Bunny: a dembow beat
    bed: { bpm: 72, color: '#9fb4d8', chords: [F, C2, Am, G], pick: '0..2..3.1..2..3.', mix: () => ({ choir: 1, pick: .6, lead: .5 }) },
  };

  /* the instruments: a, where to, midi note, start, length, loudness */
  const tone = (a, out, type, f, t, len, vol, atk = .008, bend = 0) => {
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; if (bend) o.detune.value = bend;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(len, atk + .03)); o.connect(g).connect(out); o.start(t); o.stop(t + Math.max(len, atk + .03) + .02);
  };
  const VOICE = {
    choir: (a, o, n, t, l, v) => { [-7, 7].forEach(d => tone(a, o, 'triangle', hz(n), t, l * 1.25, v * .034, l * .35, d)); tone(a, o, 'sine', hz(n + 12), t, l * 1.2, v * .014, l * .5); },
    pick: (a, o, n, t, l, v) => { tone(a, o, 'triangle', hz(n), t, .55, v * .13, .004); tone(a, o, 'sine', hz(n + 12), t, .16, v * .05, .003); },
    guitar: (a, o, n, t, l, v) => { tone(a, o, 'square', hz(n), t, .17, v * .05, .004); tone(a, o, 'sawtooth', hz(n + 7), t, .14, v * .03, .004, 6); },
    keys: (a, o, n, t, l, v) => { tone(a, o, 'sine', hz(n), t, l, v * .085, .006); tone(a, o, 'sine', hz(n) * 2, t, l * .5, v * .022, .004, 5); tone(a, o, 'triangle', hz(n) * 4, t, .1, v * .01, .002); },
    bells: (a, o, n, t, l, v) => { tone(a, o, 'square', hz(n), t, .2, v * .026, .003); tone(a, o, 'sine', hz(n + 12), t, .35, v * .035, .003); },
    bass: (a, o, n, t, l, v) => { tone(a, o, 'triangle', hz(n), t, l, v * .3, .01); tone(a, o, 'sine', hz(n), t, l, v * .1, .01); },
    lead: (a, o, n, t, l, v) => { tone(a, o, 'triangle', hz(n), t, l + .25, v * .14, .015); tone(a, o, 'square', hz(n), t, l, v * .016, .02, 5); },
  };
  const NOISE = new WeakMap(), noise = a => { let b = NOISE.get(a); if (!b) { b = a.createBuffer(1, a.sampleRate * .2, a.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NOISE.set(a, b); } return b; };
  const burst = (a, out, t, type, f, len, vol) => { const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise(a); q.type = type; q.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(q).connect(g).connect(out); s.start(t); s.stop(t + len + .01); };
  const DRUM = {
    kick: (a, o, t, v) => { const w = a.createOscillator(), g = a.createGain(); w.frequency.setValueAtTime(125, t); w.frequency.exponentialRampToValueAtTime(43, t + .12); g.gain.setValueAtTime(v * .42, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); w.connect(g).connect(o); w.start(t); w.stop(t + .24); },
    snare: (a, o, t, v) => { burst(a, o, t, 'bandpass', 1900, .13, v * .3); tone(a, o, 'triangle', 190, t, .08, v * .12, .002); },
    hat: (a, o, t, v) => burst(a, o, t, 'highpass', 6500, .04, v * .09),
    clap: (a, o, t, v) => [0, .012, .026].forEach((d, i) => burst(a, o, t + d, 'bandpass', 1400, i === 2 ? .11 : .02, v * .32)),
  };

  /* everything goes through a soft echo, a lid on the highest notes and a limiter */
  const chain = a => {
    const dry = a.createGain(), echo = a.createDelay(1), back = a.createGain(), wet = a.createGain(), lid = a.createBiquadFilter(), lim = a.createDynamicsCompressor(), gain = a.createGain();
    echo.delayTime.value = .36; back.gain.value = .3; wet.gain.value = .2; lid.type = 'lowpass'; lid.frequency.value = 7000; lim.threshold.value = -12; lim.ratio.value = 6; gain.gain.value = 0;
    const synth = a.createGain(); synth.connect(dry); synth.connect(echo); echo.connect(back).connect(echo); echo.connect(wet).connect(dry); dry.connect(lid).connect(lim).connect(gain).connect(a.destination); return { synth, drums: dry, gain };
  };
  /* a player remembers where it is in the song. next(t, name, k) writes one sixteenth at time t and says how long it lasts */
  const player = (a, out) => {
    let i = 0, now = null, bpm = 0; const w = {};
    return (t, name, k) => {
      if (i % 8 === 0 || !now) now = SCENES[name]; if (!bpm) bpm = now.bpm; bpm += (now.bpm - bpm) * .06; // sections change on the half bar, and the tempo slides
      const step = 15 / bpm, s = i % 16, bar = Math.floor(i / 16), c = now.chords[bar % 4], up = c.concat(c.map(n => n + 12)), aim = now.mix(now === SCENES[name] ? k : 0);
      [...Object.keys(VOICE), ...Object.keys(DRUM)].forEach(v => { w[v] = (w[v] || 0) + ((aim[v] || 0) - (w[v] || 0)) * .09; });
      const say = (v, n, len, at = t) => { if (w[v] > .03) VOICE[v](a, out.synth, n, at, len * step, w[v]); };
      if (s === 0) c.forEach(n => say('choir', n, 16));
      if (s === 0 || s === 10) c.forEach((n, j) => say('keys', n, s ? 5 : 9, t + j * .014));
      const p = (now.pick || '0..2..3.1..2..3.')[s]; if (p !== '.') say('pick', c[+p] + 12, 3);
      if (s % 2 === 0) { say('guitar', c[0] + (s === 14 ? 2 : 0) * (bar % 2), 1); say('bells', up[[0, 2, 4, 3, 5, 4, 2, 3][s / 2]] + 12, 1); }
      const low = c[0] - (c[0] > 52 ? 24 : 12); if (s === 0) say('bass', low, 6); if (s === 6) say('bass', low, 3); if (s === 10) say('bass', c[2] - (c[2] > 57 ? 24 : 12), 5);
      TUNE[bar % 4].forEach(([at, n, len]) => { if (at === s) say('lead', up[n], len); });
      Object.keys(DRUM).forEach(d => { if (w[d] > .03 && now[d] && now[d][s] === 'x') DRUM[d](a, out.drums, t, w[d]); });
      i++; return step;
    };
  };

  /* where the reader is: the last of these parts to pass the middle of the screen */
  const next = q => $(q).closest('section').nextElementSibling;
  const PARTS = [['#wake', 'cabin'], ['#world', 'road'], [$('#career').closest('section'), 'desk'], [next('#career'), 'desk'], ['#eyes', 'sea'], [next('#eyes'), 'sea'], ['#inspo', 'fan'], ['#tunes', 'cloud'], ['.verses', 'cabin'], ['#body', 'beach'], ['#contact', 'bed']].map(([q, n]) => [typeof q === 'string' ? $(q) : q, n]);
  const where = () => {
    if ($('#room-gallery').open) return ['sea', .5]; if ($('#room-lab').open) return ['desk', .5];
    let e = PARTS[0]; for (const p of PARTS) if (p[0].getBoundingClientRect().top <= innerHeight * .55) e = p;
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 60) e = PARTS[PARTS.length - 1]; // the footer is short, so the end of the page counts too
    const q = e[0].getBoundingClientRect(); return [e[1], e[0].matches('.film') ? seg(-q.top, 0, q.height - innerHeight) : .5];
  };

  const LOUD = .8, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, bars = btn.querySelectorAll('i'), pen = strip.getContext('2d');
  let a = null, out, ear, write, due = 0, on = false, quiet = 0, here = ['cabin', 0], data;
  const words = () => { btn.querySelector('span').textContent = tr(on ? 'Sound off' : 'Sound on'); btn.classList.toggle('on', on); strip.hidden = !on; if (!on) bars.forEach(b => { b.style.height = ''; }); };
  const busy = () => document.hidden || [...document.querySelectorAll('video')].some(v => !v.paused && !v.muted); // silent in another tab, and while a video plays
  /* the picture of the sound: four bars in the button and a row of pixels under the top bar, in the colour of the section */
  const draw = () => {
    const color = SCENES[here[0]].color; btn.style.setProperty('--sc', color); if (calm) return; ear.getByteFrequencyData(data);
    const N = Math.ceil(innerWidth / 12); if (strip.width !== N * 3) { strip.width = N * 3; strip.height = 5; } pen.clearRect(0, 0, N * 3, 5); pen.fillStyle = color;
    for (let j = 0; j < N; j++) { const m = Math.abs(j / (N - 1) * 2 - 1), v = data[2 + Math.floor(Math.pow(m, 1.6) * 90)] / 255; pen.fillRect(j * 3, 0, 2, Math.round(Math.min(1, v * 1.25) * 5)); }
    bars.forEach((b, j) => { b.style.height = 3 + Math.round(data[[3, 8, 18, 40][j]] / 255 * 5) * 2 + 'px'; });
  };
  const beat = () => {
    const v = on && !busy() ? 1 : 0; out.gain.gain.setTargetAtTime(v * LOUD, a.currentTime, v ? .5 : .2);
    if (v) { quiet = 0; if (a.state === 'suspended') a.resume(); } else if (a.state === 'running' && ++quiet > 18) a.suspend();
    if (a.state !== 'running') return; if (on) { here = where(); draw(); } if (quiet) return;
    if (due < a.currentTime) due = a.currentTime + .06; while (due < a.currentTime + .3) due += write(due, ...here);
  };
  btn.addEventListener('click', () => {
    on = !on; words();
    if (!a) { a = new (window.AudioContext || window.webkitAudioContext)(); out = chain(a); ear = a.createAnalyser(); ear.fftSize = 512; ear.smoothingTimeConstant = .7; data = new Uint8Array(ear.frequencyBinCount); out.gain.connect(ear); write = player(a, out); setInterval(beat, 70); }
    if (on) a.resume(); beat();
  });
  addEventListener('lang', words);
  window.Music = { SCENES, chain, player, LOUD, where, now: () => a && [a.state, +out.gain.gain.value.toFixed(2), ...here] };
}
