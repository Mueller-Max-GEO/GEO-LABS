// Bedienung und Ablauf
{
const $ = id => document.getElementById(id), info = JSON.parse($('info').textContent), Q = new URLSearchParams(location.search);
const nf = (v, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\./g, '\u202f'), sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf(Math.abs(v), d);
const MON = ['Oktober', 'November', 'Dezember', 'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September'], DIM = [31, 30, 31, 31, 28, 31, 30, 31, 30, 31, 31, 30];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, step = (t, p) => new Promise(r => { $('loadt').textContent = t; $('loadb').style.width = p + '%'; requestAnimationFrame(() => setTimeout(r, 0)); });
const b64 = id => { const e = $(id), s = atob(e.textContent.trim()), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); e.remove(); return a; };
async function inflate(u) { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
async function decode(blob, m) {
  const r = await inflate(blob.subarray(m.o, m.o + m.l)), n = m.n; if (m.e === 'r') return m.t === 'float32' ? new Float32Array(r.buffer) : r;
  const u = new Uint16Array(n); if (m.e === 's') { for (let i = 0; i < n; i++) u[i] = r[i] | r[n + i] << 8; return u; }
  const w = m.w; for (let i = 0; i < n; i++) { const z = r[i] | r[n + i] << 8, d = z & 1 ? -(z + 1 >> 1) : z >> 1, x = i % w, y = i - x; u[i] = d + (x && y ? u[i - w] + u[i - 1] - u[i - w - 1] : x ? u[i - 1] : y ? u[i - w] : 0); }
  if (!m.q) return u; const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = u[i] * m.q + m.off; return f;
}
const image = async u => { const b = new Blob([u], { type: 'image/jpeg' }); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } };

let R, W, D, jobId = 0;
const years = new Map(), S = { mode: 'zeit', pos: 2025, own: null, ownFrom: 9999, ownTo: 0, play: false, speed: 1, sy: 2025, spos: 11.6, season: null, seasonBusy: false, hist: 1849, lines: { e: 1, s: 1 }, terms: true, sec: 0, liftT: 0, prof: true };
const isOwn = () => !!S.own, yMax = () => isOwn() ? S.ownTo : info.yEnd, yEndGoal = () => isOwn() ? S.ownFrom + 150 : info.yEnd;

async function boot() {
  await step('Gelände wird entpackt …', 8); const blob = b64('blob'), M = info.meta, A = {}; for (const k in M) A[k] = await decode(blob, M[k]);
  await step('Luftbild wird geladen …', 35); const [alb, aux] = await Promise.all([image(b64('alb')), image(b64('aux'))]);
  const N = info.NX * info.NY; D = { ...info, bed: A.bed, res: A.res, line: { x: A.lx, y: A.ly, s: A.ls, k: A.lk, n: A.lk.length }, keep: Q.has('test') };
  await step('Darstellung wird vorbereitet …', 60); R = new Renderer($('gl'), D, { alb, aux }); await step('Gletscher wird berechnet …', 80);
  const st = t => { const s = {}; for (const k of ['H', 'M', 'D', 'Ds', 'firn', 'snow', 'bann', 'csnow', 'cfirn', 'cblast']) s[k] = A[t + '_' + k]; s.tfree = new Float32Array(N).fill(99); return s; };
  S.refM = info.refT.reduce((a, b) => a + b) / 12 + info.vent; { const p = info.refP.reduce((a, b) => a + b); S.cl = Array.from({ length: info.nyears }, (_, i) => { let t = 0, q = 0; for (let k = 0; k < 12; k++) { t += A.T[i * 12 + k]; q += A.Pr[i * 12 + k]; } return [t / 12 + info.vent - S.refM, q / p - 1]; }); }
  const accf = Float32Array.from(A.accf, v => v / 255), wall = Float32Array.from(A.wall), rad = Float32Array.from(A.rad, v => v * 1.5), aval = Int32Array.from(A.aval, v => v - 1); { const p = A.b_bann; }
  W = new Worker(URL.createObjectURL(new Blob([$('worker').textContent], { type: 'text/javascript' }))); W.onmessage = onMsg; W.onerror = e => fail(e.message);
  W.postMessage({ t: 'init', d: { NX: info.NX, NY: info.NY, DX: info.DX, wasm: b64('wasm').buffer, B: A.B, accf, wall, aval, rad, reg: A.reg, P: Float32Array.from(info.P), crad: Float32Array.from(info.crad), T: A.T, Pr: A.Pr, y0: info.y0, yEnd: info.yEnd, nyears: info.nyears, lia: info.lia, refT: Float32Array.from(info.refT), refP: Float32Array.from(info.refP), hw: info.hw, wEnd: info.wEnd, line: { n: A.lk.length, k: A.lk, s: A.ls }, s0: st('a'), s1: st('b') } });
}
const fail = m => { $('load').style.opacity = 1; $('load').hidden = false; $('loadt').textContent = /webgl2|halffloat/.test(m) ? 'Dieser Browser kann die 3D-Darstellung nicht zeigen (WebGL 2 fehlt). Bitte einen aktuellen Browser verwenden und die Grafikbeschleunigung einschalten.' : 'Das Modell konnte nicht gestartet werden: ' + m; console.error(m); };

function onMsg(e) {
  const m = e.data; if (m.t === 'error') return fail(m.msg);
  if (m.t === 'year') { const s = m.snap;
    if (m.kind === 'now') { years.set(s.y, s); D.seriesEnd = s; start(); W.postMessage({ t: 'history', from: info.y0 - 1, to: info.yEnd, id: jobId = 1 }); return; }
    if (m.kind === 'hist') { if (isOwn() && s.y > S.ownFrom) return; if (s.y < info.yEnd) years.set(s.y, s); S.hist = s.y; } else if (m.id === jobId) { years.set(s.y, s); S.ownTo = s.y; if (S.follow && !S.play && S.mode === 'zeit') { } }
    tlDirty = true; return; }
  if (m.t === 'done') { if (S.pendingSeason) { const f = S.pendingSeason; S.pendingSeason = null; f(); } return; }
  if (m.t === 'season' && m.id === jobId) { S.season = m; S.seasonBusy = false; m.snaps.forEach(q => q.season = m); tlDirty = true; stateOf(); if (S.hist < info.yEnd && !isOwn()) resumeHist(); }
}
const resumeHist = () => { if (S.hist < info.yEnd) W.postMessage({ t: 'history', from: S.hist, to: info.yEnd, id: ++jobId }); };
function askSeason() { S.seasonBusy = true; W.postMessage({ t: 'season', y: S.sy, id: ++jobId, ov: S.own && (S.sy > S.ownFrom || S.seasonOwn) ? S.own : null }); tlDirty = true; }

// ---------- Zustand zur Anzeige
function stateOf() {
  let A, B, t; if (S.mode === 'zeit') { const lo = info.y0, hi = Math.max(lo, yMax()); S.pos = Math.max(lo, Math.min(hi, S.pos)); const a = Math.floor(S.pos), b = Math.min(hi, a + 1); A = near(a); B = years.get(b) || A; t = S.pos - a; if (A.y !== a) t = 0; }
  else { if (!S.season) return; const q = S.season.snaps, i = Math.min(23, Math.floor(S.spos)); A = q[i]; B = q[i + 1]; t = S.spos - i; }
  if (!A) return; R.setState(A, B, t); S.A = A; S.B = B; S.t = t; readouts(); profDirty = true;
}
const near = y => { if (years.has(y)) return years.get(y); for (let d = 1; d < 200; d++) { if (years.has(y + d)) return years.get(y + d); if (years.has(y - d)) return years.get(y - d); } };
const mx = k => S.A.s[k] * (1 - S.t) + S.B.s[k] * S.t;
function dateOf(sp) { let d = sp / 24 * 365, m = 0; while (m < 11 && d >= DIM[m]) d -= DIM[m++]; return { m, d: Math.min(DIM[m], Math.floor(d) + 1), y: m < 3 ? S.sy - 1 : S.sy }; }
const hTxt = z => z >= 3725 ? 'über 3\u202f700 m' : z <= 2010 ? 'bis ins Tal' : nf(Math.round(z / 5) * 5) + ' m';
let lastR = '';
function readouts() {
  const ela = S.mode === 'jahr' ? S.season.snaps[24].s.ela : mx('ela'), sl = S.mode === 'zeit' ? ela : mx('sl'); S.elaV = ela; S.slV = sl; const key = [S.mode, S.pos.toFixed(2), S.spos.toFixed(2), S.sy, ela | 0, sl | 0].join(); if (key === lastR) return; lastR = key;
  R.o.elFix = S.mode === 'jahr' ? S.season.snaps[24].el : null; $('vE').textContent = hTxt(ela); $('vS').textContent = S.mode === 'zeit' ? hTxt(ela) : hTxt(sl);
  S.same = S.mode === 'zeit' || Math.abs(sl - ela) < 25; $('nS').textContent = S.mode === 'zeit' ? 'Gezeigt ist der Spätsommer: Die Schneegrenze steht am höchsten und zeigt die Gleichgewichtslinie an.' : sl < ela - 25 ? 'Die Schneegrenze steigt bis Ende September zur Gleichgewichtslinie dieses Jahres (rot) auf.' : 'Höchster Stand der Schneegrenze: Sie zeigt jetzt die Gleichgewichtslinie an.';
  if (S.mode === 'zeit') { const y = Math.round(S.pos); $('wB').textContent = y; $('wS').textContent = isOwn() && y > S.ownFrom ? 'eigenes Klima, Jahr ' + (y - S.ownFrom) : 'gemessenes Klima'; }
  else { const d = dateOf(S.spos); $('wB').textContent = d.d + '. ' + MON[d.m] + ' ' + d.y; const T = S.season.T[d.m] - (1900 - 3160) * -info.P[0] * -1; $('wS').textContent = 'Haushaltsjahr ' + (S.sy - 1) + '/' + String(S.sy).slice(2) + (S.season.snaps && S.own && (S.sy > S.ownFrom || S.seasonOwn) ? ', eigenes Klima' : ''); }
  if (!S.own && !S.pend) { const i = Math.min(info.nyears - 1, Math.max(0, (S.mode === 'zeit' ? Math.round(S.pos) : S.sy) - info.y0)), c = S.cl[i]; $('rT').value = c[0]; $('rP').value = c[1] * 100; $('oT').textContent = nf(S.refM + c[0], 1) + ' °C'; $('oP').textContent = sg(c[1] * 100, 0) + ' %'; }
  const bl = S.mode === 'jahr' ? 'Bilanz bisher' : 'Jahresbilanz', st = [['Länge', nf(mx('len'), 1) + ' km'], ['Fläche', nf(mx('area'), 1) + ' km²'], ['Volumen', nf(mx('vol'), 2) + ' km³'], ['Größte Dicke', nf(mx('hmax')) + ' m'], ['Zungenende', nf(Math.round(mx('tz') / 10) * 10) + ' m'], [bl, sg(mx('b'), 1) + ' m']];
  $('stats').innerHTML = st.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}

// ---------- Zeitleiste (zugleich Diagramm: Höhe über Zeit)
let tlDirty = true, profDirty = true; const css = { ink: '#f3f6f9', ink2: '#b4c0cb', e: '#ff4348', s: '#3aa4ff' };
function ctx2(c) { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.font = '13px system-ui,-apple-system,"Segoe UI",sans-serif'; return [x, w, h]; }
const TL = { l: 52, r: 10, z0: 2200, z1: 3700 };
function drawTL() {
  const [x, w, h] = ctx2($('tl')), l = TL.l, r = w - TL.r, b = h - 19, Y = z => 4 + (TL.z1 - Math.max(TL.z0, Math.min(TL.z1, z))) / (TL.z1 - TL.z0) * (b - 4); x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillStyle = css.ink2;
  for (const z of [2500, 3000, 3500]) { x.fillText(nf(z), l - 8, Y(z)); } let px;
  if (S.mode === 'zeit') { const a = info.y0, e = yEndGoal(), X = y => l + (y - a) / (e - a) * (r - l); TL.X = X; TL.inv = p => a + (p - l) / (r - l) * (e - a); const last = yMax();
    x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(l, 4, r - l, b - 4); const pts = []; for (let y = a; y <= last; y++) { const s = years.get(y); if (s) pts.push([X(y), Y(s.s.ela), Y(s.s.tz), y]); }
    const run = (k) => { let pen = 0, py = 0; for (const p of pts) { if (!pen || p[3] - py > 1) x.moveTo(p[0], p[k]); else x.lineTo(p[0], p[k]); pen = 1; py = p[3]; } };
    const segs = []; for (const p of pts) { const q = segs[segs.length - 1]; if (q && p[3] - q[q.length - 1][3] === 1) q.push(p); else segs.push([p]); }
    for (const q of segs) { const f = (c, k0, k1) => { x.fillStyle = c; x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], k0 ? p[k0] : 4)); for (let i = q.length - 1; i >= 0; i--) x.lineTo(q[i][0], Math.max(q[i][k1], k0 ? q[i][k0] : 4)); x.fill(); }; f('rgba(105,175,255,.40)', 0, 1); f('rgba(255,150,90,.36)', 1, 2); }
    x.beginPath(); run(2); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.4; x.stroke(); x.beginPath(); run(1); x.strokeStyle = css.e; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#fff'; for (const o of info.obs) if (o[2] && o[0] <= last && !(isOwn() && o[0] > S.ownFrom)) { x.beginPath(); x.arc(X(o[0]), Y(o[2]), 1.9, 0, 7); x.fill(); }
    x.textAlign = 'center'; x.fillStyle = css.ink2; const sp = (e - a) / Math.max(4, (r - l) / 90), dd = [10, 20, 25, 50].find(v => v >= sp) || 50; for (let y = Math.ceil(a / dd) * dd; y <= e; y += dd) if (X(y) < r - 12 && X(y) > l + 10) { x.fillText(y, X(y), h - 7); x.fillRect(X(y), b, 1, 4); }
    if (isOwn()) { x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(X(S.ownFrom), 4, 1, b - 4); }
    if (w > 700) { x.textAlign = 'left'; x.font = '600 13px system-ui,-apple-system,"Segoe UI",sans-serif'; x.fillStyle = '#d6eaff'; x.fillText('Nährgebiet', l + 8, 13); x.fillStyle = '#ffd9c2'; const q = years.get(a + 8); if (q && Y(q.s.ela) < b - 26) x.fillText('Zehrgebiet', l + 8, b - 10); }
    px = X(S.pos);
  } else { const X = s => l + s / 24 * (r - l); TL.X = X; TL.inv = p => (p - l) / (r - l) * 24; const q = S.season; let c = 0;
    x.fillStyle = 'rgba(130,150,165,.42)'; x.fillRect(l, 4, r - l, b - 4);
    if (q) { x.beginPath(); x.moveTo(l, 4); q.snaps.forEach((s, i) => x.lineTo(X(i), Y(s.s.sl))); x.lineTo(r, 4); x.fillStyle = 'rgba(240,247,253,.88)'; x.fill(); x.beginPath(); q.snaps.forEach((s, i) => x[i ? 'lineTo' : 'moveTo'](X(i), Y(s.s.sl))); x.strokeStyle = '#04203f'; x.lineWidth = 5; x.stroke(); x.strokeStyle = css.s; x.lineWidth = 2.8; x.stroke();
      const ey = Y(q.snaps[24].s.ela); x.strokeStyle = '#fff'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(l, ey); x.lineTo(r, ey); x.stroke(); x.strokeStyle = css.e; x.lineWidth = 2.4; x.stroke(); }
    for (let m = 0; m < 12; m++) { const x0 = X(c / 365 * 24); c += DIM[m]; const x1 = X(c / 365 * 24); x.fillStyle = 'rgba(10,20,32,.35)'; if (m) x.fillRect(x0, 4, 1, b - 4); x.fillStyle = css.ink2; x.textAlign = 'center'; x.fillText(x1 - x0 > 74 ? MON[m] : x1 - x0 > 30 ? MON[m].slice(0, 3) : MON[m][0], (x0 + x1) / 2, h - 7); }
    if (w > 700 && q) { x.textAlign = 'left'; x.font = '600 13px system-ui,-apple-system,"Segoe UI",sans-serif'; x.fillStyle = '#24425e'; x.fillText('Schnee', X(8), 15); x.fillStyle = '#e8eef3'; if (Y(q.snaps[22].s.sl) < b - 20) { x.textAlign = 'right'; x.fillText('schneefreies Eis', r - 8, b - 9); } }
    if (S.seasonBusy) { x.fillStyle = 'rgba(14,21,30,.55)'; x.fillRect(l, 4, r - l, b - 4); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText('Jahr wird berechnet …', (l + r) / 2, h / 2 - 8); } px = X(S.spos); }
  x.fillStyle = '#fff'; x.fillRect(px - 1.5, 0, 3, b + 3); x.beginPath(); x.arc(px, 6, 6, 0, 7); x.fill(); $('tl').setAttribute('aria-valuetext', $('wB').textContent); tlDirty = false;
}

// ---------- Längsprofil
function drawProf() {
  profDirty = false; if (!S.prof || !$('pc').clientWidth) return; const [x, w, h] = ctx2($('pc')), L = D.line, s = S.t > .5 ? S.B : S.A, n = Math.min(L.n - 1, 262), l = 48, r = w - 8, b = h - 20, z0 = 2150, z1 = 3700, X = i => l + L.s[i] / L.s[n] * (r - l), Y = z => 6 + (z1 - z) / (z1 - z0) * (b - 6); const g = [], t = [], v = [];
  for (let i = 0; i <= n; i++) { const G = R.ground(L.x[i], L.y[i]), T = R.top(L.x[i], L.y[i]); g.push(G); t.push(T - G > 2 ? T : G); }
  for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) g[i] = Math.min(t[i], (g[i - 1] + g[i] * 2 + g[i + 1]) / 4);
  x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillStyle = css.ink2; for (const z of [2500, 3000, 3500]) { x.fillText(nf(z), l - 7, Y(z)); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(l, Y(z), r - l, 1); x.fillStyle = css.ink2; }
  const path = (a, c) => { x.beginPath(); x.moveTo(X(0), Y(a[0])); for (let i = 1; i <= n; i++) x.lineTo(X(i), Y(a[i])); if (c) { for (let i = n; i >= 0; i--) x.lineTo(X(i), Y(c[i])); x.closePath(); } };
  path(t, g); const gr = x.createLinearGradient(0, Y(3500), 0, Y(2300)); gr.addColorStop(0, '#d8ecf8'); gr.addColorStop(1, '#7db6d6'); x.fillStyle = gr; x.fill(); x.beginPath(); path(g); x.lineTo(r, b); x.lineTo(l, b); x.closePath(); x.fillStyle = '#5b524a'; x.fill();
  // Schnee und Firn (überhöht), Fließpfeile
  x.lineWidth = 4; x.strokeStyle = '#fff'; x.beginPath(); let on = 0; for (let i = 0; i <= n; i++) { if (t[i] > S.slV && t[i] - g[i] > 2) { x[on ? 'lineTo' : 'moveTo'](X(i), Y(t[i]) - 2); on = 1; } else on = 0; } x.stroke();
  x.fillStyle = x.strokeStyle = 'rgba(16,58,92,.85)'; x.lineWidth = 1.4; for (let i = 18; i < n; i += 26) if (t[i] - g[i] > 28 && t[i + 9] - g[i + 9] > 12) { const a = (t[i] + g[i]) / 2, c = (t[i + 9] + g[i + 9]) / 2, up = t[i] < S.elaV ? 5 : -5, x0 = X(i), x1 = X(i + 9), y0 = Y(a), y1 = Y(c + up); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); const q = Math.atan2(y1 - y0, x1 - x0); x.beginPath(); x.moveTo(x1 + 3 * Math.cos(q), y1 + 3 * Math.sin(q)); x.lineTo(x1 - 5 * Math.cos(q - .5), y1 - 5 * Math.sin(q - .5)); x.lineTo(x1 - 5 * Math.cos(q + .5), y1 - 5 * Math.sin(q + .5)); x.fill(); }
  const mark = (z, c, o, lab, dy) => { if (z > z1 || z < z0) return; x.strokeStyle = o; x.lineWidth = 4.5; x.beginPath(); x.moveTo(l, Y(z)); x.lineTo(r, Y(z)); x.stroke(); x.strokeStyle = c; x.lineWidth = 2.4; x.stroke(); x.font = '600 13px system-ui,-apple-system,"Segoe UI",sans-serif'; x.textAlign = 'right'; x.lineWidth = 4; x.strokeStyle = 'rgba(14,21,30,.9)'; x.strokeText(lab, r - 4, Y(z) + dy); x.fillStyle = o === '#fff' ? '#ff9a9c' : '#8ecbff'; x.fillText(lab, r - 4, Y(z) + dy); };
  if (S.lines.s && !S.same) mark(S.slV, css.s, '#04203f', 'Schneegrenze', S.slV < S.elaV ? 11 : -11); if (S.lines.e) mark(S.elaV, css.e, '#fff', 'ELA', S.slV < S.elaV || S.same ? -11 : 11);
  x.font = '13px system-ui,-apple-system,"Segoe UI",sans-serif'; x.textAlign = 'center'; x.fillStyle = css.ink2; for (let k = 0; k <= 8; k += 2) { const p = l + k * 1000 / L.s[n] * (r - l); if (p < r - 14) x.fillText(k ? k + ' km' : '0', p, h - 8); }
}

// ---------- Beschriftung im Raum
const TERMS = { naehr: ['Nährgebiet', 'Oberhalb der Gleichgewichtslinie fällt im Jahr mehr Schnee, als schmilzt. Der Schnee wird unter seiner eigenen Last zu Firn und nach etwa zehn Jahren zu Gletschereis.'], zehr: ['Zehrgebiet', 'Unterhalb der Gleichgewichtslinie schmilzt mehr Eis, als liegen bleibt. Nur der Nachschub von oben hält die Zunge am Leben.'], zunge: ['Gletscherzunge', 'Hier endet der Gletscher. Fließt weniger Eis nach, als abschmilzt, zieht sich das Zungenende zurück.'], spalt: ['Gletscherspalten', 'Spalten reißen quer zur stärksten Dehnung auf: an Steilstufen quer zur Fließrichtung, am Rand schräg gegen die Fließrichtung, weil die Mitte schneller fließt.'], vorfeld: ['Gletschervorfeld', 'Diese Fläche war um 1850 noch von Eis bedeckt. Zurück bleiben Schutt, geschliffener Fels und die Wälle der Seitenmoränen.'], mor: ['Seitenmoräne', 'Schutt von den Talhängen und vom Untergrund, den der Gletscher an seinem Rand abgelagert hat. Der Wall zeigt, wie hoch das Eis einmal stand.'], ela: ['Gleichgewichtslinie (ELA)', 'Auf dieser Höhe gleichen sich Schneezuwachs und Schmelze über das Haushaltsjahr (Oktober bis September) genau aus. ELA steht für „equilibrium line altitude“.'], sl: ['Schneegrenze', 'Untere Grenze der geschlossenen Schneedecke auf dem Gletscher. Sie steigt vom Frühjahr bis Ende September an. Ihre höchste Lage zeigt die Gleichgewichtslinie.'] };
const LB = {}; function label(id, cls, html) { let o = LB[id]; if (!o) { const e = document.createElement('div'), d = document.createElement('div'); e.className = 'lb ' + cls; d.className = 'ld'; $('labels').append(d, e); o = LB[id] = { e, d }; if (TERMS[id]) e.onclick = ev => { ev.stopPropagation(); popText(ev.clientX, ev.clientY, TERMS[id][0], TERMS[id][1]); }; } if (o.h !== html) { o.e.innerHTML = o.h = html; o.w = 0; } return o; }
function lineAt(z) { const L = D.line; let tip = S.A.s.tip; for (let i = tip; i >= 0; i--) if (R.top(L.x[i], L.y[i]) >= z) return i; return -1; }
let anchors = [], anKey = '', hidK = 0;
function calcAnchors() {
  const L = D.line; let a = []; const at = (i, off) => { const j = Math.max(3, Math.min(L.n - 4, i)), tx = L.x[j + 3] - L.x[j - 3], ty = L.y[j + 3] - L.y[j - 3], l = Math.hypot(tx, ty); return [L.x[j] - ty / l * off, L.y[j] + tx / l * off]; };
  if (S.lines.e) { const i = lineAt(S.elaV); if (i > 0) a.push({ id: 'ela', c: 'e', p: at(i, 0), h: 78, t: 'Gleichgewichtslinie <small>' + hTxt(S.elaV) + '</small>' }); else a.push({ id: 'ela', c: 'e', p: [L.x[4], L.y[4]], h: 78, t: (S.elaV > 3600 ? 'Gleichgewichtslinie über dem Gletscher <small>' : 'Gleichgewichtslinie <small>') + hTxt(S.elaV) + '</small>' }); }
  if (S.lines.s && !S.same) { const i = lineAt(S.slV); if (i > 0) a.push({ id: 'sl', c: 's', p: at(i, 0), h: 44, t: 'Schneegrenze <small>' + hTxt(S.slV) + '</small>' }); }
  if (S.terms) { const tip = S.A.s.tip, e = Math.max(0, lineAt(S.elaV)); a.push({ id: 'zunge', c: '', p: at(tip, 0), h: 34, t: 'Gletscherzunge' }); if (e > 24) a.push({ id: 'naehr', c: '', p: at(e * .42 | 0, -150), h: 26, t: 'Nährgebiet' }); if (tip - e > 24) a.push({ id: 'zehr', c: '', p: at((tip + e) / 2 | 0, 0), h: 26, t: 'Zehrgebiet' });
    if (tip < 215) a.push({ id: 'vorfeld', c: '', p: at((tip + 243) / 2 | 0, 0), h: 26, t: 'Gletschervorfeld' }); a.push({ id: 'mor', c: '', p: S.morP || (S.morP = findMor()), h: 30, t: 'Seitenmoräne' }); const sp = findSpalt(); if (sp) a.push({ id: 'spalt', c: '', p: sp, h: 30, t: 'Spalten' }); }
  for (const p of info.peaks) a.push({ id: 'pk' + p[0], c: 'pk', p: [p[1], p[2]], h: 16, t: p[0] + ' ' + nf(p[3]) + ' m' }); if (R.o.cut === 1) a = a.filter(q => sideOf(q.p) < 40); if (R.o.cut === 2) a = a.filter(q => (q.p[0] * R.plane[0] + q.p[1] * R.plane[1]) / 1000 < R.plane[2] + .03); for (const q of a) q.z = R.top(q.p[0], q.p[1]) + (S.sec === 0 && R.o.lift && !/^pk|mor|vor/.test(q.id) ? R.o.lift : 0); anchors = a;
}
function sideOf(p) { let bd = 1e18, sg = 1; const Q = R.linePts; for (let i = 0; i < Q.length - 1; i++) { const [ax, ay] = Q[i], [bx, by] = Q[i + 1], ux = bx - ax, uy = by - ay; let t = ((p[0] - ax) * ux + (p[1] - ay) * uy) / (ux * ux + uy * uy); t = Math.max(0, Math.min(1, t)); const d = Math.hypot(p[0] - ax - ux * t, p[1] - ay - uy * t); if (d < bd) { bd = d; sg = ux * (p[1] - ay) - uy * (p[0] - ax) > 0 ? 1 : -1; } } return bd * sg; }
function findMor() { const L = D.line; let best = null, bv = -1; for (let i = 150; i < 225; i += 3) for (const sd of [-1, 1]) { const tx = L.x[i + 3] - L.x[i - 3], ty = L.y[i + 3] - L.y[i - 3], l = Math.hypot(tx, ty); for (let o = 160; o < 620; o += 10) { const f = q => R.ground(L.x[i] - ty / l * q * sd, L.y[i] + tx / l * q * sd), c = 2 * f(o) - f(o - 40) - f(o + 40); if (c > bv) { bv = c; best = [L.x[i] - ty / l * o * sd, L.y[i] + tx / l * o * sd]; } } } return best; }
function findSpalt() { const s = S.A, NX = D.NX, L = D.line; let b = 0, p = null; const dc = c => { const x = (c - 128) / 127; return Math.sign(x) * x * x * 300; }; for (let i = 20; i < s.s.tip - 14; i += 2) for (let o = -3; o <= 3; o++) { const x = Math.floor(L.x[i] / D.DX) + o, y = Math.floor(L.y[i] / D.DX), k = (y * NX + x) * 4, g = q => dc(s.t1[q]); if (x < 2 || y < 2 || y > D.NY - 3) continue; const ex = (g(k + 4) - g(k - 4)) / 150, ey = (dc(s.t1[k + NX * 4 + 1]) - dc(s.t1[k - NX * 4 + 1])) / 150, xy = (g(k + NX * 4) - g(k - NX * 4) + dc(s.t1[k + 5]) - dc(s.t1[k - 3])) / 300, e1 = (ex + ey) / 2 + Math.hypot((ex - ey) / 2, xy); if (e1 > b) { b = e1; p = [(x + .5) * D.DX, (y + .5) * D.DX]; } } return b > .02 ? p : null; }
function drawLabels() {
  const w = innerWidth, h = innerHeight, seen = {}, used = []; hidK++;
  const boxes = $('ui').hidden ? [] : ['head', 'side', 'prof', 'foot', 'tools'].map(k => $(k)).filter(e => !e.hidden && e.offsetWidth).map(e => e.getBoundingClientRect()); const order = anchors.map((a, i) => ({ a, i })); for (const { a } of order) { const o = label(a.id, a.c, a.t), [u, v, d] = R.project(a.p[0], a.p[1], a.z); seen[a.id] = 1; if (!o.w) { o.w = o.e.offsetWidth; o.hh = o.e.offsetHeight; }
    if (hidK % 6 === 0 || o.hid === undefined) o.hid = R.hidden(a.p[0], a.p[1], a.z) && !/^(ela|sl)$/.test(a.id) || (R.o.cut === 1 && a.c === 'pk'); const x = u * w, y = v * h; let H = a.h, X = x - o.w / 2, Y0; for (let t = 0; t < 7; t++) { Y0 = y - H - o.hh; const c = used.find(r => X < r[0] + r[2] + 4 && X + o.w > r[0] - 4 && Y0 < r[1] + r[3] + 3 && Y0 + o.hh > r[1] - 3); if (!c) break; H = y - c[1] + 5; }
    const under = boxes.some(q => X < q.right && X + o.w > q.left && Y0 < q.bottom && Y0 + o.hh > q.top), vis = !under && !o.hid && d > 0 && x > -40 && x < w + 40 && y > 0 && y < h + 20 && Y0 > -30 && H < 260; X = Math.max(6, Math.min(w - o.w - 6, X)); if (vis) used.push([X, Y0, o.w, o.hh]); o.e.style.transform = `translate(${X.toFixed(1)}px,${Y0.toFixed(1)}px)`; o.d.style.transform = `translate(${(x - 1).toFixed(1)}px,${(y - H).toFixed(1)}px)`; o.d.style.height = Math.max(0, H) + 'px'; o.e.style.opacity = o.d.style.opacity = vis ? 1 : 0; o.e.style.pointerEvents = vis && a.c !== 'pk' ? 'auto' : 'none'; }
  for (const k in LB) if (!seen[k]) { LB[k].e.style.opacity = LB[k].d.style.opacity = 0; LB[k].e.style.pointerEvents = 'none'; }
}
function place(x, y) { const p = $('pop'); p.hidden = false; const w = p.offsetWidth, h = p.offsetHeight; p.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px'; p.style.top = Math.max(8, Math.min(innerHeight - h - 8, y - h - 12 < 8 ? y + 16 : y - h - 12)) + 'px'; }
function popText(x, y, t, s) { $('pop').innerHTML = `<b>${t}</b>${s}`; place(x, y); }
function probe(cx, cy) {
  const q = R.pick(cx / innerWidth, cy / innerHeight); if (!q) { $('pop').hidden = true; return; } const X = q.p[0] * 1000, Y = q.p[2] * 1000, g = R.ground(X, Y), T = R.top(X, Y), s = S.t > .5 ? S.B : S.A, k = (Math.min(D.NY - 1, Y / D.DX | 0) * D.NX + Math.min(D.NX - 1, X / D.DX | 0)) * 4, dc = c => { const v = (c - 128) / 127; return v * v * 300; }, th = T - g, r = [['Meereshöhe', nf(T) + ' m']];
  if (th > 2) { r.push(['Eisdicke', nf(th) + ' m'], ['Fließbewegung', nf(Math.hypot(dc(s.t1[k]), dc(s.t1[k + 1]))) + ' m im Jahr'], [S.mode === 'jahr' ? 'Bilanz seit Oktober' : 'Jahresbilanz', sg(s.t1[k + 3] / 255 * 12 - 8, 1) + ' m']); } const zi = Math.max(0, Math.min(79, Math.round((T - 2000) / 25))), sn = s.lut[(2 * 80 + zi) * 4]; if (sn > .02) r.push(['Schneehöhe etwa', nf(sn / (S.mode === 'jahr' && S.spos < 14 ? .32 : .48), 1) + ' m']);
  $('pop').innerHTML = `<b>${th > 2 ? 'Gletscher' : 'Eisfreies Gelände'}</b><dl>${r.map(a => `<dt>${a[0]}</dt><dd>${a[1]}</dd>`).join('')}</dl>`; place(cx, cy);
}

// ---------- Kamera
const cam = {}, goal = {}; const VIEWS = { uebersicht: ['Übersicht', [5.75, 2.72, 5.4], 11.2, 1.62, .60], zunge: ['Gletscherzunge', null, 2.9, 1.75, .40], linie: ['Gleichgewichtslinie', null, 4.2, 1.35, .55], naehr: ['Nährgebiet', [3.9, 3.05, 6.7], 5.6, 1.5, .5], oben: ['Von oben', [6.4, 2.7, 5.3], 17, 0, 1.5] };
function viewOf(k) { const v = VIEWS[k], L = D.line; let t = v[1]; if (k === 'zunge') { const i = Math.max(0, S.A.s.tip - 8); t = [L.x[i] / 1000, R.top(L.x[i], L.y[i]) / 1000, L.y[i] / 1000]; } if (k === 'linie') { const i = Math.max(12, lineAt(S.elaV)); t = [L.x[i] / 1000, R.top(L.x[i], L.y[i]) / 1000, L.y[i] / 1000]; } const as = innerWidth / innerHeight; return { x: t[0], y: t[1], z: t[2], d: v[2] * (as < 1 ? 1.35 : 1), yaw: v[3], pitch: v[4] }; }
function go(k, now) { const g = viewOf(k); while (g.yaw - cam.yaw > Math.PI) g.yaw -= 2 * Math.PI; while (g.yaw - cam.yaw < -Math.PI) g.yaw += 2 * Math.PI; Object.assign(goal, g); if (now || calm) { Object.assign(cam, g); S.camDirty = 1; } S.fly = 1; }
function clampGoal() { goal.pitch = Math.max(.06, Math.min(1.54, goal.pitch)); goal.d = Math.max(.6, Math.min(30, goal.d)); goal.x = Math.max(0, Math.min(R.W / 1000, goal.x)); goal.z = Math.max(0, Math.min(R.H / 1000, goal.z)); }
function camStep(dt) {
  const k = 1 - Math.exp(-dt * (S.fly ? 3.2 : 14)); let mv = 0; for (const a of ['x', 'y', 'z', 'yaw', 'pitch']) { const d = goal[a] - cam[a]; mv += Math.abs(d); cam[a] += d * k; } { const d = Math.log(goal.d / cam.d); mv += Math.abs(d); cam.d *= Math.exp(d * k); }
  if (mv < 1e-4) { if (S.fly) S.fly = 0; if (mv > 0) Object.assign(cam, goal); else if (!S.camDirty) return false; } S.camDirty = 0; Object.assign(R.cam, { t: [cam.x, cam.y, cam.z], d: cam.d, yaw: cam.yaw, pitch: cam.pitch });
  for (let i = 0; i < 8; i++) { R.camera(); const e = R.eye, X = e[0] * 1000, Y = e[2] * 1000; if (X < 0 || Y < 0 || X > R.W || Y > R.H) break; const need = (R.top(X, Y) + 45 + (R.o.lift || 0)) / 1000; if (e[1] >= need) break; R.cam.pitch += .035; if (!S.fly) { cam.pitch = R.cam.pitch; goal.pitch = Math.max(goal.pitch, cam.pitch); } } R.dirty = true; return true;
}
function zoomAt(cx, cy, f) { const q = R.pick(cx / innerWidth, cy / innerHeight), nd = Math.max(.6, Math.min(30, goal.d * f)), r = nd / goal.d; S.fly = 0; if (q) { goal.x = q.p[0] + (goal.x - q.p[0]) * r; goal.y = q.p[1] + (goal.y - q.p[1]) * r; goal.z = q.p[2] + (goal.z - q.p[2]) * r; } goal.d = nd; clampGoal(); }
function pan(dx, dy) { const s = goal.d * 2 * Math.tan(R.fov * Math.PI / 360) / innerHeight, c = Math.cos(goal.yaw), n = Math.sin(goal.yaw), fy = dy * s / Math.max(.35, Math.sin(goal.pitch)); goal.x -= dx * s * c + fy * n; goal.z -= -dx * s * n + fy * c; S.fly = 0; clampGoal(); goal.y += (R.top(goal.x * 1000, goal.z * 1000) / 1000 - goal.y) * .25; }
function controls() {
  const c = $('gl'), P = new Map(); let mv = 0, lp = 0, pd = 0, pm = null, t0 = 0;
  c.addEventListener('pointerdown', e => { c.focus({ preventScroll: true }); c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); mv = P.size > 1 ? 99 : 0; t0 = performance.now(); pd = 0; pm = null; c.classList.add('d'); $('pop').hidden = true; });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 1) { mv += Math.abs(dx) + Math.abs(dy); if (mv < 5) return; if (e.buttons & 6 || e.shiftKey || e.ctrlKey) pan(dx, dy); else { S.fly = 0; goal.yaw -= dx * .0055; goal.pitch += dy * .0045; clampGoal(); } }
    else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (pd) { zoomAt(m[0], m[1], pd / d); pan(m[0] - pm[0], m[1] - pm[1]); let r = an - pm[2]; if (r > 3) r -= 2 * Math.PI; if (r < -3) r += 2 * Math.PI; goal.yaw += r; } pd = d; pm = [...m, an]; } });
  const up = e => { if (!P.delete(e.pointerId)) return; pd = 0; if (!P.size) { c.classList.remove('d'); const n = performance.now(); if (e.type === 'pointerup' && mv < 5 && n - t0 < 500) { if (n - lp < 320) { const q = R.pick(e.clientX / innerWidth, e.clientY / innerHeight); if (q) { goal.x = q.p[0]; goal.y = q.p[1]; goal.z = q.p[2]; goal.d = Math.max(.6, goal.d * .5); S.fly = 1; } $('pop').hidden = true; lp = 0; } else { lp = n; probe(e.clientX, e.clientY); } } } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('wheel', e => { e.preventDefault(); $('pop').hidden = true; zoomAt(e.clientX, e.clientY, Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? .012 : .0032))); }, { passive: false });
  const tl = $('tl'); let was = false; const seek = e => { const r = tl.getBoundingClientRect(), v = TL.inv(e.clientX - r.left); if (S.mode === 'zeit') S.pos = Math.max(info.y0, Math.min(yMax(), v)); else S.spos = Math.max(0, Math.min(24, v)); tlDirty = true; stateOf(); }; tl.addEventListener('pointerdown', e => { tl.setPointerCapture(e.pointerId); was = S.play; play(false); S.drag = true; seek(e); }); tl.addEventListener('pointermove', e => S.drag && seek(e)); const end = () => { if (!S.drag) return; S.drag = false; if (S.mode === 'zeit') { S.pos = Math.round(S.pos); stateOf(); tlDirty = true; } if (was) play(true); }; tl.addEventListener('pointerup', end); tl.addEventListener('pointercancel', end);
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || $('dlg').open) return; const inp = e.target.tagName === 'INPUT', k = e.key; if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(!S.play); } else if ((k === 'ArrowLeft' || k === 'ArrowRight') && !inp) { e.preventDefault(); play(false); const d = k === 'ArrowLeft' ? -1 : 1; if (S.mode === 'zeit') S.pos = Math.round(S.pos) + d * (e.shiftKey ? 10 : 1); else S.spos = Math.max(0, Math.min(24, Math.round(S.spos * 2) / 2 + d * .5)); stateOf(); tlDirty = true; } else if ('1234'.includes(k)) setView(+k - 1); else if (k === 'h') hide(true); else if (k === 'Escape') { hide(false); $('pop').hidden = true; } else if (k === 'f') full(); else if (k === 'r') go('uebersicht'); else if (k === 'l') toggle('long'); else if (k === 'q') toggle('cross'); else if (k === 'g') toggle('lift'); else if (k === '+' ) zoomAt(innerWidth / 2, innerHeight / 2, .75); else if (k === '-') zoomAt(innerWidth / 2, innerHeight / 2, 1.33); });
}

// ---------- Bedienfelder
const VM = [['Natürlich'], ['Eisdicke', '0', '125', '250 m'], ['Bewegung', '0', '20', '80 m im Jahr'], ['Massenbilanz', '−6', '−3', '±0', '+2 m']];
function setView(i) { R.o.mode = i; R.dirty = true; [...$('view').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('leg').hidden = !i; if (i) { const c = $('lc'); c.width = 300; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 300, 0), r = R.ramps[i - 1]; r.forEach((q, k) => g.addColorStop(k / (r.length - 1), q)); x.fillStyle = g; x.fillRect(0, 0, 300, 10); $('ls').innerHTML = VM[i].slice(1).map(t => `<span>${t}</span>`).join(''); if (i === 3) $('ls').innerHTML = '<span>Schmelze −6 m</span><span>±0</span><span>Zuwachs +2 m</span>'; } }
const TOG = { terms: ['Fachbegriffe', () => S.terms, v => S.terms = v], zones: ['Nähr- und Zehrgebiet einfärben', () => R.o.zones > 0, v => R.o.zones = v ? .75 : 0], long: ['Längsschnitt', () => R.o.cut === 1, v => { R.o.cut = v ? 1 : 0; if (v) { goal.yaw = near2(.42); goal.pitch = .34; goal.d = Math.max(6, Math.min(goal.d, 10.5)); goal.x = 5.6; goal.z = 5.6; goal.y = 2.7; S.fly = 1; } }], cross: ['Querschnitt', () => R.o.cut === 2, v => { R.o.cut = v ? 2 : 0; if (v) crossView(); }], lift: ['Gletscher vom Felsbett abheben', () => S.liftT > 0, v => S.liftT = v ? 620 : 0], prof: ['Längsprofil anzeigen', () => S.prof, v => { S.prof = v; $('prof').hidden = !v; profDirty = true; }] };
const near2 = a => { while (a - goal.yaw > Math.PI) a -= 2 * Math.PI; while (a - goal.yaw < -Math.PI) a += 2 * Math.PI; return a; };
function crossView() { R.setCross(+$('rC').value); const [x, y, nx, ny] = R.crossAt; goal.x = x / 1000; goal.z = y / 1000; goal.y = R.top(x, y) / 1000; goal.yaw = near2(Math.atan2(nx, ny) + .35); goal.pitch = .42; goal.d = 4.4; S.fly = 1; }
function toggle(k) { const t = TOG[k]; t[2](!t[1]()); syncTog(); R.dirty = true; calcAnchors(); profDirty = true; }
function syncTog() { [...$('tog').children].forEach(b => b.setAttribute('aria-pressed', TOG[b.dataset.k][1]())); $('crossB').hidden = R.o.cut !== 2; $('cE').setAttribute('aria-pressed', !!S.lines.e); $('cS').setAttribute('aria-pressed', !!S.lines.s); }
function play(v) { if (v && S.mode === 'zeit' && S.pos >= yEndGoal() - .01) S.pos = isOwn() ? S.ownFrom : info.y0; if (v && S.mode === 'jahr' && S.spos >= 23.99) S.spos = 0; S.play = v; $('pi').setAttribute('d', v ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l14 8-14 8z'); $('play').setAttribute('aria-label', v ? 'Pause' : 'Abspielen'); }
const SP = [['½×', .5], ['1×', 1], ['2×', 2]];
function setMode(m) {
  if (m === S.mode) return; S.mode = m; play(false); [...$('mode').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); $('ystep').hidden = m !== 'jahr'; lastR = '';
  if (m === 'jahr') { S.sy = Math.max(info.y0 + 1, Math.round(S.pos)); S.seasonOwn = false; S.season = null; S.spos = 13; askSeason(); } else { if (S.seasonOwn && S.own) { S.pos = S.sy - 1; const o = S.own; S.own = null; startOwn(o); } else { S.pos = S.sy; if (S.hist < info.yEnd && !isOwn()) resumeHist(); } S.seasonOwn = false; stateOf(); } tlDirty = true;
}
let clT = 0;
function climText() {
  const o = S.own, m = info.refT.reduce((a, b) => a + b) / 12 + info.vent, dT = +$('rT').value, dP = +$('rP').value; if (o) { $('oT').textContent = nf(m + dT, 1) + ' °C'; $('oP').textContent = sg(dP, 0) + ' %'; } $('nK').textContent = o ? `${sg(dT, 1)} °C und ${sg(dP, 0)} % gegenüber 1961–1990.` : 'Die Regler zeigen das gemessene Klima des Jahres. Verschieben startet ein eigenes Klima ab hier.'; [...$('pre').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.t === 'm' ? !o : !!o && +b.dataset.t === dT && +b.dataset.p === dP));
}
function startOwn(o) { const from = Math.max(info.y0, Math.min(yMax(), Math.floor(S.pos + 1e-6))); if (!isOwn() || from <= S.ownFrom) { S.ownFrom = from; } S.own = o; for (const k of [...years.keys()]) if (k > from) { if (k <= info.yEnd && !S.keep) (S.bak = S.bak || new Map()).set(k, S.bak && S.bak.has(k) ? S.bak.get(k) : years.get(k)); years.delete(k); } S.ownTo = from; S.pos = from; W.postMessage({ t: 'own', from, to: S.ownFrom + 150, dT: o.dT, dP: o.dP, id: ++jobId }); if (!S.drag) play(true); tlDirty = true; stateOf(); climText(); }
function setClim(dT, dP) { S.pend = { dT, dP: dP / 100 }; $('rT').value = dT; $('rP').value = dP; $('oT').textContent = nf(S.refM + dT, 1) + ' °C'; $('oP').textContent = sg(dP, 0) + ' %'; clearTimeout(clT); clT = setTimeout(applyClim, 140); }
function applyClim() { const o = S.pend; S.pend = null; if (!o) return; $('rT').value = o.dT; $('rP').value = o.dP * 100; if (S.mode === 'zeit') startOwn(o); else { S.own = o; S.seasonOwn = true; if (S.ownFrom === 9999) S.ownFrom = 9998; askSeason(); climText(); lastR = ''; } }
function measured() { clearTimeout(clT); S.pend = null; if (!S.own) return; S.own = null; S.seasonOwn = false; S.ownFrom = 9999; for (const k of [...years.keys()]) years.delete(k); if (S.bak) for (const [k, v] of S.bak) years.set(k, v); years.set(info.yEnd, D.seriesEnd); W.postMessage({ t: 'measured' }); S.hist = info.y0 - 1; $('rT').value = 0; $('rP').value = 0; if (S.mode === 'zeit') { S.pos = Math.min(S.pos, info.yEnd); W.postMessage({ t: 'history', from: info.y0 - 1, to: info.yEnd, id: ++jobId }); } else { S.sy = Math.min(S.sy, info.yEnd); askSeason(); } lastR = ''; stateOf(); climText(); tlDirty = true; }
const hide = v => { $('ui').hidden = v; $('show').hidden = !v; $('labels').style.display = ''; R.dirty = true; }, full = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen || (() => { })).call(d.documentElement)?.catch?.(() => { }); };
function build() {
  $('view').innerHTML = VM.map((v, i) => `<button aria-pressed="${!i}">${v[0]}</button>`).join(''); [...$('view').children].forEach((b, i) => b.onclick = () => setView(i)); $('tog').innerHTML = Object.keys(TOG).map(k => `<button data-k="${k}"><span>${TOG[k][0]}</span><i></i></button>`).join(''); [...$('tog').children].forEach(b => b.onclick = () => toggle(b.dataset.k));
  $('cams').innerHTML = Object.keys(VIEWS).map(k => `<button data-k="${k}">${VIEWS[k][0]}</button>`).join(''); [...$('cams').children].forEach(b => b.onclick = () => go(b.dataset.k)); $('speed').innerHTML = SP.map((s, i) => `<button aria-pressed="${i === 1}">${s[0]}</button>`).join(''); [...$('speed').children].forEach((b, i) => b.onclick = () => { S.speed = SP[i][1]; [...$('speed').children].forEach((q, k) => q.setAttribute('aria-pressed', k === i)); });
  const P = [['Gemessen', 'm', 0], ['1961–1990', 0, 0], ['Heute', 1.7, 10], ['+2 °C ab heute', 3.7, 10], ['Kälter', -1.5, 0]]; $('pre').innerHTML = P.map(p => `<button data-t="${p[1]}" data-p="${p[2]}">${p[0]}</button>`).join(''); [...$('pre').children].forEach(b => b.onclick = () => b.dataset.t === 'm' ? measured() : setClim(+b.dataset.t, +b.dataset.p));
  $('scT').innerHTML = [[0, '1961–1990', -82], [1.7, 'heute', -45], [4.7, 'heute +3 °C', -46]].map(([v, t, o]) => `<span style="left:calc(12px + (100% - 24px)*${(v + 3) / 9});transform:translateX(${o}%)">${t}</span>`).join('');
  $('rT').oninput = $('rP').oninput = () => setClim(+$('rT').value, +$('rP').value); $('rC').oninput = () => { crossView(); if (calm) return; }; $('play').onclick = () => play(!S.play); [...$('mode').children].forEach(b => b.onclick = () => setMode(b.dataset.m));
  $('cE').onclick = () => { S.lines.e ^= 1; syncTog(); R.dirty = true; calcAnchors(); profDirty = true; }; $('cS').onclick = () => { S.lines.s ^= 1; syncTog(); R.dirty = true; calcAnchors(); profDirty = true; }; $('profX').onclick = () => toggle('prof');
  const ys = d => { const y = S.sy + d; if (y < info.y0 + 1 || (y > info.yEnd && !(isOwn() && S.ownFrom < 9000 && y <= S.ownTo))) return; S.sy = y; askSeason(); }; $('yM').onclick = () => ys(-1); $('yP').onclick = () => ys(1);
  $('bIn').onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, .7); $('bOut').onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, 1.42); $('bHome').onclick = () => go('uebersicht'); $('bFull').onclick = full; $('bHide').onclick = () => hide(true); $('show').onclick = () => hide(false); $('bSet').onclick = () => { if (innerWidth <= 900) $('side').classList.toggle('on'); else { $('side').hidden = !$('side').hidden; $('tools').classList.toggle('w', $('side').hidden); } R.dirty = true; }; $('sideX').onclick = () => $('side').classList.remove('on');
  $('dt').innerHTML = ABOUT; $('about').onclick = () => { $('dlg').showModal(); $('dlg').scrollTop = 0; }; if (innerWidth <= 900) S.terms = false; if (innerWidth <= 1180 || innerHeight < 760) { S.prof = false; $('prof').hidden = true; } climText(); syncTog(); controls(); addEventListener('resize', () => { tlDirty = profDirty = true; R.dirty = true; for (const k in LB) LB[k].w = 0; });
}

// ---------- Schleife
let idle = 99, scaleM = Math.min(devicePixelRatio || 1, 1.6), last = 0, slow = 0, scale = Math.min(devicePixelRatio || 1, 2), frames = 0, aK = '';
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; tickState(dt, now);
}
function tickState(dt, now) {
  if (S.play && !S.drag) { if (S.mode === 'zeit') { const m = yMax(), g = yEndGoal(); S.pos = Math.min(m, S.pos + dt * 5 * S.speed); if (S.pos >= g - .001) play(false); } else if (S.season && !S.seasonBusy) { S.spos = Math.min(24, S.spos + dt * 1.0 * S.speed); if (S.spos >= 24) play(false); } stateOf(); tlDirty = true; }
  const L = R.o; if (Math.abs(L.lift - S.liftT) > .5) { L.lift += (S.liftT - L.lift) * (1 - Math.exp(-dt * 4)); if (Math.abs(L.lift - S.liftT) <= .5) L.lift = S.liftT; R.dirty = true; aK = ''; }
  const moved = camStep(dt), jz = S.mode === 'jahr' && S.season, sp = S.spos; L.ela = S.lines.e; L.sl = S.lines.s && !S.same ? 1 : 0; L.wet = jz ? Math.max(0, Math.min(1, (sp - 15) / 6)) * (sp > 1 ? 1 : 0) : .55; let fall = 0;
  if (jz && L.mode === 0 && S.play) { const d = dateOf(sp), T = S.season.T[d.m] + (3160 - R.eye[1] * 1000) * .0066; if (T < 1.5) fall = Math.min(.9, S.season.P[d.m] / 170) * (.35 + .65 * Math.max(0, Math.sin(sp * 7.3))); } if (Math.abs(fall - L.fall) > .005) { L.fall += (fall - L.fall) * .08; R.dirty = true; }
  { const ph = $('ui').hidden, a = ph ? 0 : ($('foot').offsetHeight + 20) / innerHeight * .8; R.offY = R.offY === undefined ? a : R.offY + (a - R.offY) * .2; if (Math.abs(a - R.offY) > .001) R.dirty = true; }
  const busy = moved || S.play || S.drag || L.lift !== S.liftT; if (busy) idle = 0; else idle++; if (!D.keep) { if (busy && scaleM < scale) R.resize(scaleM); else if (idle > 8 || !scaleM) R.resize(scale); } else R.resize(scale); if (!R.dirty && !tlDirty && !profDirty) return; if (R.dirty) { const k = [S.A && S.A.y, S.A && S.A.sub, S.t.toFixed(1), S.lines.e, S.lines.s, S.terms, S.mode, S.same, L.lift | 0, L.cut, L.cut === 2 ? R.plane[2].toFixed(2) : 0, S.sy, S.elaV | 0].join(); if (k !== aK) { aK = k; calcAnchors(); }
    const t0 = performance.now(); R.draw(now / 1000); drawLabels(); if (busy && !D.keep && lastGap < 400) { frames++; if (frames > 12) { slow = slow * .88 + (lastGap > 24 ? .12 : 0); if (slow > .55 && scaleM > .7) { scaleM *= .86; slow = 0; frames = 0; if (scaleM < .9) scale = Math.min(scale, 1.5); } } } if (L.fall > .02) R.dirty = true; }
  if (tlDirty) drawTL(); if (profDirty) drawProf();
}
let lastGap = 0, lg = 0; (function gap(n) { lastGap = n - lg; lg = n; requestAnimationFrame(gap); })(0);
function start() {
  build(); S.A = S.B = years.get(info.yEnd); S.t = 0; $('ui').hidden = false; stateOf(); R.resize(scale); R.camera(); const v = viewOf('uebersicht'); Object.assign(cam, v); Object.assign(goal, v); if (!calm && !D.keep) { cam.d *= 1.5; cam.yaw -= .5; cam.pitch += .15; S.fly = 1; } R.cam = { t: [cam.x, cam.y, cam.z], d: cam.d, yaw: cam.yaw, pitch: cam.pitch }; R.setCross(.3);
  try { R.camera(); calcAnchors(); R.draw(0); } catch (e) { return fail(e.message); } drawLabels(); drawTL(); drawProf(); $('loadb').style.width = '100%'; $('load').style.opacity = 0; setTimeout(() => $('load').hidden = true, 700);
  if (!D.keep) requestAnimationFrame(n => { last = n; frame(n); }); window.LAB = { S, R, years, goal, cam, go, setMode, setView, toggle, setClim, measured, stateOf, play, tickState, applyClim, drawLabels, calcAnchors, drawTL, drawProf };
}
const ABOUT = document.getElementById('abt').innerHTML;
boot().catch(e => fail(e.message));
}
