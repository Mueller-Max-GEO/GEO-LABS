// Rechenkern: steuert das WebAssembly-Gletschermodell (sim.c), speichert Zustände und liefert Momentaufnahmen.
'use strict';
/*JSCORE*/
let ex, V = {}, NX, NY, N, DX, Dt, job = 0;
const NZ = 80, NB = 5, MAXN = 40000, KEYS = ['H', 'M', 'D', 'Ds', 'firn', 'snow', 'tfree'], CK = ['csnow', 'cfirn', 'cblast'];
const NAMES = ['B', 'H', 'M', 'D', 'snow', 'firn', 'bacc', 'bann', 'tfree', 'us', 'vs', 'accf', 'tbx', 'wall', 'rad', 'aval', 'P', 'csnow', 'cfirn', 'cblast', 'crad', 'Ds', 'melt', 'S'];
const chain = new Map(), ownChain = new Map();   // Jahr -> gespeicherter Zustand (30. September): gemessenes / eigenes Klima
let branch = 9999, own = null;                   // ab hier gilt das eigene Klima

function init(d) {
  Dt = d; ({ NX, NY, DX } = d); N = NX * NY;
  try { ex = new WebAssembly.Instance(new WebAssembly.Module(d.wasm), {}).exports; } catch (e) { ex = jsCore(); }   // Ersatz ohne WebAssembly
  ex.init(NX, NY, DX);
  const buf = ex.memory.buffer;
  NAMES.forEach((k, i) => { const p = ex.ptr(i); V[k] = k === 'aval' ? new Int32Array(buf, p, N) : new Float32Array(buf, p, k === 'P' ? 32 : k === 'rad' ? 24 * MAXN : k === 'crad' ? 120 : CK.includes(k) ? NZ * NB : N); });
  V.B.set(d.B); V.accf.set(d.accf); V.wall.set(d.wall); V.aval.set(d.aval); V.P.set(d.P); V.crad.set(d.crad);
  for (let k = 0; k < 24; k++) V.rad.set(d.rad.subarray(k * N, (k + 1) * N), k * MAXN);
}
const save = () => { const s = {}; for (const k of KEYS) s[k] = V[k].slice(0, N); for (const k of CK) s[k] = V[k].slice(); s.bann = V.bann.slice(0, N); return s; };
function load(s) { for (const k of KEYS) V[k].set(s[k]); for (const k of CK) V[k].set(s[k]); V.bann.set(s.bann); V.bacc.fill(0); ex.setsub(0); }

// Monatswerte des Haushaltsjahres y (Oktober y-1 bis September y)
function clim(y) {
  if (own && y > branch) return { T: Dt.refT, P: Dt.refP, dT: own.dT, dP: own.dP };
  const i = Math.min(Math.max(y - Dt.y0, 0), Dt.nyears - 1);
  return { T: Dt.T.subarray(i * 12, i * 12 + 12), P: Dt.Pr.subarray(i * 12, i * 12 + 12), dT: y <= 1855 ? Dt.lia : y < 1885 ? Dt.lia * (1885 - y) / 30 : 0, dP: 0 };
}
function runYear(c, flow, cb) { for (let k = 0; k < 24; k++) { ex.step(c.T[k >> 1], c.P[k >> 1], c.dT, c.dP, flow); if (cb) cb(k); } }

// Höhe, in der eine Säulengröße das Vorzeichen wechselt (je Strahlungsklasse)
function cross(a, thr) {
  const out = new Float32Array(NB);
  for (let b = 0; b < NB; b++) { let z = 4000; for (let q = NZ - 2; q >= 0; q--) { const v0 = a[b * NZ + q] - thr, v1 = a[b * NZ + q + 1] - thr; if (v1 < 0) { z = q === NZ - 2 ? 4000 : z; break; } if (v0 < 0) { z = 2000 + 25 * (q + v0 / (v0 - v1)); break; } z = 2000 + 25 * q; } out[b] = z; }
  return out;
}
const wmean = a => { let s = 0; for (let b = 0; b < NB; b++) s += a[b] * Dt.hw[b]; return s; };

const ext = [];
function pack(y, sub, season, wbal, high) {   // Momentaufnahme für die Grafik
  const { B, H, M, Ds, firn, snow, us, vs } = V, t0 = new Uint16Array(N * 4), t1 = new Uint8Array(N * 4);
  const E = new Float32Array(N), st = new Uint8Array(N); let front = [];
  for (let k = 0; k < N; k++) if (H[k] > 1.5) { E[k] = B[k] + M[k] + H[k]; st[k] = 1; }
  for (let ring = 1; ring <= 3; ring++) { const add = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (st[k]) continue; let s = 0, n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const jj = j + dj, ii = i + di; if (jj < 0 || ii < 0 || jj >= NY || ii >= NX) continue; const q = jj * NX + ii; if (st[q] && st[q] <= ring) { s += E[q]; n++; } }
      if (n) add.push(k, Math.min(s / n, B[k] + M[k]) - 2.5 * ring); }
    for (let a = 0; a < add.length; a += 2) { E[add[a]] = add[a + 1]; st[add[a]] = ring + 1; } }
  const bal = season ? V.bacc : V.bann;
  let area = 0, vol = 0, hmax = 0, b = 0, vmax = 0; const reg = Dt.reg, ca = DX * DX;
  for (let k = 0; k < N; k++) {
    if (!st[k]) E[k] = B[k] + M[k] - 40;
    const o = k * 4; t0[o] = Math.max(0, Math.min(65535, (E[k] - 1900) / .03)); t0[o + 1] = Math.min(65535, M[k] / .002); t0[o + 2] = Math.min(65535, Ds[k] / .0001); t0[o + 3] = Math.min(65535, firn[k] / .001);
    const cu = Math.sqrt(Math.min(Math.abs(us[k]) / 300, 1)) * 127, cv = Math.sqrt(Math.min(Math.abs(vs[k]) / 300, 1)) * 127, ic = H[k] > 1.5;
    t1[o] = 128 + (ic ? (us[k] < 0 ? -cu : cu) : 0); t1[o + 1] = 128 + (ic ? (vs[k] < 0 ? -cv : cv) : 0);
    t1[o + 2] = Math.sqrt(Math.min(snow[k], 6) / 6) * 255; t1[o + 3] = Math.max(0, Math.min(255, (bal[k] + 8) / 12 * 255));
    if (reg[k] && H[k] > 3) { area += ca; vol += H[k] * ca; b += bal[k] * ca; if (H[k] > hmax) hmax = H[k]; const v = us[k] * us[k] + vs[k] * vs[k]; if (v > vmax) vmax = v; } }
  // Zunge entlang der Mittellinie
  let tip = 0, gap = 0; const L = Dt.line; for (let i = 0; i < L.n; i++) { if (H[L.k[i]] > 4) { tip = i; gap = 0; } else if (i > 30 && ++gap > 12) break; }
  const cs = high || V.csnow, sl = cross(cs, .01), el = cross(V.cblast, 0);
  const lut = new Float32Array(NZ * NB * 4); for (let q = 0; q < NZ * NB; q++) { lut[q * 4] = cs[q]; lut[q * 4 + 1] = V.cfirn[q]; lut[q * 4 + 2] = V.cblast[q]; }
  // Schneehöhe des Winters (m) auf 3000 m für die Verdichtung zu Firn
  return { y, sub, t0, t1, lut, sl, el, s: { area: area / 1e6, vol: vol / 1e9, hmax, hm: area ? vol / area : 0, b: area ? b / area : 0, wb: wbal, v: Math.sqrt(vmax), len: L.s[tip] / 1000, tz: B[L.k[tip]] + M[L.k[tip]], tip, ela: wmean(el), sl: wmean(sl) } };
}
const send = (m, s) => postMessage({ ...m, snap: s }, [s.t0.buffer, s.t1.buffer, s.lut.buffer]);
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
const regMean = a => { let s = 0, n = 0; for (let k = 0; k < N; k++) if (Dt.reg[k] && V.H[k] > 3) { s += a[k]; n++; } return n ? s / n : 0; };

const stored = a => own && a >= branch ? ownChain.get(a) : chain.get(a);
function toYear(y) { let a = y, s; while (!(s = stored(a)) && a > Dt.y0 - 1) a--; load(s); while (a < y) { a++; runYear(clim(a), 1); } }
async function history(from, to, id, kind) {
  toYear(from);
  for (let y = from + 1; y <= to; y++) { let w = 0, top = 0, high = null; runYear(clim(y), 1, k => { if (k === 13) w = regMean(V.bacc); if (k > 15) { const z = wmean(cross(V.csnow, .01)); if (z >= top) { top = z; high = V.csnow.slice(); } } }); /* höchster Stand der Schneegrenze */  if (y % 5 === 0 || y === to || y === from + 1) (own && y > branch ? ownChain : chain).set(y, save()); send({ t: 'year', kind, id }, pack(y, 0, 0, w, high)); await tick(); if (id !== job) return; }
  postMessage({ t: 'done', kind, id });
}
async function season(y, id, ov) {
  toYear(y - 1); let w = 0; const c = ov ? { T: Dt.refT, P: Dt.refP, dT: ov.dT, dP: ov.dP } : clim(y), out = [];
  out.push(pack(y, 0, 1, 0));
  for (let k = 0; k < 24; k++) { ex.step(c.T[k >> 1], c.P[k >> 1], c.dT, c.dP, 1); if (k === 13) w = regMean(V.bacc); out.push(pack(y, k + 1, 1, w)); if (k % 6 === 5) { await tick(); if (id !== job) return; } }
  const T = []; for (let k = 0; k < 12; k++) T.push(c.T[k] + c.dT);
  postMessage({ t: 'season', id, y, snaps: out, T, P: Array.from(c.P, p => p * (1 + c.dP)) }, out.flatMap(s => [s.t0.buffer, s.t1.buffer, s.lut.buffer]));
}
onmessage = async e => { const m = e.data; try {
  if (m.t === 'init') { init(m.d); chain.set(m.d.y0 - 1, m.d.s0); chain.set(m.d.yEnd, m.d.s1); load(m.d.s1); ex.step(0, 0, -30, -1, 1); /* Geschwindigkeit */ const u = V.us.slice(0, N), v = V.vs.slice(0, N); load(m.d.s1); V.us.set(u); V.vs.set(v); send({ t: 'year', kind: 'now', id: 0 }, pack(m.d.yEnd, 0, 0, m.d.wEnd)); return; }
  job = m.id;
  if (m.t === 'history') { await history(m.from, m.to, m.id, 'hist'); }
  if (m.t === 'own') { toYear(m.from); const s = save(); if (!own || m.from <= branch) { ownChain.clear(); branch = m.from; } for (const k of [...ownChain.keys()]) if (k > m.from) ownChain.delete(k); own = { dT: m.dT, dP: m.dP }; ownChain.set(m.from, s); await history(m.from, m.to, m.id, 'own'); }
  if (m.t === 'measured') { own = null; branch = 9999; ownChain.clear(); }
  if (m.t === 'season') await season(m.y, m.id, m.ov);
} catch (err) { postMessage({ t: 'error', msg: String(err && err.stack || err) }); } };
