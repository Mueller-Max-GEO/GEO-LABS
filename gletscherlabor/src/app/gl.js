// Darstellung: reines WebGL2, keine Bibliothek. Alle Schatten sind vorberechnet und bleiben daher immer gleich.
class Renderer {
  constructor(cv, D, img) {
    this.cv = cv; this.D = D;
    const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!D.keep });
    if (!gl) throw new Error('webgl2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('halffloat');
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.W = D.NX * D.DX; this.H = D.NY * D.DX; this.FX = D.FX; this.FY = D.FY; this.touch = matchMedia('(pointer:coarse)').matches;
    this.cam = { t: [6.2, 2.75, 5.6], d: 9, yaw: .6, pitch: .5 }; this.o = { mode: 0, lift: 0, cut: 0, cross: .5, ela: 1, sl: 1, zones: 0, snow: 1, wet: 0, fall: 0, preview: 0 };
    this.sun = (() => { const a = 150 * Math.PI / 180, e = 40 * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; })();
    this.P = {}; const mk = (n, v, f) => this.P[n] = this.prog(v, f, n);
    mk('comp', VS_QUAD, FS_COMP); mk('norm', VS_QUAD, FS_NORM); mk('lic', VS_QUAD, FS_LIC); mk('line', VS_QUAD, FS_LINE); mk('blur', VS_QUAD, FS_BLUR); mk('terr', VS_TERR, FS_TERR); mk('bot', VS_TERR, FS_BOT); mk('curt', VS_CURT, FS_CURT); mk('sky', VS_QUAD, FS_SKY); mk('fall', VS_FALL, FS_FALL);
    this.T = {}; this.statics(img); this.meshes(); this.cache = new Map(); this.licKey = null; this.dirty = true;
  }
  prog(vs, fs, n) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); h.src = s; (p.sh = p.sh || []).push(h); }
    gl.linkProgram(p); p.n = n; p.u = null; return p;
  }
  use(p) {
    const gl = this.gl; if (!p.u) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Shader ' + p.n + ': ' + p.sh.map(h => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p)); p.u = {}; const c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < c; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); p.u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; } }
    gl.useProgram(p); this.cur = p; this.unit = 0; return p;
  }
  set(o) { const gl = this.gl; for (const k in o) { const u = this.cur.u[k]; if (!u) continue; const v = o[k];
    if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + this.unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, this.unit++); }
    else if (u.t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.l, false, v); else if (u.t === gl.INT) gl.uniform1i(u.l, v); else if (typeof v === 'number') gl.uniform1f(u.l, v);
    else if (u.t === gl.FLOAT) gl.uniform1fv(u.l, v); else if (v.length === 2) gl.uniform2fv(u.l, v); else if (v.length === 3) gl.uniform3fv(u.l, v); else gl.uniform4fv(u.l, v); } }
  tex(w, h, ifmt, fmt, type, data, filt, mip, wrap) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (data && data.width) gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, fmt, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    const F = filt ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, F); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : F);
    const w_ = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w_); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w_);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return t;
  }
  fbo(...ts) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo ' + s); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f; }
  noise() {   // kachelbares Rauschen: R grob (fBm), G Zellen, B fein, A weiß
    const n = 512, out = new Uint8Array(n * n * 4); let sd = 7; const rnd = () => ((sd = Math.imul(sd ^ sd >>> 15, 2246822519) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;
    const layer = (c, a, o) => { const g = new Float32Array(c * c); for (let i = 0; i < c * c; i++) g[i] = rnd(); for (let y = 0; y < n; y++) { const v = y / n * c, j = v | 0, fy = v - j, wy = fy * fy * (3 - 2 * fy), j1 = (j + 1) % c; for (let x = 0; x < n; x++) { const u = x / n * c, i = u | 0, fx = u - i, wx = fx * fx * (3 - 2 * fx), i1 = (i + 1) % c; o[y * n + x] += a * ((g[j * c + i] * (1 - wx) + g[j * c + i1] * wx) * (1 - wy) + (g[j1 * c + i] * (1 - wx) + g[j1 * c + i1] * wx) * wy - .5); } } };
    const R = new Float32Array(n * n), B = new Float32Array(n * n); [[4, 1], [8, .6], [16, .4], [32, .25], [64, .16], [128, .1]].forEach(l => layer(l[0], l[1], R)); [[64, .5], [128, 1], [256, .55]].forEach(l => layer(l[0], l[1], B));
    const m = 20, px = [], G = new Float32Array(n * n); for (let i = 0; i < m * m; i++) px.push([(i % m + rnd()) / m, ((i / m | 0) + rnd()) / m]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * m, v = y / n * m, i = u | 0, j = v | 0; let d1 = 9, d2 = 9; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const ii = i + di, jj = j + dj, p = px[((jj + m) % m) * m + (ii + m) % m]; const ex = p[0] * m - ((ii + m) % m) + ii - u, ey = p[1] * m - ((jj + m) % m) + jj - v, d = Math.hypot(ex, ey); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } G[y * n + x] = d2 - d1; }
    for (let k = 0; k < n * n; k++) { out[k * 4] = Math.max(0, Math.min(255, 128 + R[k] * 190)); out[k * 4 + 1] = Math.min(255, G[k] * 255); out[k * 4 + 2] = Math.max(0, Math.min(255, 128 + B[k] * 175)); out[k * 4 + 3] = rnd() * 255; }
    const gl = this.gl; return this.tex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, out, 1, 1, 1);
  }
  statics(img) {
    const gl = this.gl, D = this.D, T = this.T, F = D.FX * D.FY, b = new Float32Array(F * 2); for (let i = 0; i < F; i++) { b[i * 2] = D.bed[i] - 1900; b[i * 2 + 1] = D.res[i]; }
    T.bed = this.tex(D.FX, D.FY, gl.RG32F, gl.RG, gl.FLOAT, b, 0); T.alb = this.tex(0, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img.alb, 1, 1); T.aux = this.tex(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img.aux, 1, 1); T.noise = this.noise();
    const R = [['#d6f1f7', '#a5dbec', '#5fb8de', '#2b86c5', '#1c52a0', '#2b2378', '#1d0f45'], ['#20123f', '#5a1a78', '#a62c76', '#e4575b', '#fb9a5e', '#fde7a8'], ['#7c1021', '#b52b2b', '#d95f3f', '#f09a6b', '#f9cfb0', '#fdf3ea', '#fbfbfb', '#9cc9ec', '#2f7fcd'], ['#ffffff', '#ffffff']];
    this.ramps = R; const rd = new Uint8Array(256 * 4 * 4); R.forEach((r, j) => { for (let i = 0; i < 256; i++) { const u = i / 255 * (r.length - 1), k = Math.min(u | 0, r.length - 2), f = u - k; for (let c = 0; c < 3; c++) { const h = s => parseInt(s.slice(1 + c * 2, 3 + c * 2), 16); rd[(j * 256 + i) * 4 + c] = h(r[k]) * (1 - f) + h(r[k + 1]) * f; } rd[(j * 256 + i) * 4 + 3] = 255; } }); T.ramp = this.tex(256, 4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, rd, 1);
    for (const k of ['c0', 'c1', 'n']) T[k] = this.tex(D.FX, D.FY, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, 1, k === 'n'); T.lic = this.tex(D.FX, D.FY, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, 1, 1);
    const lw = this.LW = Math.ceil(D.FX / 2), lh = this.LH = Math.ceil(D.FY / 2); for (const k of ['l0', 'l1']) T[k] = this.tex(lw, lh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, 1);
    this.F = { l0: this.fbo(T.l0), l1: this.fbo(T.l1), comp: this.fbo(T.c0, T.c1), n: this.fbo(T.n), lic: this.fbo(T.lic) };
    // Seite der Mittellinie (für den Längsschnitt)
    const sw = 270, sh = 225, L = D.line, pts = []; const x0 = L.x[0], y0 = L.y[0]; for (let i = 0; i < 12; i++) pts.push([x0 * i / 12 - 1, y0 + 260 * (1 - i / 12)]); for (let i = 0; i < L.n; i += 2) pts.push([L.x[i], L.y[i]]); { const a = pts[pts.length - 3], c = pts[pts.length - 1]; const f = (this.W + 5 - c[0]) / Math.max(c[0] - a[0], 1); pts.push([this.W + 1, c[1] + (c[1] - a[1]) * f]); }
    this.linePts = pts; const sd = new Float32Array(sw * sh * 4); for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const x = (i + .5) / sw * this.W, y = (j + .5) / sh * this.H; let bd = 1e18, sg = 1; for (let q = 0; q < pts.length - 1; q++) { const [ax, ay] = pts[q], [bx, by] = pts[q + 1], ux = bx - ax, uy = by - ay, l = ux * ux + uy * uy; let t = ((x - ax) * ux + (y - ay) * uy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - ux * t, ey = y - ay - uy * t, d = ex * ex + ey * ey; if (d < bd) { bd = d; sg = ux * (y - ay) - uy * (x - ax) > 0 ? 1 : -1; } } sd[(j * sw + i) * 4] = Math.sqrt(bd) * sg / 1000; }
    T.side = this.tex(sw, sh, gl.RGBA16F, gl.RGBA, gl.FLOAT, sd, 1);
  }
  meshes() {
    const gl = this.gl, D = this.D, st = this.touch ? 3 : 2, w = Math.ceil((D.FX - 1) / st) + 1, h = Math.ceil((D.FY - 1) / st) + 1, v = new Uint16Array(w * h * 2), ix = new Uint32Array((w - 1) * (h - 1) * 6); let k = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { v[k++] = Math.min(i * st, D.FX - 1); v[k++] = Math.min(j * st, D.FY - 1); } k = 0;
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if ((i + j) & 1) { ix[k++] = a; ix[k++] = c; ix[k++] = b; ix[k++] = b; ix[k++] = c; ix[k++] = d; } else { ix[k++] = a; ix[k++] = c; ix[k++] = d; ix[k++] = a; ix[k++] = d; ix[k++] = b; } }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.grid = { va, n: ix.length };
    const W = this.W, H = this.H, edge = []; for (const [a, b] of [[[0, H], [W, H]], [[W, H], [W, 0]], [[W, 0], [0, 0]], [[0, 0], [0, H]]]) { const p = []; for (let i = 0; i <= 500; i++) p.push([a[0] + (b[0] - a[0]) * i / 500, a[1] + (b[1] - a[1]) * i / 500]); edge.push(p); }
    this.sides = this.strip(edge); const fine = []; const Lp = this.linePts; for (let i = 0; i < Lp.length - 1; i++) for (let q = 0; q < 6; q++) fine.push([Lp[i][0] + (Lp[i + 1][0] - Lp[i][0]) * q / 6, Lp[i][1] + (Lp[i + 1][1] - Lp[i][1]) * q / 6]); this.longS = this.strip([fine]);
    const r = new Float32Array((this.nFall = this.touch ? 8000 : 17000) * 3); for (let i = 0; i < r.length; i++) r[i] = Math.random(); const vf = gl.createVertexArray(); gl.bindVertexArray(vf); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); this.fallV = vf; this.empty = gl.createVertexArray(); gl.bindVertexArray(null);
  }
  strip(lines, old) {
    const gl = this.gl, a = []; for (const p of lines) { let s = 0; for (let i = 0; i < p.length - 1; i++) { const [x, y] = p[i], [u, v] = p[i + 1], l = Math.hypot(u - x, v - y); a.push(x, y, s, 0, u, v, s + l, 0, x, y, s, 1, x, y, s, 1, u, v, s + l, 0, u, v, s + l, 1); s += l; } }
    const o = old || { va: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(o.va); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); o.n = a.length / 4; gl.bindVertexArray(null); return o;
  }
  setCross(f) {   // Querprofil an der Stelle f (0..1) der Mittellinie
    const L = this.D.line, i = Math.max(4, Math.min(L.n - 5, Math.round(f * (L.n - 1)))), tx = L.x[i + 4] - L.x[i - 4], ty = L.y[i + 4] - L.y[i - 4], l = Math.hypot(tx, ty), nx = tx / l, ny = ty / l, px = L.x[i], py = L.y[i], p = []; this.plane = [nx, ny, (px * nx + py * ny) / 1000, 0];
    for (let s = -16000; s <= 16000; s += 40) { const x = px - ny * s, y = py + nx * s; if (x >= 0 && y >= 0 && x <= this.W && y <= this.H) p.push([x, y]); } this.crossS = this.strip([p], this.crossS); this.crossAt = [px, py, nx, ny]; this.dirty = true;
  }
  snapTex(s) {
    let t = this.cache.get(s); if (t) { this.cache.delete(s); this.cache.set(s, t); return t; } const gl = this.gl, D = this.D;
    t = { a: this.tex(D.NX, D.NY, gl.RGBA16UI, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, s.t0, 0), b: this.tex(D.NX, D.NY, gl.RGBA8UI, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, s.t1, 0), l: this.tex(80, 5, gl.RGBA32F, gl.RGBA, gl.FLOAT, s.lut, 0) }; this.cache.set(s, t);
    if (this.cache.size > 14) { const [k, o] = this.cache.entries().next().value; this.cache.delete(k); for (const q of [o.a, o.b, o.l]) gl.deleteTexture(q); } return t;
  }
  landTex(a) { const gl = this.gl; if (!this.T.land) this.T.land = this.tex(80, 5, gl.RGBA32F, gl.RGBA, gl.FLOAT, new Float32Array(1600), 0); if (a && this.landA !== a) { this.landA = a; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.T.land); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 80, 5, gl.RGBA, gl.FLOAT, a); } return this.T.land; }
  setState(A, B, t) { if (this.A === A && this.B === B && this.t === t) return; this.A = A; this.B = B; this.t = t; this.stateDirty = this.dirty = true; }
  quad(f, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  update() {
    const gl = this.gl, D = this.D, T = this.T, a = this.snapTex(this.A), b = this.snapTex(this.B), dim = [this.W, this.H]; this.la = a.l; this.lb = b.l;
    this.use(this.P.comp); this.set({ a0: a.a, a1: a.b, b0: b.a, b1: b.b, tBed: T.bed, uT: this.t, uDim: dim }); this.quad(this.F.comp, D.FX, D.FY);
    this.use(this.P.norm); this.set({ tBed: T.bed, tC0: T.c0, uDim: dim }); this.quad(this.F.n, D.FX, D.FY); gl.bindTexture(gl.TEXTURE_2D, T.n); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.n); gl.generateMipmap(gl.TEXTURE_2D);
    const y = this.A.y + this.A.sub / 24; if (this.licKey === null || Math.abs(this.licKey - y) >= 4 || this.licForce) { this.licKey = y; this.licForce = false; this.use(this.P.lic); this.set({ tC0: T.c0, tC1: T.c1, tNoise: T.noise, uDim: dim }); this.quad(this.F.lic, D.FX, D.FY); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.lic); gl.generateMipmap(gl.TEXTURE_2D); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.stateDirty = false;
  }
  lines(el, sl, slL) {   // geglättetes Linienfeld für Schneegrenze und ELA
    const T = this.T, dim = [this.W, this.H]; this.use(this.P.line); this.set({ tBed: T.bed, tC0: T.c0, tAux: T.aux, uEla: el, uSl: sl, uSlL: slL, uDim: dim }); this.quad(this.F.l0, this.LW, this.LH);
    for (const [i, o, d] of [['l0', 'l1', [1 / this.LW, 0]], ['l1', 'l0', [0, 1 / this.LH]]]) { this.use(this.P.blur); this.set({ tIn: T[i], uDir: d, uDim: dim }); this.quad(this.F[o], this.LW, this.LH); }
  }
  camera() {
    const c = this.cam, cp = Math.cos(c.pitch), e = [c.t[0] + c.d * cp * Math.sin(c.yaw), c.t[1] + c.d * Math.sin(c.pitch), c.t[2] + c.d * cp * Math.cos(c.yaw)], as = this.cv.width / this.cv.height; this.fov = as < 1 ? 50 : 34; const f = 1 / Math.tan(this.fov * Math.PI / 360), n = Math.max(.02, c.d * .02), fr = 60;
    const z = norm(sub(e, c.t)), x = norm(cross3([0, 1, 0], z)), y = cross3(z, x), V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot3(x, e), -dot3(y, e), -dot3(z, e), 1], ox = -(this.offX || 0), oy = -(this.offY || 0), Pm = [f / as, 0, 0, 0, 0, f, 0, 0, ox, oy, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0];
    this.eye = e; this.VP = mul4(Pm, V); this.IVP = inv4(this.VP); return this.VP;
  }
  resize(scale) { const c = this.cv, w = Math.round(c.clientWidth * scale), h = Math.round(c.clientHeight * scale); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.dirty = true; } this.dpr = scale; }
  draw(time) {
    const gl = this.gl, T = this.T, o = this.o, dim = [this.W, this.H]; if (!this.A) return; const upd = this.stateDirty; if (upd) this.update(); this.camera();
    const el = this.o.elFix || mixA(this.A.el, this.B.el, this.t), sl = this.o.slFix || el, slL = this.o.slLand || el.map(v => Math.min(4000, v + 210)); if (upd || !this.lineOk) { this.lines(el, o.same ? el : sl, slL); this.lineOk = true; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.depthMask(true);
    const com = { uDim: dim, uVP: this.VP, uCam: this.eye, uSun: this.sun, uExp: .45, uFog: .012, uTime: time, uLift: 0, tBed: T.bed, tC0: T.c0, tC1: T.c1, tN: T.n, tLic: T.lic, tAlb: T.alb, tAux: T.aux, tNoise: T.noise, tRamp: T.ramp, tSide: T.side, tLutA: this.la, tLutB: this.lb, uT: this.t, uPx: 2 * Math.tan(this.fov * Math.PI / 360) / this.cv.height, uMode: o.mode, uEla: el, uSl: sl, uLines: [o.ela, o.sl, 2.1 * this.dpr, o.preview], uZones: o.zones, uSnowOn: o.snow, tLine: T.l0, uSame: o.same ? 1 : 0, uWet: o.wet, uSeason: o.land ? 1 : 0, tLand: this.landTex(o.land), uZs: o.zs || 0, uFallS: o.fallS || 0, uOver: o.over || 0, uCut: o.cut, uPlane: this.plane || [1, 0, 99, 0], uBase: 1650, uBaseF: 1650 };
    const lift = o.lift; com.uLift = lift;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.use(this.P.terr); gl.bindVertexArray(this.grid.va); this.set({ ...com, uKind: 0 }); gl.drawElements(gl.TRIANGLES, this.grid.n, gl.UNSIGNED_INT, 0);
    if (lift > 0) { gl.uniform1i(this.cur.u.uKind.l, 1); gl.drawElements(gl.TRIANGLES, this.grid.n, gl.UNSIGNED_INT, 0); this.use(this.P.bot); this.set({ ...com, uKind: 2 }); gl.drawElements(gl.TRIANGLES, this.grid.n, gl.UNSIGNED_INT, 0); }
    this.use(this.P.curt); this.set({ ...com, uKind: 0, uSide: 1 }); const pass = (s, side) => { gl.uniform1i(this.cur.u.uSide.l, side); gl.bindVertexArray(s.va); for (const k of [0, 1]) { gl.uniform1i(this.cur.u.uKind.l, k); gl.drawArrays(gl.TRIANGLES, 0, s.n); } }; pass(this.sides, 1); if (o.cut === 1) pass(this.longS, 0); if (o.cut === 2 && this.crossS) pass(this.crossS, 0);
    this.use(this.P.sky); this.set({ ...com, uIVP: this.IVP }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (o.fall > .02) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.use(this.P.fall); this.set({ uVP: this.VP, uCam: this.eye, uTgt: this.cam.t, uTime: time, uAmt: o.fall, uBox: Math.max(1.6, this.cam.d * .95), uDpr: this.dpr, uDim: dim, uZs: o.zs || 0 }); gl.bindVertexArray(this.fallV); gl.drawArrays(gl.POINTS, 0, this.nFall); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null); this.dirty = false;
  }
  // Höhen auf der CPU (für Beschriftung, Zoom zum Mauszeiger, Kamera über Grund)
  ground(x, y) { const D = this.D, i = Math.max(0, Math.min(D.FX - 1, x / 10 | 0)), j = Math.max(0, Math.min(D.FY - 1, y / 10 | 0)); return D.bed[j * D.FX + i]; }
  top(x, y) { const g = this.ground(x, y), s = this.t > .5 ? this.B : this.A; if (!s) return g; const D = this.D, u = Math.max(0, Math.min(D.NX - 1.001, x / D.DX - .5)), v = Math.max(0, Math.min(D.NY - 1.001, y / D.DX - .5)), i = u | 0, j = v | 0, f = u - i, h = v - j, q = (a, b) => s.t0[(b * D.NX + a) * 4] * .03 + 1900; return Math.max(g, (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h); }
  project(x, y, z) { const m = this.VP, X = x / 1000, Y = z / 1000, Z = y / 1000, w = m[3] * X + m[7] * Y + m[11] * Z + m[15]; return [(m[0] * X + m[4] * Y + m[8] * Z + m[12]) / w * .5 + .5, .5 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / w * .5, w]; }
  hidden(x, y, z) { const e = this.eye, a = [x / 1000, z / 1000 + .012, y / 1000], d = sub(e, a), n = 60; for (let i = 1; i < n; i++) { const t = (i / n) ** 1.6, px = a[0] + d[0] * t, py = a[1] + d[1] * t, pz = a[2] + d[2] * t; if (py > 3.8) break; if (px < 0 || pz < 0 || px * 1000 > this.W || pz * 1000 > this.H) break; if (this.top(px * 1000, pz * 1000) / 1000 > py + .02) return true; } return false; }
  pick(sx, sy) { const m = this.IVP, u = (z) => { const x = sx * 2 - 1, y = 1 - sy * 2, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w]; }; const e = this.eye, d = norm(sub(u(.5), e)); let t = 0, last = 0; for (let i = 0; i < 420; i++) { const p = [e[0] + d[0] * t, e[1] + d[1] * t, e[2] + d[2] * t], inb = p[0] >= 0 && p[2] >= 0 && p[0] * 1000 <= this.W && p[2] * 1000 <= this.H, h = inb ? this.top(p[0] * 1000, p[2] * 1000) / 1000 : 1.65; if (p[1] <= h) { let a = last, b = t; for (let k = 0; k < 8; k++) { const c = (a + b) / 2, q = [e[0] + d[0] * c, e[1] + d[1] * c, e[2] + d[2] * c]; if (q[1] <= this.top(q[0] * 1000, q[2] * 1000) / 1000) b = c; else a = c; } return inb ? { p: [e[0] + d[0] * b, e[1] + d[1] * b, e[2] + d[2] * b], t: b } : null; } last = t; t += Math.max(.03, (p[1] - h) * .35); if (t > 80) break; } return null; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const mixA = (a, b, t) => Float32Array.from(a, (x, i) => x * (1 - t) + b[i] * t);
function mul4(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function inv4(m) { const a = [], n = 4; for (let r = 0; r < 4; r++) { a.push([]); for (let c = 0; c < 4; c++) a[r].push(m[c * 4 + r]); for (let c = 0; c < 4; c++) a[r].push(r === c ? 1 : 0); } for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < n; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][c + 4]; return o; }
