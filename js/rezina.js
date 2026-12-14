// Prerez po višini: en sam prerez drevesa iz 3D oblaka.
// Levo drevo od strani z rezalno črto, potjo težišča in širino krošnje po višini. Desno prerez od zgoraj z zapolnjenimi preseki debla in vej.
// Oblaka (clean.bin.gz in raw.bin.gz) se na telefonu naložita šele ob kliku, na namizju v pogledu »Podrobno«, ko je razdelek viden.
// Bralnik DDT1 je isti kot v 3D pregledovalniku (../viewer3d.js), knjižnica three.js se pri tem ne naloži.

import { $, nf, jeNamizje, protiNebu, velikost } from './util.js';
import { st } from './state.js';
import { REZINA as B } from './besedila.js';

const K = 0.5; // debelina plasti za profil po višini (m)
const r = { z: 1.3, d: 0.25, C: null, R: null, drevo: null, nalagam: false, viden: false, plasti: null, naj: 0, wmax: 0, ext: 0, kR: 0, obris: null };
const GO = 0.25;

const visina = () => st.drevo.metrics.height_m.value;
const baza = () => st.drevo.metrics.crown_base_height_m?.value ?? visina() * 0.3;

async function nalozi() {
  const drevo = st.drevo;
  if (r.C || r.nalagam) return;
  r.nalagam = true;
  $('rezStanje').textContent = B.nalagam;
  try {
    const M = await import('../viewer3d.js'), pc = drevo.pointclouds;
    const [c, w] = await Promise.all([M.preberiBin(st.drevoUrl, pc.web_clean), M.preberiBin(st.drevoUrl, pc.web_raw)]);
    if (st.drevo !== drevo) return;
    r.C = c.poz; r.R = w.poz;
    pripraviProfil();
    $('rezUvod').hidden = true; $('rezTelo').hidden = false;
    $('rezStanje').textContent = '';
    narisi();
  } catch (e) { $('rezStanje').textContent = B.napaka; console.warn(e); } finally { r.nalagam = false; }
}

// plasti po 0,5 m: težišče in širina krošnje (brez skrajnih 5 % točk), obris cele krošnje v tlorisu
function pripraviProfil() {
  const R = r.R, H = visina(), n = Math.ceil(H / K) + 1, xs = Array.from({ length: n }, () => []), ys = Array.from({ length: n }, () => []);
  let ext = 0; const rr = [];
  for (let i = 0; i < R.length; i += 3) {
    const l = Math.floor(R[i + 2] / K);
    if (l >= 0 && l < n) { xs[l].push(R[i]); ys[l].push(R[i + 1]); }
    const d = Math.hypot(R[i], R[i + 1]);
    if (d > ext) ext = d;
    if (i % 30 === 0) rr.push(d);
  }
  const razpon = (a) => { if (a.length < 20) return 0; a.sort((p, q) => p - q); return a[Math.floor(a.length * 0.95)] - a[Math.floor(a.length * 0.05)]; };
  const sr = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const P = xs.map((x, i) => ({ n: x.length, cx: sr(x), cy: sr(ys[i]), w: (razpon(x) + razpon(ys[i])) / 2 }));
  // zglajena pot težišča (drseče povprečje čez 5 plasti, uteženo s številom točk)
  P.forEach((p, i) => {
    let sx = 0, sy = 0, sn = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(P.length - 1, i + 2); j++) { sx += P[j].cx * P[j].n; sy += P[j].cy * P[j].n; sn += P[j].n; }
    p.gx = sn ? sx / sn : 0; p.gy = sn ? sy / sn : 0;
  });
  r.plasti = P;
  r.wmax = Math.max(...P.map((p) => p.w), 0.1);
  r.naj = P.reduce((a, p, i) => (p.w > P[a].w ? i : a), 0) * K + K / 2;
  r.ext = Math.ceil(ext + 1);
  rr.sort((a, b) => a - b); r.kR = rr[Math.floor(rr.length * 0.995)] || ext;
  const NO = Math.ceil(2 * r.ext / GO), OB = new Uint8Array(NO * NO);
  for (let i = 0; i < R.length; i += 3) OB[Math.floor((r.ext - R[i + 1]) / GO) * NO + Math.floor((R[i] + r.ext) / GO)] = 1;
  r.obris = { NO, OB };
}

const platno = (c, W, H) => { const dpr = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } c.style.height = `${H}px`; const k = c.getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0); return [k, dpr]; };

// ---------------------------------------------------------------- levo: drevo od strani
let narisM = null;
function narisiNaris() {
  const c = $('rezNaris'), W = c.clientWidth;
  if (!W) return;
  const Hh = Math.round(Math.min(W * 1.1, innerHeight * 0.62)), [k] = platno(c, W, Hh);
  const R = r.R, C = r.C, H = visina(), P = r.plasti, az = (st.drevo.views?.elevation?.azimuth_deg ?? 180) * Math.PI / 180, ux = -Math.cos(az), uy = Math.sin(az);
  const bw = W * 0.2, pw = W - bw - 16, m = Math.min(pw / (2 * r.ext), (Hh - 40) / (H + 1)), x0 = 8 + pw / 2, y0 = Hh - 22, X = (h) => x0 + h * m, Y = (v) => y0 - v * m;
  narisM = { m, y0 };
  k.fillStyle = '#fff'; k.fillRect(0, 0, W, Hh);
  k.font = '11px system-ui, sans-serif';
  for (let v = 0; v <= H; v += 5) { k.strokeStyle = '#eef1ec'; k.beginPath(); k.moveTo(8, Y(v) + 0.5); k.lineTo(8 + pw, Y(v) + 0.5); k.stroke(); k.fillStyle = '#6b756f'; k.textAlign = 'left'; k.fillText(`${v} m`, 10, Y(v) - 2); }
  k.fillStyle = 'rgba(60, 75, 66, .16)'; for (let i = 0; i < R.length; i += 6) k.fillRect(X(R[i] * ux + R[i + 1] * uy), Y(R[i + 2]), 1, 1);
  k.fillStyle = 'rgba(74, 46, 24, .55)'; for (let i = 0; i < C.length; i += 3) k.fillRect(X(C[i] * ux + C[i + 1] * uy), Y(C[i + 2]), 1, 1);
  k.strokeStyle = '#8d6e63'; k.lineWidth = 1; k.beginPath(); k.moveTo(8, y0 + 0.5); k.lineTo(8 + pw, y0 + 0.5); k.stroke();
  k.setLineDash([3, 3]); k.strokeStyle = '#4a5a51'; k.beginPath(); k.moveTo(X(0), y0); k.lineTo(X(0), Y(H)); k.stroke(); k.setLineDash([]);
  // pot težišča
  k.strokeStyle = '#c62828'; k.lineWidth = 2; k.lineJoin = 'round'; k.beginPath();
  let prvi = true, zx = 0, zy = 0;
  P.forEach((p, i) => { if (p.n < 30) return; const px = X(p.gx * ux + p.gy * uy), py = Y(i * K + K / 2); if (prvi) k.moveTo(px, py); else k.lineTo(px, py); prvi = false; zx = px; zy = py; });
  k.stroke();
  k.font = '600 11px system-ui, sans-serif'; k.textAlign = 'left';
  const nw = k.measureText(B.pot).width; k.fillStyle = 'rgba(255, 255, 255, .9)'; k.fillRect(zx + 8, zy - 16, nw + 8, 16); k.fillStyle = '#c62828'; k.fillText(B.pot, zx + 12, zy - 4);
  // rez
  k.fillStyle = 'rgba(198, 40, 40, .18)'; k.fillRect(8, Y(r.z + r.d), pw, Math.max(2, 2 * r.d * m));
  k.strokeStyle = '#c62828'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(8, Y(r.z)); k.lineTo(W - 8, Y(r.z)); k.stroke();
  k.fillStyle = '#c62828'; k.font = '600 12px system-ui, sans-serif'; k.textAlign = 'right'; k.fillText(`${nf(r.z, 1)} m`, 8 + pw, Y(r.z) - 5);
  // širina krošnje po višini
  const bx = W - bw - 2, li = Math.floor(r.z / K);
  P.forEach((p, i) => { if (!p.w) return; k.fillStyle = i === li ? '#3a5f4a' : '#c5e1a5'; k.fillRect(bx, Y(i * K + K), p.w / r.wmax * (bw - 10), Math.max(1, K * m - 1)); });
  k.fillStyle = '#4a5a51'; k.font = '11px system-ui, sans-serif'; k.textAlign = 'left'; k.fillText(B.sirina, bx, 14); k.fillText(`${B.najvec} ${nf(r.wmax, 0)} m`, bx, 28);
}

// ---------------------------------------------------------------- desno: prerez od zgoraj
// točke nariše na pomožno platno, jih zamegli in upraguje v gladko ploskev
function ploskev(W, dpr, risi, blur, prag, barva) {
  const o = document.createElement('canvas'); o.width = o.height = Math.round(W * dpr);
  // točke najprej brez filtra na pomožno platno, nato ena sama zameglitev (filter na vsakem fill() je bil več sekund na izris)
  const pom = document.createElement('canvas'); pom.width = pom.height = o.width;
  const kt = pom.getContext('2d'); kt.setTransform(dpr, 0, 0, dpr, 0, 0); kt.fillStyle = '#000'; risi(kt);
  const k = o.getContext('2d', { willReadFrequently: true }); k.filter = `blur(${blur}px)`; k.drawImage(pom, 0, 0); k.filter = 'none';
  const im = k.getImageData(0, 0, o.width, o.height), D = im.data;
  for (let i = 0; i < D.length; i += 4) { const a = D[i + 3], t = a <= prag ? 0 : a >= prag + 24 ? 255 : (a - prag) / 24 * 255; D[i] = barva[0]; D[i + 1] = barva[1]; D[i + 2] = barva[2]; D[i + 3] = t * barva[3]; }
  k.putImageData(im, 0, 0);
  return o;
}
function obroba(src, dpr, barva) {
  const o = document.createElement('canvas'); o.width = o.height = src.width;
  const k = o.getContext('2d');
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) k.drawImage(src, dx * dpr, dy * dpr);
  k.globalCompositeOperation = 'source-in'; k.fillStyle = barva; k.fillRect(0, 0, o.width, o.height);
  return o;
}
// krog po metodi najmanjših kvadratov (Kåsa)
function krog(T) {
  let mx = 0, my = 0; for (const p of T) { mx += p[0]; my += p[1]; } mx /= T.length; my /= T.length;
  let Suu = 0, Suv = 0, Svv = 0, Suuu = 0, Svvv = 0, Suvv = 0, Svuu = 0;
  for (const p of T) { const u = p[0] - mx, v = p[1] - my; Suu += u * u; Suv += u * v; Svv += v * v; Suuu += u * u * u; Svvv += v * v * v; Suvv += u * v * v; Svuu += v * u * u; }
  const det = Suu * Svv - Suv * Suv; if (!det) return null;
  const uc = ((Suuu + Suvv) * Svv - (Svvv + Svuu) * Suv) / (2 * det), vc = ((Svvv + Svuu) * Suu - (Suuu + Suvv) * Suv) / (2 * det);
  return { x: mx + uc, y: my + vc, r: Math.sqrt(uc * uc + vc * vc + (Suu + Svv) / T.length) };
}

function narisiTloris() {
  const c = $('rezPlatno'), W = c.clientWidth;
  if (!W) return;
  const [k, dpr] = platno(c, W, W), R = r.R, C = r.C, z0 = r.z - r.d, z1 = r.z + r.d;
  k.fillStyle = '#fff'; k.fillRect(0, 0, W, W);
  let sx = 0, sy = 0, n = 0; const T = [], rad = [];
  for (let i = 0; i < R.length; i += 3) { if (R[i + 2] < z0 || R[i + 2] > z1) continue; T.push(R[i], R[i + 1]); sx += R[i]; sy += R[i + 1]; n++; rad.push(Math.hypot(R[i], R[i + 1])); }
  rad.sort((a, b) => a - b);
  const rmax = rad.length ? rad[Math.floor(rad.length * 0.98)] : 0;
  const Lc = [], deblo = [];
  for (let i = 0; i < C.length; i += 3) { if (C[i + 2] < z0 || C[i + 2] > z1) continue; Lc.push(C[i], C[i + 1]); if (Math.hypot(C[i], C[i + 1]) < 1.2) deblo.push([C[i], C[i + 1]]); }
  const kr = deblo.length > 150 && r.z < Math.max(baza(), 2.5) ? krog(deblo) : null, premer = kr && kr.r > 0.05 && kr.r < 1.2 ? 2 * kr.r : null;
  // pod krošnjo se prerez približa deblu, tudi če na tej višini visi kakšna nizka veja
  const blizu = !!premer || (n > 0 && rmax < 2.5);
  const pol = premer ? Math.max(1, premer * 1.9) : blizu ? Math.max(1.2, rmax * 2.4) : r.kR * 1.12, m = W / (2 * pol), X = (x) => W / 2 + x * m, Y = (y) => W / 2 - y * m, korak = blizu ? 0.5 : 5;
  if (!blizu) { // obris cele krošnje
    const { NO, OB } = r.obris, ext = r.ext;
    const ob = ploskev(W, dpr, (kk) => { for (let j = 0; j < NO; j++) for (let i = 0; i < NO; i++) if (OB[j * NO + i]) kk.fillRect(X(i * GO - ext), Y(ext - j * GO), GO * m + 1, GO * m + 1); }, Math.max(3, 0.35 * m), 110, [232, 240, 228, 1]);
    k.drawImage(obroba(ob, dpr, '#b9c9b6'), 0, 0, W, W); k.drawImage(ob, 0, 0, W, W);
  }
  // razdalje od osi debla
  k.strokeStyle = '#cdd6cc'; k.lineWidth = 1; k.font = '11px system-ui, sans-serif'; k.fillStyle = '#6b756f'; k.textAlign = 'left'; k.setLineDash([2, 4]);
  for (let q = korak; q <= pol * 1.4; q += korak) { k.beginPath(); k.arc(X(0), Y(0), q * m, 0, 7); k.stroke(); if (Y(q) > 14) k.fillText(`${korak < 1 ? nf(q, 1) : q} m`, X(0) + 5, Y(q) + 13); }
  k.setLineDash([]); k.beginPath(); k.moveTo(0, Y(0) + 0.5); k.lineTo(W, Y(0) + 0.5); k.moveTo(X(0) + 0.5, 0); k.lineTo(X(0) + 0.5, W); k.stroke();
  // drobne vejice: mehka zelena meglica
  if (n) k.drawImage(ploskev(W, dpr, (kk) => { for (let i = 0; i < T.length; i += 2) { kk.beginPath(); kk.arc(X(T[i]), Y(T[i + 1]), Math.max(2, 0.1 * m), 0, 7); kk.fill(); } }, Math.max(2, 0.08 * m), 40, [150, 196, 110, 0.55]), 0, 0, W, W);
  // les: gladki zapolnjeni preseki z obrobo. Deblo pod krošnjo je zapolnjeno po izmerjenem krogu (skener vidi samo lubje).
  if (Lc.length) {
    const rt = Math.max(1.1, 0.03 * m), bl = Math.max(0.8, rt * 0.6);
    const les = ploskev(W, dpr, (kk) => {
      for (let i = 0; i < Lc.length; i += 2) { kk.beginPath(); kk.arc(X(Lc[i]), Y(Lc[i + 1]), rt, 0, 7); kk.fill(); }
      if (premer) { kk.beginPath(); kk.arc(X(kr.x), Y(kr.y), Math.max(1, kr.r * m - bl), 0, 7); kk.fill(); }
    }, bl, 118, [141, 98, 62, 1]);
    k.drawImage(obroba(les, dpr, '#3b2412'), 0, 0, W, W); k.drawImage(les, 0, 0, W, W);
  }
  if (premer) {
    const px = X(kr.x), py = Y(kr.y), pr = kr.r * m;
    k.strokeStyle = '#1565c0'; k.lineWidth = 2; k.setLineDash([6, 4]); k.beginPath(); k.arc(px, py, pr, 0, 7); k.stroke(); k.setLineDash([]);
    k.beginPath(); k.moveTo(px - pr, py + pr + 14); k.lineTo(px + pr, py + pr + 14); k.moveTo(px - pr, py + pr + 9); k.lineTo(px - pr, py + pr + 19); k.moveTo(px + pr, py + pr + 9); k.lineTo(px + pr, py + pr + 19); k.stroke();
    k.fillStyle = '#1565c0'; k.font = '600 13px system-ui, sans-serif'; k.textAlign = 'center'; k.fillText(`${B.premer} ${nf(premer * 100, 0)} cm`, px, py + pr + 34);
  }
  // strani neba
  k.font = '600 12px system-ui, sans-serif'; k.textAlign = 'center';
  for (const [t, x, y] of [['S', W / 2, 16], ['J', W / 2, W - 7], ['Z', 11, W / 2 + 4], ['V', W - 11, W / 2 + 4]]) { k.fillStyle = '#fff'; k.beginPath(); k.arc(x, y - 4, 9, 0, 7); k.fill(); k.fillStyle = '#4a5a51'; k.fillText(t, x, y); }
  // os debla, težišče in puščica pomika
  k.fillStyle = '#1f2d25'; k.beginPath(); k.arc(X(0), Y(0), 3.5, 0, 7); k.fill();
  let odm = 0, azT = 0;
  if (n > 30) {
    const cx = sx / n, cy = sy / n; odm = Math.hypot(cx, cy); azT = (Math.atan2(cx, cy) * 180 / Math.PI + 360) % 360;
    if (odm * m > 14 && Math.abs(cx) * m < W / 2 - 24 && Math.abs(cy) * m < W / 2 - 24) {   // puščica samo, če je težišče v izrezu
      const a = Math.atan2(Y(cy) - Y(0), X(cx) - X(0));
      k.strokeStyle = '#c62828'; k.lineWidth = 2.5; k.beginPath(); k.moveTo(X(0), Y(0)); k.lineTo(X(cx), Y(cy)); k.stroke();
      k.fillStyle = '#c62828'; k.beginPath(); k.moveTo(X(cx) + 9 * Math.cos(a), Y(cy) + 9 * Math.sin(a)); k.lineTo(X(cx) + 8 * Math.cos(a + 2.5), Y(cy) + 8 * Math.sin(a + 2.5)); k.lineTo(X(cx) + 8 * Math.cos(a - 2.5), Y(cy) + 8 * Math.sin(a - 2.5)); k.closePath(); k.fill();
      const t = `${nf(odm, 1)} m`; k.font = '600 13px system-ui, sans-serif';
      const tw = k.measureText(t).width, lx = Math.min(W - tw - 14, X(cx) + 12);
      k.fillStyle = 'rgba(255, 255, 255, .92)'; k.fillRect(lx, Y(cy) - 10, tw + 10, 20); k.fillStyle = '#c62828'; k.textAlign = 'left'; k.fillText(t, lx + 5, Y(cy) + 5);
    }
  }
  // grafično merilo
  const ml = blizu ? 0.5 : 5; k.strokeStyle = '#1f2d25'; k.lineWidth = 2; k.beginPath(); k.moveTo(14, W - 16); k.lineTo(14 + ml * m, W - 16); k.stroke();
  k.fillStyle = '#1f2d25'; k.font = '11px system-ui, sans-serif'; k.textAlign = 'left'; k.fillText(ml < 1 ? '50 cm' : `${ml} m`, 14, W - 22);
  // izpis
  const sir = r.plasti[Math.floor(r.z / K)]?.w || 0, ni = B.prazno;
  const V = [[B.mere[0], `${nf(r.z, 1)} m`, B.pas(nf(r.d, 2))],
    [B.mere[1], n > 30 ? `${nf(rmax, 1)} m` : ni, ''],
    [B.mere[2], n > 30 ? (odm < 0.15 ? B.vOsi : `${nf(odm, 1)} m ${protiNebu(azT)}`) : ni, ''],
    premer ? [B.mere[4], `${nf(premer * 100, 0)} cm`, B.krog] : [B.mere[3], n > 30 ? `${nf(sir, 1)} m` : ni, B.brezSkrajnih]];
  $('rezMere').innerHTML = V.map(([a, b, o]) => `<div><span>${a}</span><b>${b}</b>${o ? `<small>${o}</small>` : ''}</div>`).join('');
  $('rezZIzpis').textContent = `${nf(r.z, 1)} m`;
}

let caka = 0;
function narisi() {
  if (!r.C || $('rezTelo').hidden) return;
  cancelAnimationFrame(caka);
  caka = requestAnimationFrame(() => { narisiNaris(); narisiTloris(); });
}
function nastaviZ(z) {
  const H = visina();
  r.z = Math.max(0.2, Math.min(Math.floor((H - 0.5) * 10) / 10, Math.round(z * 10) / 10));
  $('rezZ').value = r.z;
  narisi();
}

// ob zamenjavi drevesa: sprosti oblaka, na namizju v »Podrobno« naloži znova, na telefonu spet čaka na klik
export function izrisiRezino() {
  if (!$('razRezina') || !st.drevo) return;
  if (r.drevo !== st.drevo) {
    r.drevo = st.drevo; r.C = r.R = r.plasti = null;
    const H = visina(), pc = st.drevo.pointclouds, b = (x) => x?.gz_bytes || x?.bytes || 0;
    $('rezTelo').hidden = true; $('rezUvod').hidden = false;
    $('rezOdpri').textContent = B.odpri(velikost(b(pc.web_clean) + b(pc.web_raw)));
    $('rezZ').max = String(Math.floor((H - 0.5) * 10) / 10);
    r.z = Math.min(1.3, +$('rezZ').max); $('rezZ').value = r.z;
    $('rezStanje').textContent = '';
  }
  samodejno();
}
function samodejno() { if (jeNamizje() && st.nacin === 'stroka' && r.viden && st.drevo && !r.C) nalozi(); }

export function poveziRezino() {
  $('rezNaslov').textContent = B.naslov; $('rezOznaka').textContent = B.oznaka; $('rezBesedilo').textContent = B.uvod; $('rezNamig').textContent = B.namig;
  $('rezLegenda').innerHTML = B.legenda.map(([c, t, o]) => `<li><i class="${c}"></i><span><b>${t}</b> ${o}</span></li>`).join('');
  $('rezOdpri').onclick = () => nalozi();
  $('rezZ').oninput = (e) => { r.z = +e.target.value; narisi(); };
  for (const g of document.querySelectorAll('[data-rez-d]')) g.onclick = () => { r.d = +g.dataset.rezD; for (const x of document.querySelectorAll('[data-rez-d]')) x.setAttribute('aria-pressed', x === g); narisi(); };
  for (const g of document.querySelectorAll('[data-rez-skok]')) g.onclick = () => nastaviZ(g.dataset.rezSkok === 'dbh' ? 1.3 : g.dataset.rezSkok === 'baza' ? baza() : r.naj);
  // rez se vleče po drevesu (navpično), stran pri tem ne drsi
  const na = $('rezNaris');
  const vleci = (e) => { if (!narisM) return; const b = na.getBoundingClientRect(); nastaviZ((narisM.y0 - (e.clientY - b.top)) / narisM.m); };
  na.addEventListener('pointerdown', (e) => { na.setPointerCapture(e.pointerId); na.dataset.v = '1'; vleci(e); });
  na.addEventListener('pointermove', (e) => { if (na.dataset.v) vleci(e); });
  for (const t of ['pointerup', 'pointercancel']) na.addEventListener(t, () => { delete na.dataset.v; });
  if ('IntersectionObserver' in window) new IntersectionObserver((v) => { r.viden = v.some((e) => e.isIntersecting); samodejno(); }, { rootMargin: '100px 0px' }).observe($('razRezina'));
  new ResizeObserver(() => narisi()).observe($('rezPlatno'));
}
