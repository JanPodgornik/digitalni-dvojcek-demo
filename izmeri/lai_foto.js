// Izmeri svoje drevo · korak 4 (neobvezno, poleti): listna površina iz fotografij krošnje od spodaj.
// Delež vidnega neba (vrzeli) v modrem kanalu, prag po Otsuju, po obročih zenitnega kota.
// Efektivni LAI = povprečje po obročih -ln P(θ) · cos θ / G, G = 0,5 (naključna lega listov).
// Meri rastlinsko površino (listje + les) brez popravka za strnjenost: običajno podcenjuje pravi LAI.
// Načelo je isto kot pri merilniku LAI-2200 in hemisferni fotografiji (Jonckheere idr. 2004). Preveri pred uporabo.
const $ = (id) => document.getElementById(id);
const fmt = (x, d = 1) => x.toLocaleString('sl-SI', { minimumFractionDigits: d, maximumFractionDigits: d });
const G = 0.5;
const S = { slike: [], prag: null, O: null };

function otsu(h, n) {
  let vsota = 0; for (let i = 0; i < 256; i++) vsota += i * h[i];
  let sB = 0, wB = 0, naj = 0, t = 128;
  for (let i = 0; i < 256; i++) {
    wB += h[i]; if (!wB) continue;
    const wF = n - wB; if (!wF) break;
    sB += i * h[i];
    const mB = sB / wB, mF = (vsota - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > naj) { naj = v; t = i; }
  }
  return t;
}

// θ(r): ribje oko = ekvidistančna projekcija do 90° na robu kroga; običajni objektiv = pinhole z vidnim poljem po diagonali.
function analiziraj(slika, objektiv, fovDiag, pragRocno) {
  const W = 480, H = Math.round(480 * slika.height / slika.width);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(slika, 0, 0, W, H);
  const px = x.getImageData(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  const R = objektiv === 'ribje' ? Math.min(W, H) / 2 : Math.hypot(W, H) / 2;
  const f = R / Math.tan((fovDiag / 2) * Math.PI / 180);
  const tmax = objektiv === 'ribje' ? 60 : Math.min(60, fovDiag / 2);
  const hist = new Uint32Array(256); let n = 0;
  const kot = new Float32Array(W * H).fill(-1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const r = Math.hypot(i - cx, j - cy);
    const th = objektiv === 'ribje' ? (r / R) * 90 : Math.atan(r / f) * 180 / Math.PI;
    if (r > R || th > tmax) continue;
    kot[j * W + i] = th; hist[px.data[(j * W + i) * 4 + 2]]++; n++;
  }
  const prag = pragRocno ?? otsu(hist, n);
  const obroci = Math.max(1, Math.floor(tmax / 10));
  const neb = new Float64Array(obroci), vse = new Float64Array(obroci);
  for (let k = 0; k < W * H; k++) {
    if (kot[k] < 0) continue;
    const o = Math.min(obroci - 1, Math.floor(kot[k] / (tmax / obroci)));
    const jeNebo = px.data[k * 4 + 2] > prag;
    vse[o]++; if (jeNebo) neb[o]++;
    const d = px.data; const p = k * 4;
    if (jeNebo) { d[p] = 250; d[p + 1] = 250; d[p + 2] = 250; } else { d[p] = 20; d[p + 1] = 60; d[p + 2] = 30; }
  }
  x.putImageData(px, 0, 0);
  let lai = 0, m = 0, nebo = 0, vsi = 0;
  for (let o = 0; o < obroci; o++) {
    if (vse[o] < 200) continue;
    const P = Math.max(neb[o] / vse[o], 0.002);
    const th = ((o + 0.5) * tmax / obroci) * Math.PI / 180;
    lai += -Math.log(P) * Math.cos(th) / G; m++; nebo += neb[o]; vsi += vse[o];
  }
  return { lai: m ? lai / m : NaN, vrzeli: vsi ? nebo / vsi : NaN, prag, maska: c };
}

function preracunaj() {
  const izid = $('laiIzid'), sp = $('laiSporocilo');
  if (!S.slike.length) { izid.innerHTML = ''; return; }
  const objektiv = $('laiObjektiv').value, fov = +$('laiFov').value;
  const pr = $('laiPragRocno').checked ? +$('laiPrag').value : null;
  const rez = S.slike.map((s) => analiziraj(s, objektiv, fov, pr));
  const ok = rez.filter((r) => Number.isFinite(r.lai));
  const okvir = $('laiMaske'); okvir.innerHTML = '';
  rez.forEach((r) => { r.maska.className = 'iz-lai-maska'; okvir.appendChild(r.maska); });
  if (!ok.length) { izid.innerHTML = ''; sp.textContent = 'Na fotografiji ni dovolj neba ali listja za izračun.'; return; }
  const v = ok.map((r) => r.lai), pov = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = v.length > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - pov) ** 2, 0) / (v.length - 1)) : null;
  if (!$('laiPragRocno').checked) $('laiPrag').value = Math.round(ok[0].prag);
  $('laiPragIzpis').value = $('laiPrag').value;
  const vr = [
    ['Efektivni LAI', `${fmt(pov, 1)} m²/m²` + (sd != null ? ` ± ${fmt(sd, 1)}` : '')],
    ['Delež vidnega neba', `${fmt(100 * ok.reduce((a, r) => a + r.vrzeli, 0) / ok.length, 0)} %`],
    ['Fotografij', `${ok.length}`],
  ];
  if (S.O) {
    const A = Math.PI * S.O * S.O / 4;
    vr.push(['Listna površina', `približno ${fmt(Math.round(pov * A / 10) * 10, 0)} m² (LAI × tloris ${fmt(A, 0)} m²)`]);
  }
  izid.innerHTML = vr.map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('');
  sp.textContent = (ok.length < 3 ? 'Za zanesljivo oceno naredi vsaj 3 do 5 posnetkov z različnih točk pod krošnjo. ' : '')
    + 'Preveri masko: belo je nebo, zeleno krošnja. Če sonce ali svetli oblaki pokvarijo masko, nastavi prag ročno. '
    + 'Vrednost je efektivna (listje in veje, brez popravka za strnjenost) in velja le za drevo v polnem listju.';
  document.body.dataset.laiFoto = pov.toFixed(2);
}

function nalozi(files) {
  S.slike = [];
  const nalozena = [...files].slice(0, 8).map((f) => new Promise((ok) => {
    const img = new Image(); img.onload = () => ok(img); img.onerror = () => ok(null); img.src = URL.createObjectURL(f);
  }));
  Promise.all(nalozena).then((s) => { S.slike = s.filter(Boolean); preracunaj(); });
}

export function laiTloris(O) { S.O = O && O > 0 ? O : null; if (S.slike.length) preracunaj(); }

export function zagonLai() {
  $('laiFoto').addEventListener('change', (e) => nalozi(e.target.files));
  ['laiObjektiv', 'laiFov', 'laiPrag', 'laiPragRocno'].forEach((id) => $(id).addEventListener('input', preracunaj));
  $('laiObjektiv').addEventListener('change', () => { $('laiFovPolje').hidden = $('laiObjektiv').value === 'ribje'; preracunaj(); });
}
