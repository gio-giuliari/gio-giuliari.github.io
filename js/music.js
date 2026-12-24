/* Background music: an original little 8-bit tune, played live by the browser, so there is no sound file to download.
   It belongs to the "I vibe to" part: once someone has pressed Play, it fades in when that part is on screen and out when it is scrolled away. */
{
  const btn = document.querySelector('#music'), part = document.querySelector('#tunes'), hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [53, 57, 60, 64], [55, 59, 62, 65], [57, 60, 64, 67], [48, 52, 55, 64]]; // F, Em, Dm, C, F, G, Am, C
  const ARP = [0, 2, 1, 3, 2, 1, 3, 2], TUNE = [72, 0, 0, 76, 0, 74, 0, 0, 71, 0, 0, 0, 67, 0, 71, 0, 69, 0, 0, 72, 0, 74, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0, 72, 0, 0, 76, 0, 79, 0, 0, 77, 0, 74, 0, 71, 0, 0, 0, 72, 0, 0, 71, 0, 69, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0];
  const M = { step: .36, beat: true }, LOUD = .7;
  const note = (a, out, type, n, t, len, vol) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); };
  let hiss = null;
  const tick = (a, out, t, vol) => { if (!hiss || hiss.sampleRate !== a.sampleRate) { hiss = a.createBuffer(1, a.sampleRate * .06, a.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); } const s = a.createBufferSource(), g = a.createGain(); s.buffer = hiss; g.gain.value = vol; s.connect(g).connect(out); s.start(t); };
  const kick = (a, out, t) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(.42, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(out); o.start(t); o.stop(t + .22); };
  /* step i, an eighth note, at time t */
  const play = (a, out, i, t, m) => {
    const bar = Math.floor(i / 8) % 8, s = i % 8, c = CHORDS[bar], n = TUNE[i % 64];
    if (s === 0) { note(a, out, 'triangle', c[0] - 12, t, m.step * 3.6, .3); c.forEach(q => note(a, out, 'sine', q, t, m.step * 8, .05)); } if (s === 5) note(a, out, 'triangle', c[0] - 5, t, m.step * 2, .18);
    note(a, out, 'square', c[ARP[s]] + 12, t, m.step * 1.5, .035); if (n) note(a, out, 'triangle', n + (Math.floor(i / 64) % 2 ? 12 : 0), t, m.step * 3, .15);
    if (m.beat) { if (s === 0 || s === 4) kick(a, out, t); if (s % 2) tick(a, out, t, .07); if (s === 2 || s === 6) tick(a, out, t, .16); }
  };
  const chain = a => { const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; f.connect(g).connect(a.destination); return { in: f, gain: g.gain }; };
  /* 1 while the part is well on screen, falling to 0 as it leaves at the top or the bottom */
  const level = () => { const q = part.getBoundingClientRect(), h = innerHeight; return document.hidden || document.querySelector('dialog[open]') ? 0 : Math.min(1, Math.max(0, Math.min(q.bottom - h * .08, h * .92 - q.top) / (h * .35))); };

  let a = null, out, i = 0, next = 0, on = false, quiet = 0;
  const words = () => { btn.textContent = tr(on ? 'Stop the music' : 'Play music'); btn.setAttribute('aria-pressed', on); };
  /* ten times a second: follow the scroll, and write the next few notes */
  const beat = () => {
    if (!a) return; const v = on ? level() : 0; out.gain.setTargetAtTime(v * v * LOUD, a.currentTime, .25);
    if (v) { quiet = 0; if (a.state === 'suspended') a.resume(); } else if (a.state === 'running' && ++quiet > 15) a.suspend(); // asleep once it has faded out
    if (a.state !== 'running' || quiet) return;
    if (next < a.currentTime) next = a.currentTime + .06; while (next < a.currentTime + .4) { play(a, out.in, i++, next, M); next += M.step; }
  };
  btn.addEventListener('click', () => { on = !on; words(); if (!a) { a = new (window.AudioContext || window.webkitAudioContext)(); out = chain(a); setInterval(beat, 100); } if (on) a.resume(); beat(); });
  addEventListener('lang', words);
  window.Music = { play, chain, M, LOUD, now: () => a && [a.state, +out.gain.value.toFixed(3)] };
}
