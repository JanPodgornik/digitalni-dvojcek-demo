// Pot sence in koreninska cona na tlorisu 1:100.
// Senca je projekcija 16 vodoravnih rezin krošnje (shadow_model v drevo.json) na tla za izbrano uro in datum v Ljubljani.
// Platno leži v #platno nad risbo in je poravnano prek origin_px in px_per_m tlorisa (sever je zgoraj). Brez dodatnega prenosa.

import { $, nf } from './util.js';
import { st, ob } from './state.js';
import { SENCA } from './besedila.js';
import { slikaRect } from './geometry.js';
import { izberiRisbo, nastaviXray, ponastaviPovecavo } from './stage2d.js';
import { zapriMerjenje } from './measure2d.js';

// dan v letu in odmik od UTC (21. junij je poletni čas, 21. marec in 21. december zimski)
const DATUMI = { jun: { dan: 172, tz: 2 }, mar: { dan: 80, tz: 1 }, dec: { dan: 355, tz: 1 } };
const s = { vkl: false, datum: 'jun', min: 900, ceC: false, korenine: false, anim: 0, platno: null, toplota: null, kljuc: '' };
const RAD = Math.PI / 180;

// višina in azimut sonca (stopinje, azimut od severa v smeri urinega kazalca), enačbe NOAA
export function sonce(dan, minute, tz, lat, lon) {
  const g = 2 * Math.PI / 365 * (dan - 1 + (minute / 60 - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = ((minute + eq + 4 * lon - 60 * tz) / 4 - 180) * RAD, f = lat * RAD;
  const sinE = Math.sin(f) * Math.sin(dek) + Math.cos(f) * Math.cos(dek) * Math.cos(ha);
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(f) - Math.tan(dek) * Math.cos(f)) / RAD + 180;
  return { visina: Math.asin(sinE) / RAD, azimut: (az + 360) % 360 };
}

// konveksna ovojnica (monotona veriga), vedno v isti smeri
function ovojnica(T) {
  const P = T.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const kriz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const sp = [], zg = [];
  for (const p of P) { while (sp.length > 1 && kriz(sp[sp.length - 2], sp[sp.length - 1], p) <= 0) sp.pop(); sp.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (zg.length > 1 && kriz(zg[zg.length - 2], zg[zg.length - 1], p) <= 0) zg.pop(); zg.push(p); }
  sp.pop(); zg.pop();
  return sp.concat(zg);
}

// rezine z dodanim vznožjem debla (z = 0)
function rezine() {
  const d = st.drevo, r = Math.max(0.15, (d.metrics.dbh_cm?.value || d.eco?.inputs?.dbh_cm || 30) / 200);
  const deblo = Array.from({ length: 8 }, (_, i) => [r * Math.cos(i * Math.PI / 4), r * Math.sin(i * Math.PI / 4)]);
  return [{ z_m: 0, poly: deblo }, ...d.shadow_model.slices];
}
// mnogokotniki sence na tleh v metrih (vzhod +x, sever +y)
function senca(sn) {
  const R = rezine(), e = Math.max(2, sn.visina) * RAD, a = sn.azimut * RAD, k = 1 / Math.tan(e);
  const P = R.map((x) => x.poly.map(([px, py]) => [px - x.z_m * k * Math.sin(a), py - x.z_m * k * Math.cos(a)]));
  const M = [];
  for (let i = 0; i + 1 < P.length; i++) M.push(ovojnica(P[i].concat(P[i + 1])));
  return M;
}
function pot(M, f) {
  const p = new Path2D();
  for (const m of M) { m.forEach(([x, y], i) => { const [a, b] = f(x, y); if (i) p.lineTo(a, b); else p.moveTo(a, b); }); p.closePath(); }
  return p;
}
// površina unije mnogokotnikov: štetje pik na pomožnem platnu 128 × 128
const pomozno = document.createElement('canvas');
pomozno.width = pomozno.height = 128;
function povrsina(M) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const m of M) for (const [x, y] of m) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const c = pomozno.getContext('2d', { willReadFrequently: true }), w = Math.max(x1 - x0, 0.1), h = Math.max(y1 - y0, 0.1);
  c.clearRect(0, 0, 128, 128);
  c.fillStyle = '#000';
  c.fill(pot(M, (x, y) => [(x - x0) / w * 128, (y - y0) / h * 128]), 'nonzero');
  const D = c.getImageData(0, 0, 128, 128).data;
  let n = 0;
  for (let i = 3; i < D.length; i += 4) if (D[i] > 127) n++;
  return n * (w / 128) * (h / 128);
}

const tloris = () => st.drevo.drawings.find((d) => d.view === 'plan');
const sonceZdaj = (min = s.min) => { const m = st.drevo.shadow_model, D = DATUMI[s.datum]; return sonce(D.dan, min, D.tz, m.lat_deg, m.lon_deg); };
const ura = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

// ure sence čez dan na mreži 96 × 96 čez ves tloris (vzorec vsakih 30 minut)
const G = 96;
function toplota() {
  const d = tloris(), kljuc = `${st.drevo.id}|${s.datum}`;
  if (s.kljuc === kljuc && s.toplota) return s.toplota;
  const sir = d.width_px / d.px_per_m, vis = d.height_px / d.px_per_m, ox = d.origin_px[0] / d.px_per_m, oy = d.origin_px[1] / d.px_per_m;
  const c = document.createElement('canvas');
  c.width = c.height = G;
  const k = c.getContext('2d', { willReadFrequently: true }), ure = new Float32Array(G * G);
  k.fillStyle = '#000';
  for (let min = 240; min <= 1320; min += 30) {
    const sn = sonceZdaj(min);
    if (sn.visina < 3) continue;
    k.clearRect(0, 0, G, G);
    k.fill(pot(senca(sn), (x, y) => [(ox + x) / sir * G, (oy - y) / vis * G]), 'nonzero');
    const D = k.getImageData(0, 0, G, G).data;
    for (let i = 0; i < ure.length; i++) if (D[i * 4 + 3] > 127) ure[i] += 0.5;
  }
  const im = k.createImageData(G, G);
  for (let i = 0; i < ure.length; i++) {
    const u = ure[i], a = u >= 8 ? 150 : u >= 4 ? 100 : u >= 1 ? 52 : 0;
    im.data[i * 4] = 38; im.data[i * 4 + 1] = 58; im.data[i * 4 + 2] = 92; im.data[i * 4 + 3] = a;
  }
  k.putImageData(im, 0, 0);
  s.kljuc = kljuc; s.toplota = c;
  return c;
}

function narisi() {
  if (!s.vkl || !st.risba || st.risba.view !== 'plan' || !st.drevo.shadow_model) return;
  const d = st.risba, pl = s.platno, o = $('oder'), dpr = Math.min(devicePixelRatio || 1, 2);
  const W = o.clientWidth, H = o.clientHeight;
  if (pl.width !== Math.round(W * dpr) || pl.height !== Math.round(H * dpr)) { pl.width = Math.round(W * dpr); pl.height = Math.round(H * dpr); }
  const c = pl.getContext('2d'), sr = slikaRect(d), m = sr.w / d.width_px * d.px_per_m; // CSS px na meter
  const cx = sr.x + d.origin_px[0] * sr.w / d.width_px, cy = sr.y + d.origin_px[1] * sr.h / d.height_px;
  const f = (x, y) => [cx + x * m, cy - y * m];
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  c.save();
  c.beginPath(); c.rect(sr.x, sr.y, sr.w, sr.h); c.clip();
  if (s.ceC) { c.imageSmoothingEnabled = true; c.drawImage(toplota(), sr.x, sr.y, sr.w, sr.h); }
  const sn = sonceZdaj(), D = SENCA.datumi[s.datum];
  let izpis;
  if (sn.visina < 1) izpis = SENCA.podObzorjem(ura(s.min), D);
  else {
    const M = senca(sn);
    c.fillStyle = s.ceC ? 'rgba(38, 58, 92, .30)' : 'rgba(52, 70, 98, .42)';
    c.fill(pot(M, f), 'nonzero');
    const vrh = st.drevo.shadow_model.slices.at(-1).z_m, dol = vrh / Math.tan(Math.max(2, sn.visina) * RAD);
    izpis = SENCA.izpis(ura(s.min), D, nf(Math.round(povrsina(M)), 0), nf(dol, dol < 100 ? 1 : 0), nf(sn.visina, 0));
  }
  const rp = st.drevo.metrics.root_protection_bs5837_m;
  if (s.korenine && rp?.radius_m) {
    c.setLineDash([7, 5]); c.lineWidth = 1.5; c.strokeStyle = '#7a4a21';
    c.beginPath(); c.arc(cx, cy, rp.radius_m * m, 0, 2 * Math.PI); c.stroke();
    c.setLineDash([]);
    const t = SENCA.korenineOznaka(nf(rp.radius_m, 1), nf(rp.area_m2, 0));
    c.font = '600 12px system-ui, sans-serif';
    const tw = c.measureText(t).width, ty = Math.max(sr.y + 16, Math.min(sr.y + sr.h - 8, cy - rp.radius_m * m + 18));
    c.fillStyle = '#fff'; c.fillRect(cx - tw / 2 - 5, ty - 13, tw + 10, 18);
    c.fillStyle = '#7a4a21'; c.textAlign = 'center'; c.fillText(t, cx, ty);
  }
  c.restore();
  if (sn.visina >= 1) { // smer sonca: sonce na obodu kompasa, puščica kaže, kam padajo žarki
    const kx = sr.x + sr.w - 40, ky = sr.y + 40, a = sn.azimut * RAD, sx = kx + 24 * Math.sin(a), sy = ky - 24 * Math.cos(a);
    c.strokeStyle = '#8a8f8a'; c.lineWidth = 1; c.beginPath(); c.arc(kx, ky, 24, 0, 2 * Math.PI); c.stroke();
    c.strokeStyle = '#c9861a'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(kx - 12 * Math.sin(a), ky + 12 * Math.cos(a)); c.stroke();
    const hx = kx - 14 * Math.sin(a), hy = ky + 14 * Math.cos(a);
    c.fillStyle = '#c9861a'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 7 * Math.sin(a + 0.5), hy - 7 * Math.cos(a + 0.5)); c.lineTo(hx + 7 * Math.sin(a - 0.5), hy - 7 * Math.cos(a - 0.5)); c.closePath(); c.fill();
    c.beginPath(); c.arc(sx, sy, 6, 0, 2 * Math.PI); c.fill();
    c.fillStyle = '#4a5a51'; c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('S', kx, ky - 27);
  }
  $('sencaIzpis').textContent = izpis;
  $('sencaNamig').textContent = s.ceC ? SENCA.legenda : SENCA.namig;
  $('sencaUraIzpis').textContent = ura(s.min);
}

function ustaviAnimacijo() { cancelAnimationFrame(s.anim); s.anim = 0; $('sencaAnimiraj').setAttribute('aria-pressed', 'false'); $('sencaAnimiraj').textContent = SENCA.animiraj; }
function animiraj() {
  if (s.anim) { ustaviAnimacijo(); return; }
  $('sencaAnimiraj').setAttribute('aria-pressed', 'true'); $('sencaAnimiraj').textContent = SENCA.ustavi;
  const t0 = performance.now(), od = 360, doM = 1200, traja = 9000;
  const korak = (t) => {
    const k = Math.min(1, (t - t0) / traja);
    s.min = Math.round((od + (doM - od) * k) / 5) * 5;
    $('sencaUra').value = s.min;
    narisi();
    if (k < 1 && s.vkl) s.anim = requestAnimationFrame(korak); else ustaviAnimacijo();
  };
  s.anim = requestAnimationFrame(korak);
}

export const sencaOdprta = () => s.vkl;
export function odpriSenco() {
  const tl = tloris();
  if (!tl || !st.drevo.shadow_model) return;
  zapriMerjenje(); nastaviXray(false);
  s.vkl = true;
  s.prej = st.risba !== tl ? st.risba : null;   // ob zaprtju se vrne prejšnja risba
  if (st.risba !== tl) izberiRisbo(tl.style, tl.season);
  ponastaviPovecavo();
  $('pasSenca').hidden = false;
  $('gSenca').setAttribute('aria-pressed', 'true');
  s.platno.hidden = false;
  narisi();
}
export function zapriSenco() {
  if (!s.vkl) return;
  s.vkl = false;
  if (s.anim) ustaviAnimacijo();
  $('pasSenca').hidden = true;
  $('gSenca').setAttribute('aria-pressed', 'false');
  s.platno.hidden = true;
  const prej = s.prej; s.prej = null;
  if (prej && st.risba === tloris() && st.drevo.drawings.includes(prej)) izberiRisbo(prej.style, prej.season);
}

export function poveziSenco() {
  const pl = document.createElement('canvas');
  pl.id = 'sencaPlatno'; pl.className = 'senca-platno'; pl.hidden = true; pl.setAttribute('aria-hidden', 'true');
  $('platno').insertBefore(pl, $('meritevSvg'));
  s.platno = pl;
  $('sencaUra').oninput = (e) => { if (s.anim) ustaviAnimacijo(); s.min = +e.target.value; narisi(); };
  $('sencaAnimiraj').textContent = SENCA.animiraj;
  $('sencaAnimiraj').onclick = animiraj;
  for (const b of document.querySelectorAll('[data-datum]')) {
    b.innerHTML = `<span class="samo-telefon">${SENCA.datumiKratko[b.dataset.datum]}</span><span class="od-tablice">${SENCA.datumi[b.dataset.datum]}</span>`;
    b.onclick = () => { s.datum = b.dataset.datum; for (const x of document.querySelectorAll('[data-datum]')) x.setAttribute('aria-pressed', x === b); narisi(); };
  }
  const preklop = (id, kljuc) => { $(id).onclick = () => { s[kljuc] = !s[kljuc]; $(id).setAttribute('aria-pressed', s[kljuc]); narisi(); }; };
  preklop('sencaCeloDan', 'ceC'); preklop('sencaKorenine', 'korenine');
  $('sencaNamig').textContent = SENCA.namig;
  // zamenjava risbe: senca živi samo na tlorisu. Zamenjava drevesa: nov model sence.
  ob('risba', () => { if (!s.vkl) return; if (st.risba.view !== 'plan') zapriSenco(); else narisi(); });
  // platno v 2D odru ne pozna zamenjave drevesa, zato se stanje vedno prebere iz st.drevo
  new ResizeObserver(() => narisi()).observe($('oder'));
}
