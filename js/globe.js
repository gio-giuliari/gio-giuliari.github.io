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
  /* The same picture made by the graphics chip, which even a slow phone does in no time. A canvas for it goes right under c, and c keeps the dots and lines.
     Returns paint(ctx, v, been, now, pop). Without a usable chip, or if the phone takes it away, draw() above fills that canvas instead. */
  const FRAG = `precision highp float;
    uniform sampler2D map, pal; uniform vec2 size, mid; uniform float R, lon, s0, c0, glow, lined;
    float turn(float a, float b) { float p = abs(a), q = abs(b), t = min(p, q) / max(max(p, q), 1e-9), s = t * t, o = ((-.0464964749 * s + .15931422) * s - .327622764) * s * t + t; if (p > q) o = 1.5707963 - o; if (b < 0.) o = 3.1415927 - o; return (a < 0. ? -o : o) * 57.2957795; }
    float at(vec2 d) { float q = dot(d, d); if (q > 1.) return 0.; float z = sqrt(1. - q), s = clamp(z * s0 + d.y * c0, -1., 1.), lat = turn(s, sqrt(1. - s * s)), o = lon + turn(d.x, z * c0 - d.y * s0);
      vec2 uv = vec2((floor(mod((o + 180.) * 4., 1440.)) + .5) / 1440., (clamp(floor((90. - lat) * 4.), 0., 719.) + .5) / 720.); return floor(texture2D(map, uv).r * 255. + .5); }
    vec4 col(float id) { return texture2D(pal, vec2((id + .5) / 64., .5)); }
    void main() {
      vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), d = vec2(px.x - mid.x, mid.y - px.y) / R; float q = dot(d, d);
      if (q > 1.) { gl_FragColor = q < glow * glow ? vec4(.4353, .7059, .9412, 1.) : vec4(0.); return; }
      float id = at(d), z = sqrt(1. - q), k = z < .28 ? .5 : z < .5 ? .78 : 1.; vec4 c = col(id);
      if (lined > .5 && c.a > .75 && k > .9) { float l = at(d - vec2(1. / R, 0.)), u = at(d + vec2(0., 1. / R)); if ((l != id && col(l).a > .75) || (u != id && col(u).a > .75)) k = .78; }
      gl_FragColor = vec4(c.rgb * k, 1.);
    }`;
  function painter(c, again = () => {}) {
    let g, gl = null, flat = null, U = null, last = '';
    const fresh = () => { if (g) g.remove(); g = document.createElement('canvas'); g.className = c.className + ' ground'; g.setAttribute('aria-hidden', 'true'); c.before(g); last = ''; };
    const plain = () => { gl = null; fresh(); flat = g.getContext('2d', { willReadFrequently: true }); };
    const make = () => {
      g.addEventListener('webglcontextlost', () => { plain(); again(); }, { once: true }); // phones do this to pages left in the background
      gl = g.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true }); if (!gl) return false;
      const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || hp.precision < 23 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < TW) return false;
      const p = gl.createProgram(); [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAG]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); });
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false; gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const tx = (unit, w, h, f, data) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, f, gl.UNSIGNED_BYTE, data); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); };
      tx(0, TW, TH, gl.LUMINANCE, tex); tx(1, 64, 1, gl.RGBA, null);
      U = {}; ['map', 'pal', 'size', 'mid', 'R', 'lon', 's0', 'c0', 'glow', 'lined'].forEach(n => { U[n] = gl.getUniformLocation(p, n); }); gl.uniform1i(U.map, 0); gl.uniform1i(U.pal, 1); return true;
    };
    const paint = (ctx, v, been, now, pop = now) => {
      if (!g) { fresh(); let ok = false; try { ok = make(); } catch (e) { /* no chip */ } if (!ok) plain(); } else if (gl && gl.isContextLost()) plain();
      const [w, h] = c.art; ctx.clearRect(0, 0, w, h); // c.art: the size in art pixels. c itself is finer, so dots and lines glide instead of hopping
      const key = [w, h, v.cx, v.cy, v.R, v.lat, v.lon, ...been, '/', ...now, '/', ...pop].join(); if (key === last) return; last = key;
      if (g.width !== w || g.height !== h) { g.width = w; g.height = h; if (gl) gl.viewport(0, 0, w, h); } if (g.style.cssText !== c.style.cssText) g.style.cssText = c.style.cssText;
      if (!gl) { draw(flat, v, been, now, pop); return; }
      const P = new Uint8Array(256); for (let i = 0; i < 34; i++) { const lit = now.has(i) || been.has(i), n = (now.has(i) ? (pop !== now && pop.has(i) ? POP : NOW) : been.has(i) ? BEEN : base[i < 6 ? i : i < 10 ? 2 : LAND[i - 10]])[2]; P[i * 4] = n & 255; P[i * 4 + 1] = n >> 8 & 255; P[i * 4 + 2] = n >> 16 & 255; P[i * 4 + 3] = lit ? 255 : 128; }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, P);
      gl.uniform2f(U.size, w, h); gl.uniform2f(U.mid, v.cx, v.cy); gl.uniform1f(U.R, v.R); gl.uniform1f(U.lon, ((v.lon + 180) % 360 + 360) % 360 - 180); gl.uniform1f(U.s0, Math.sin(v.lat * D)); gl.uniform1f(U.c0, Math.cos(v.lat * D)); gl.uniform1f(U.glow, 1 + 2.2 / v.R); gl.uniform1f(U.lined, v.R > 90 ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return paint;
  }
  window.Globe = { ready, draw, painter, project };
})();