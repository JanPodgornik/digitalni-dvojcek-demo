// Izmeri svoje drevo · vmesnik v treh korakih (vrsta, prsni premer, višina in krošnja) z rezultati v živo.
// Čisti ES moduli brez zunanjih knjižnic. Skeni in fotografije ostanejo v brskalniku.
import { beriOblak, pripravi, izmeriDBH, narisiPrerez, negotovostLidar, KRIZAJ_PRISTRANSKOST_CM, KRIZAJ_RMSE_CM } from './lidar_deblo.js';
import { VRSTE, izracunaj, fmt, UBA_EUR_T, DEFRA_EUR_KG, KISIK_CLOVEK_KG, LJ } from './eko_izracun.js';
import { naTisoc, naSto } from '../js/vrednost.js';
import { zagonLai, laiTloris } from './lai_foto.js';

const $ = (id) => document.getElementById(id);
const KRIZAJ_URL = 'https://repozitorij.uni-lj.si/Dokument.php?id=173684&lang=slv';
const GV_URL = 'https://doi.org/10.15292/geodetski-vestnik.2025.03.301-315';

// ------------------------------------------------------------------ stanje
const S = {
  rod: 'Quercus', zavD: 'trak', zavH: 'rocno',
  lidar: null, lidarIme: '', lidarMeritev: null,
  fotoD: null,      // { D, dd, Dnav, popravek }
  trak: null,
  fotoH: null,      // { H, O, dH, dO }
  katalog: null, referenca: null, nacin: 'kratko',
};

// ------------------------------------------------------------------ pomožno
const cm = (x, d = 1) => `${fmt(x, d)} cm`;
const m = (x, d = 1) => `${fmt(x, d)} m`;
const pct = (x, d = 0) => `${fmt(x * 100, d)} %`;
const zaokr = (x) => (x >= 100000 ? naTisoc(x) : x >= 1000 ? naSto(x) : Math.round(x));
const eur = (x) => `${fmt(zaokr(x), 0)} €`;
const sred = (a) => (a[0] + a[1]) / 2;
const dl = (el, vrstice) => { el.innerHTML = vrstice.map(([k, v, cls]) => `<div class="${cls || ''}"><dt>${k}</dt><dd>${v}</dd></div>`).join(''); };
const prikazi = (el, da) => { el.hidden = !da; };

function nastaviNacin(n) {
  S.nacin = n;
  document.body.classList.toggle('podrobno', n === 'podrobno');
  $('nKratko').setAttribute('aria-pressed', String(n === 'kratko'));
  $('nPodrobno').setAttribute('aria-pressed', String(n === 'podrobno'));
  try { localStorage.setItem('izmeri-nacin', n); } catch { /* zasebni način */ }
  posodobi();
}

// ------------------------------------------------------------------ 1. vrsta
function narisiVrste() {
  $('vrste').innerHTML = Object.entries(VRSTE).map(([k, v]) =>
    `<button type="button" class="iz-vrsta" data-rod="${k}" aria-pressed="${k === S.rod}"><b>${v.ime}</b><i>${v.latinsko}</i></button>`).join('');
  $('vrste').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => izberiVrsto(b.dataset.rod)));
}
function izberiVrsto(rod) {
  S.rod = rod;
  $('vrste').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rod === rod)));
  posodobi();
}

// ------------------------------------------------------------------ zavihki
function zavihki(pred, kljuc, ob) {
  document.querySelectorAll(`[id^="z${pred}-"]`).forEach((b) => b.addEventListener('click', () => {
    S[kljuc] = b.dataset.zavihek;
    document.querySelectorAll(`[id^="z${pred}-"]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll(`[id^="p${pred}-"]`).forEach((p) => prikazi(p, p.id === `p${pred}-${S[kljuc]}`));
    if (ob) ob(S[kljuc]);
    posodobi();
  }));
}
function odpriZavihek(pred, ime) { $(`z${pred}-${ime}`).click(); }

// ------------------------------------------------------------------ 2a. LiDAR
async function naloziLidar(buf, ime, vir) {
  $('lidarSporocilo').className = 'iz-sporocilo'; $('lidarSporocilo').textContent = 'Berem oblak točk …';
  try {
    const oblak = await beriOblak(buf, ime);
    S.lidar = { oblak, p: pripravi(oblak, $('osGor').value), vir };
    S.lidarIme = ime;
    preracunajLidar();
  } catch (e) {
    S.lidar = null; S.lidarMeritev = null;
    $('lidarSporocilo').className = 'iz-sporocilo opozorilo';
    $('lidarSporocilo').textContent = `Datoteke ni bilo mogoče prebrati (${e.message}). Podprte so oblike PLY, OBJ, XYZ, CSV in DDT1.`;
    posodobi();
  }
}
function preracunajLidar() {
  const h = +$('rezVisina').value, pas = +$('rezPas').value;
  $('rezIzpis').textContent = m(h, 2); $('pasIzpis').textContent = `±${m(pas, 2)}`;
  if (!S.lidar) return;
  const t0 = performance.now();
  const r = izmeriDBH(S.lidar.p, { h, pas, korekcija: $('korekcija').checked });
  r.ms = performance.now() - t0;
  S.lidarMeritev = r.krog ? r : null;
  prikazi($('prerezPrazno'), false);
  const pl = $('prerez'); narisiPrerez(pl, r);
  const sp = $('lidarSporocilo');
  if (!r.krog) {
    sp.className = 'iz-sporocilo opozorilo'; sp.textContent = r.napaka; dl($('lidarIzid'), [['Točk v rezu', fmt(r.tockVRezu)]]);
    posodobi(); return;
  }
  r.dd = negotovostLidar(r);
  dl($('lidarIzid'), [
    ['Izmerjeni d1,3', cm(r.dbh), 'glavna'],
    ['Pokritost loka', `${fmt(r.pokritost)}°`],
    ['Točk v rezu', fmt(r.tockVRezu)],
    ['Na krogu (inlierji)', pct(r.delezInlier)],
    ['RMS ostanek', cm(r.rmsCm, 2)],
    ['Negotovost', `±${cm(r.dd)}`],
  ]);
  const opoz = [];
  if (r.pokritost < 180) opoz.push(`Lok pokriva samo ${fmt(r.pokritost)}°, deblo obhodi v celoti.`);
  if (r.delezInlier < 0.3) opoz.push('Na krogu je manj kot 30 % točk v rezu (veje, več debel ali šum). Preveri prerez in višino reza.');
  if (r.rmsCm > 2) opoz.push('Velik ostanek prileganja. Lubje je hrapavo ali sken je šumen.');
  sp.className = 'iz-sporocilo' + (opoz.length ? ' opozorilo' : '');
  sp.textContent = opoz.length ? opoz.join(' ') : `Oblak ${S.lidar.vir || S.lidarIme}: ${fmt(S.lidar.p.n)} točk, os ${S.lidar.p.os} navzgor, tla na ${m(r.tla, 2)}. Izračun v brskalniku ${fmt(r.ms)} ms.`;
  posodobi();
}
async function preizkusLidar(id, rod, ime, katalogId) {
  odpriZavihek('D', 'lidar');
  $('korekcija').checked = false;        // MLS ni iPhone, popravek se ne uporabi
  $('osGor').value = 'auto';
  $('lidarSporocilo').className = 'iz-sporocilo'; $('lidarSporocilo').textContent = `Nalagam pravi sken parka (${ime}) …`;
  const odg = await fetch(`../drevesa/${id}/oblak/clean.bin`);
  const buf = await odg.arrayBuffer();
  izberiVrsto(rod);
  // višina in krošnja iz parkovnega skena, če uporabnik še ni vnesel svojih
  const t = S.katalog?.trees.find((x) => x.id === katalogId);
  if (t && S.zavH === 'rocno') { $('hRocno').value = t.summary.height_m.toFixed(1); $('oRocno').value = t.summary.crown_spread_m.toFixed(1); }
  await naloziLidar(buf, `${id}/clean.bin`, `${ime} (MLS, park)`);
}

// ------------------------------------------------------------------ merilno platno s točkami in 3× lupo
class MerilnoPlatno {
  constructor(platno, lupa, tocke, obSpremembi) {
    this.c = platno; this.ctx = platno.getContext('2d'); this.lupa = lupa; this.lctx = lupa.getContext('2d');
    this.tocke = tocke;    // [{ x, y, barva, oznaka, par }]
    this.slika = null; this.ob = obSpremembi; this.vlek = -1;
    platno.addEventListener('pointerdown', (e) => this.dol(e));
    platno.addEventListener('pointermove', (e) => this.premik(e));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => platno.addEventListener(t, () => this.gor()));
  }
  nastaviSliko(vir) {     // vir: canvas ali img
    this.slika = vir; this.c.width = vir.naturalWidth || vir.width; this.c.height = vir.naturalHeight || vir.height;
    this.risi();
  }
  poz(e) { const r = this.c.getBoundingClientRect(); return { x: (e.clientX - r.left) * (this.c.width / r.width), y: (e.clientY - r.top) * (this.c.height / r.height), s: this.c.width / r.width }; }
  dol(e) {
    if (!this.slika) return;
    const p = this.poz(e); let naj = -1, nd = 34 * p.s;
    this.tocke.forEach((t, i) => { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < nd) { nd = d; naj = i; } });
    if (naj < 0) return;
    e.preventDefault(); this.vlek = naj; this.odmik = { x: this.tocke[naj].x - p.x, y: this.tocke[naj].y - p.y };
    this.c.setPointerCapture?.(e.pointerId); this.premik(e);
  }
  premik(e) {
    if (this.vlek < 0) return;
    e.preventDefault();
    const p = this.poz(e), t = this.tocke[this.vlek];
    t.x = Math.max(0, Math.min(this.c.width, p.x + this.odmik.x)); t.y = Math.max(0, Math.min(this.c.height, p.y + this.odmik.y));
    this.risi(); this.risiLupo(t, e); this.ob();
  }
  gor() { if (this.vlek >= 0) { this.vlek = -1; this.lupa.hidden = true; this.risi(); } }
  risiLupo(t, e) {
    const L = this.lupa, k = 3, r = this.c.getBoundingClientRect(), okv = this.c.parentElement.getBoundingClientRect();
    L.hidden = false;
    const W = L.width, vir = W / k * (this.c.width / r.width);   // izsek v pikslih slike, ki ga lupa poveča 3 krat glede na zaslon
    this.lctx.save(); this.lctx.clearRect(0, 0, W, W);
    this.lctx.beginPath(); this.lctx.arc(W / 2, W / 2, W / 2, 0, Math.PI * 2); this.lctx.clip();
    this.lctx.fillStyle = '#fff'; this.lctx.fillRect(0, 0, W, W);
    this.lctx.drawImage(this.c, t.x - vir / 2, t.y - vir / 2, vir, vir, 0, 0, W, W);
    this.lctx.strokeStyle = t.barva; this.lctx.lineWidth = 2;
    this.lctx.beginPath(); this.lctx.moveTo(W / 2 - 22, W / 2); this.lctx.lineTo(W / 2 + 22, W / 2); this.lctx.moveTo(W / 2, W / 2 - 22); this.lctx.lineTo(W / 2, W / 2 + 22); this.lctx.stroke();
    this.lctx.restore();
    // lupa nad prstom, na robu se premakne na drugo stran
    const sx = e.clientX - okv.left, sy = e.clientY - okv.top, w = L.offsetWidth || 132;
    let lx = sx - w / 2, ly = sy - w - 36;
    if (ly < 4) ly = sy + 36;
    lx = Math.max(4, Math.min(okv.width - w - 4, lx));
    L.style.left = `${lx}px`; L.style.top = `${ly}px`;
  }
  risi() {
    const c = this.ctx, W = this.c.width; c.clearRect(0, 0, W, this.c.height);
    if (!this.slika) return;
    c.drawImage(this.slika, 0, 0, W, this.c.height);
    const lw = Math.max(2, W / 300), rt = Math.max(9, W / 70);
    const pari = {};
    this.tocke.forEach((t) => { (pari[t.par] = pari[t.par] || []).push(t); });
    for (const p of Object.values(pari)) {
      if (p.length !== 2) continue;
      c.strokeStyle = p[0].barva; c.lineWidth = lw; c.setLineDash([lw * 3, lw * 2]);
      c.beginPath(); c.moveTo(p[0].x, p[0].y); c.lineTo(p[1].x, p[1].y); c.stroke(); c.setLineDash([]);
    }
    this.tocke.forEach((t, i) => {
      c.lineWidth = lw; c.strokeStyle = '#fff'; c.fillStyle = t.barva;
      c.beginPath(); c.arc(t.x, t.y, rt, 0, Math.PI * 2); c.globalAlpha = i === this.vlek ? 0.35 : 0.85; c.fill(); c.globalAlpha = 1; c.stroke();
      c.beginPath(); c.moveTo(t.x - rt * 0.5, t.y); c.lineTo(t.x + rt * 0.5, t.y); c.moveTo(t.x, t.y - rt * 0.5); c.lineTo(t.x, t.y + rt * 0.5); c.stroke();
      c.font = `600 ${rt * 1.25}px system-ui, sans-serif`; c.fillStyle = t.barva; c.strokeStyle = '#fff'; c.lineWidth = lw * 1.5;
      c.strokeText(t.oznaka, t.x + rt * 1.3, t.y - rt * 0.6); c.fillText(t.oznaka, t.x + rt * 1.3, t.y - rt * 0.6);
    });
  }
  razdalja(par) { const p = this.tocke.filter((t) => t.par === par); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
}

function naloziSliko(file) {
  return new Promise((ok, ne) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      // pomanjšaj na največ 1600 px (hitrost na telefonu), orientacija EXIF je v sodobnih brskalnikih že upoštevana
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c);
    };
    img.onerror = () => ne(new Error('slike ni bilo mogoče odpreti'));
    img.src = url;
  });
}

// ------------------------------------------------------------------ 2b. foto debla z merilom in korekcijo perspektive valja
// k: navidezni polmer v ravnini merila (m), ds: razdalja kamere do lubja (m).
// Lega »lubje«: merilo je na sprednji strani debla (razdalja ds). Obris valja vidimo pod kotom sin α = R / (ds + R),
// v ravnini merila je navidezni polmer k = ds · tan α, zato je R = (k² + k · √(k² + ds²)) / ds.
// Lega »robovi«: merilo je v ravnini dotikališč obrisa, tedaj je k = R · √(1 − (R/d)²), d = ds + R (rešimo z iteracijo).
export function popravekValja(Dnav, ds, lega) {
  const k = Dnav / 2;
  if (!(k > 0) || !(ds > 0)) return Dnav;
  if (lega === 'lubje') return 2 * (k * k + k * Math.sqrt(k * k + ds * ds)) / ds;
  let R = k;
  for (let i = 0; i < 40; i++) R = k / Math.sqrt(Math.max(1e-6, 1 - (R / (ds + R)) ** 2));
  return 2 * R;
}

let platnoDeblo;
function meriloDebloCm() { const v = $('meriloDeblo').value; return v === 'po-meri' ? +$('poMeri').value : +v; }
function preracunajFotoDeblo() {
  const ds = +$('razdalja').value; $('razdaljaIzpis').textContent = m(ds, 2);
  prikazi($('poMeriPolje'), $('meriloDeblo').value === 'po-meri');
  if (!platnoDeblo?.slika) return;
  const L = meriloDebloCm() / 100, pxM = platnoDeblo.razdalja('m'), pxD = platnoDeblo.razdalja('d');
  if (!(pxM > 2)) return;
  const lega = $('legaMerila').value;
  const Dnav = pxD / pxM * L, D = popravekValja(Dnav, ds, lega);
  const Dp = popravekValja(Dnav, ds + 0.25, lega), Dm = popravekValja(Dnav, Math.max(0.5, ds - 0.25), lega);
  const dd = Math.hypot(0.03 * D * 100, Math.abs(Dp - Dm) / 2 * 100, 0.3);
  S.fotoD = { D: D * 100, Dnav: Dnav * 100, dd, popravek: D / Dnav - 1, ds, lega, L: L * 100, pxM, pxD };
  dl($('fotoDebloIzid'), [
    ['d1,3 s korekcijo', cm(D * 100), 'glavna'],
    ['Navidezni premer', cm(Dnav * 100)],
    ['Korekcija valja', `+${pct(D / Dnav - 1, 1)}`],
    ['Merilo na sliki', `${fmt(pxM)} px`],
    ['Deblo na sliki', `${fmt(pxD)} px`],
    ['Negotovost', `±${cm(dd)}`],
  ]);
  const sp = $('fotoDebloSporocilo'); sp.className = 'iz-sporocilo';
  sp.textContent = `Brez korekcije perspektive bi premer podcenili za ${pct(1 - Dnav / D, 1)}. Pri razdalji ${m(ds, 2)} vidiš le del oboda debla.`;
  if (pxM < 60) { sp.className = 'iz-sporocilo opozorilo'; sp.textContent = 'Merilo je na sliki zelo majhno. Približaj se ali uporabi list A4.'; }
  posodobi();
}

// Vzorčna fotka: lipa s premerom 46 cm, list A4 pokončno na lubju, kamera 1,5 m od lubja v višini 1,30 m, goriščnica 1500 px.
function vzorcnaFotkaDebla() {
  const W = 900, H = 1200, f = 1500, ds = 1.5, R = 0.23, d = ds + R, pxM = f / ds;
  const hw = f * Math.tan(Math.asin(R / d)), cx = W / 2, cy = H / 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let s = 12345; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // ozadje: zabrisan park
  const nebo = g.createLinearGradient(0, 0, 0, H); nebo.addColorStop(0, '#cfd9d0'); nebo.addColorStop(0.55, '#8fa585'); nebo.addColorStop(0.8, '#6f8a5a'); nebo.addColorStop(1, '#5d7a45');
  g.fillStyle = nebo; g.fillRect(0, 0, W, H);
  g.filter = 'blur(14px)';
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${60 + rnd() * 40},${90 + rnd() * 50},${50 + rnd() * 30},0.5)`; g.beginPath(); g.arc(rnd() * W, 200 + rnd() * 700, 30 + rnd() * 90, 0, 7); g.fill(); }
  g.filter = 'none';
  // deblo: valj s senčenjem, spodaj rahlo razširjen koreničnik
  const tl = (y) => cx - hw - Math.max(0, (y - 980) * 0.35), tr = (y) => cx + hw + Math.max(0, (y - 980) * 0.3);
  const sen = g.createLinearGradient(cx - hw, 0, cx + hw, 0);
  sen.addColorStop(0, '#3d3a35'); sen.addColorStop(0.25, '#6d6860'); sen.addColorStop(0.5, '#86807a'); sen.addColorStop(0.78, '#6a655d'); sen.addColorStop(1, '#34312c');
  g.fillStyle = sen; g.beginPath(); g.moveTo(tl(0), 0); for (let y = 0; y <= H; y += 20) g.lineTo(tl(y), y); for (let y = H; y >= 0; y -= 20) g.lineTo(tr(y), y); g.closePath(); g.fill();
  // lubje lipe: plitve navpične razpoke, mrežasto prepletene
  g.save(); g.clip();
  for (let i = 0; i < 95; i++) {
    const u = rnd() * 2 - 1, x0 = cx + hw * Math.sin(u * 1.45);
    g.strokeStyle = `rgba(30,27,24,${0.25 + rnd() * 0.4})`; g.lineWidth = 1 + rnd() * 3.2 * Math.cos(u);
    g.beginPath(); let x = x0, y = rnd() * H - 200; g.moveTo(x, y);
    const len = 120 + rnd() * 380; for (let k = 0; k < len; k += 14) { x += (rnd() - 0.5) * 5 * Math.cos(u); y += 14; g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,140,70,${0.15 + rnd() * 0.2})`; g.beginPath(); g.ellipse(cx - hw * 0.6 + rnd() * hw * 0.5, 900 + rnd() * 250, 8 + rnd() * 25, 4 + rnd() * 10, 0, 0, 7); g.fill(); }
  g.restore();
  // list A4 pokončno na lubju: 29,7 cm navpično, 21 cm se ovije okoli debla (vidna širina = tetiva)
  const vis = 0.297 * pxM, kot = 0.21 / R, tet = 2 * R * Math.sin(kot / 2) * pxM;
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetX = 4;
  const pap = g.createLinearGradient(cx - tet / 2, 0, cx + tet / 2, 0); pap.addColorStop(0, '#d9d8d2'); pap.addColorStop(0.5, '#fbfbf8'); pap.addColorStop(1, '#cfcdc6');
  g.fillStyle = pap; g.fillRect(cx - tet / 2, cy - vis / 2, tet, vis); g.restore();
  g.fillStyle = '#9a978f'; g.font = '600 26px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('A4', cx, cy - vis / 2 + 40);
  g.strokeStyle = '#b9b6ae'; g.lineWidth = 2; g.strokeRect(cx - tet / 2, cy - vis / 2, tet, vis);
  g.fillStyle = 'rgba(23,29,26,.75)'; g.font = '20px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('Vzorčna fotka: lipa, d1,3 46 cm, 1,5 m od lubja', 16, H - 18);
  return { c, tocke: [[cx, cy - vis / 2], [cx, cy + vis / 2], [cx - hw, cy + 40], [cx + hw, cy + 40]] };
}

function nastaviTockeDeblo(t) {
  const [m1, m2, d1, d2] = t;
  platnoDeblo.tocke = [
    { x: m1[0], y: m1[1], barva: '#7d522d', oznaka: 'M1', par: 'm' }, { x: m2[0], y: m2[1], barva: '#7d522d', oznaka: 'M2', par: 'm' },
    { x: d1[0], y: d1[1], barva: '#a63a2b', oznaka: 'D1', par: 'd' }, { x: d2[0], y: d2[1], barva: '#a63a2b', oznaka: 'D2', par: 'd' },
  ];
}

// ------------------------------------------------------------------ 2c. trak
function preracunajTrak(vir) {
  const ob = +$('obseg').value, d = +$('dbhRocno').value;
  if (vir === 'obseg' && ob > 0) $('dbhRocno').value = '';
  if (vir === 'dbh' && d > 0) $('obseg').value = '';
  const D = vir === 'dbh' || (!(ob > 0) && d > 0) ? d : ob / Math.PI;
  S.trak = D > 0 ? { D, dd: 0.5 } : null;
  dl($('trakIzid'), S.trak ? [['d1,3', cm(D), 'glavna'], ['Obseg', cm(D * Math.PI)], ['Negotovost', '±0,5 cm']] : []);
  posodobi();
}

// ------------------------------------------------------------------ 3a. foto drevesa
let platnoDrevo;
function preracunajFotoDrevo() {
  const mer = $('meriloDrevo').value;
  prikazi($('clovekPolje'), mer === 'clovek');
  if (!platnoDrevo?.slika) return;
  let L, relM, opisM;
  if (mer === 'clovek') { L = +$('clovekVisina').value; relM = 0.06; opisM = `človek ${m(L, 2)}`; }
  else if (mer === 'palica') { L = 2.0; relM = 0.04; opisM = 'palica 2,0 m'; }
  else {
    const D = trenutniD(); L = D ? D.D / 100 : NaN; relM = D ? Math.hypot(D.dd / D.D, 4 / Math.max(4, platnoDrevo.razdalja('m'))) : 1;
    opisM = D ? `izmerjeni d1,3 ${cm(D.D)}` : 'd1,3 še ni izmerjen';
  }
  const pxM = platnoDrevo.razdalja('m');
  if (!(L > 0) || !(pxM > 2)) { S.fotoH = null; posodobi(); return; }
  const H = platnoDrevo.razdalja('h') / pxM * L, O = platnoDrevo.razdalja('o') / pxM * L;
  // naklon telefona: vsaka stopinja da 1 do 3,4 % napake višine (raziskava 13. 12. 2026), sredina 2,2 % na stopinjo nad 2°.
  // Brez podatka o naklonu (naložena fotografija, telefon brez senzorja) prištejemo 15 %, kar ustreza
  // neznanemu nagibu okoli 5 do 10° (geometrija: 5° da 5 do 11 %, 10° da 10 do 20 % podcenitve; Janova odločitev V10).
  const brezNaklona = S.nagib == null;
  const nagib = brezNaklona ? 0.15 : Math.max(0, Math.abs(S.nagib) - 2) * 0.022;
  const relH = Math.hypot(0.07, relM, nagib), relO = Math.hypot(0.09, relM);
  S.fotoH = { H, O, dH: H * relH, dO: O * relO, opisM };
  dl($('fotoDrevoIzid'), [['Višina H', m(H), 'glavna'], ['Krošnja Ø', m(O), 'glavna'], ['Merilo', opisM], ['Negotovost H', `±${m(H * relH)} (${pct(relH)})`], ['Negotovost Ø', `±${m(O * relO)} (${pct(relO)})`]]);
  const sp = $('fotoDrevoSporocilo'); sp.className = 'iz-sporocilo'; sp.textContent = '';
  if (mer === 'dbh') { sp.className = 'iz-sporocilo opozorilo'; sp.textContent = 'Premer debla je kratko merilo: napaka ene točke za nekaj pikslov se pri višini poveča desetkrat. Raje uporabi človeka ali palico.'; }
  else if (pxM < 0.06 * platnoDrevo.c.height) { sp.className = 'iz-sporocilo opozorilo'; sp.textContent = 'Merilo je na sliki kratko. Natančnost bo manjša.'; }
  else if (brezNaklona) { sp.className = 'iz-sporocilo opozorilo'; sp.textContent = 'Naklon telefona ob posnetku ni znan, zato je razpon višine širši. Če je bil telefon nagnjen navzgor, je višina lahko podcenjena za 10 % ali več.'; }
  posodobi();
}

async function vzorcnaFotkaDrevesa() {
  const t = S.katalog?.trees.find((x) => x.id === 't006');
  const med = t?.compare_media?.elevation || { file: './drevesa/t006/risbe/tus-poletje-elevation-1080.webp', px_per_m: 143.0715, origin_px: [789.5, 1965.7], width_px: 1579 };
  const img = new Image(); img.src = '../' + med.file.replace(/^\.\//, '');
  await img.decode();
  const W = img.naturalWidth, Hh = img.naturalHeight, k = W / med.width_px, ppm = med.px_per_m * k;
  const ox = med.origin_px[0] * k, oy = med.origin_px[1] * k;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); g.drawImage(img, 0, 0);
  // obseg risbe: najtemnejše točke (črnilo), vrh in najširši del krošnje
  const pod = g.getImageData(0, 0, W, Hh).data;
  let vrh = Hh, levo = W, desno = 0, yl = 0, yd = 0;
  for (let y = 0; y < oy - 0.5 * ppm; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (pod[i] + pod[i + 1] + pod[i + 2] > 3 * 150) continue;
    if (y < vrh) vrh = y; if (x < levo) { levo = x; yl = y; } if (x > desno) { desno = x; yd = y; }
  }
  // človek 1,75 m desno ob deblu, v isti ravnini kot drevo
  const ch = 1.75 * ppm, px = ox + 1.1 * ppm;
  g.save(); g.fillStyle = 'rgba(125,82,45,.88)';
  g.beginPath(); g.arc(px, oy - ch + ch * 0.065, ch * 0.065, 0, 7); g.fill();
  g.beginPath(); g.roundRect(px - ch * 0.11, oy - ch * 0.86, ch * 0.22, ch * 0.42, ch * 0.05); g.fill();
  g.fillRect(px - ch * 0.095, oy - ch * 0.47, ch * 0.08, ch * 0.47); g.fillRect(px + ch * 0.015, oy - ch * 0.47, ch * 0.08, ch * 0.47);
  g.restore();
  g.strokeStyle = '#8f8a80'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, oy); g.lineTo(W, oy); g.stroke();
  g.fillStyle = 'rgba(23,29,26,.75)'; g.font = `${Math.round(W / 45)}px system-ui, sans-serif`;
  g.fillText('Vzorčna fotka: oreh iz parka, risba 1:100, človek 1,75 m', 12, Hh - 12);
  platnoDrevo.tocke = [
    { x: px, y: oy, barva: '#7d522d', oznaka: 'M1', par: 'm' }, { x: px, y: oy - ch, barva: '#7d522d', oznaka: 'M2', par: 'm' },
    { x: ox, y: oy, barva: '#a63a2b', oznaka: 'V1', par: 'h' }, { x: ox, y: vrh, barva: '#a63a2b', oznaka: 'V2', par: 'h' },
    { x: levo, y: yl, barva: '#1e4d3b', oznaka: 'K1', par: 'o' }, { x: desno, y: yd, barva: '#1e4d3b', oznaka: 'K2', par: 'o' },
  ];
  $('meriloDrevo').value = 'clovek'; $('clovekVisina').value = '1.75';
  platnoDrevo.nastaviSliko(c); prikazi($('drevoPrazno'), false);
  izberiVrsto('Juglans');
  preracunajFotoDrevo();
}

function privzeteTockeDrevo(Wc, Hc) {
  return [
    { x: Wc * 0.72, y: Hc * 0.92, barva: '#7d522d', oznaka: 'M1', par: 'm' }, { x: Wc * 0.72, y: Hc * 0.8, barva: '#7d522d', oznaka: 'M2', par: 'm' },
    { x: Wc * 0.5, y: Hc * 0.92, barva: '#a63a2b', oznaka: 'V1', par: 'h' }, { x: Wc * 0.5, y: Hc * 0.08, barva: '#a63a2b', oznaka: 'V2', par: 'h' },
    { x: Wc * 0.2, y: Hc * 0.4, barva: '#1e4d3b', oznaka: 'K1', par: 'o' }, { x: Wc * 0.8, y: Hc * 0.4, barva: '#1e4d3b', oznaka: 'K2', par: 'o' },
  ];
}

// libela: kot nagiba telefona okoli vodoravne osi (pokončni telefon: beta = 90°)
async function vklopiLibelo() {
  const b = $('libela'), izpis = $('libelaIzpis');
  if (S.libela) { window.removeEventListener('deviceorientation', S.libela); S.libela = null; b.setAttribute('aria-pressed', 'false'); izpis.textContent = ''; return; }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') throw new Error('dovoljenje zavrnjeno');
    }
  } catch (e) { izpis.className = 'iz-sporocilo opozorilo'; izpis.textContent = `Libela ni na voljo (${e.message}).`; return; }
  if (typeof DeviceOrientationEvent === 'undefined') { izpis.className = 'iz-sporocilo opozorilo'; izpis.textContent = 'Ta naprava ne sporoča nagiba.'; return; }
  izpis.className = 'iz-sporocilo'; izpis.textContent = 'Libela čaka na senzor nagiba …';
  S.libela = (e) => {
    if (e.beta == null) return;
    const nagib = e.beta - 90; S.nagib = nagib;
    izpis.className = 'iz-sporocilo' + (Math.abs(nagib) > 5 ? ' opozorilo' : '');
    izpis.textContent = `Nagib telefona ${fmt(nagib, 1)}°. ${Math.abs(nagib) > 5 ? 'Več kot 5°: navpične črte se zbližujejo, višina bo manj natančna (okoli 2 % na stopinjo). Odmakni se in drži telefon pokončno.' : 'Dobro, telefon je pokončen.'}`;
  };
  window.addEventListener('deviceorientation', S.libela); b.setAttribute('aria-pressed', 'true');
}

// ------------------------------------------------------------------ zbiranje meritev
function trenutniD() {
  if (S.zavD === 'lidar' && S.lidarMeritev) return { D: S.lidarMeritev.dbh, dd: S.lidarMeritev.dd, metoda: 'lidar', opis: S.lidar?.vir?.includes('MLS') ? 'oblak točk MLS' : 'iPhone LiDAR' };
  if (S.zavD === 'foto' && S.fotoD) return { D: S.fotoD.D, dd: S.fotoD.dd, metoda: 'foto', opis: 'foto debla z merilom' };
  if (S.zavD === 'trak' && S.trak) return { D: S.trak.D, dd: S.trak.dd, metoda: 'trak', opis: 'merilni trak' };
  return null;
}
function trenutniHO() {
  if (S.zavH === 'foto' && S.fotoH) return { ...S.fotoH, metoda: 'foto', opis: 'foto drevesa z merilom' };
  const H = +$('hRocno').value, O = +$('oRocno').value;
  if (S.zavH === 'rocno' && H > 0 && O > 0) return { H, O, dH: H * 0.05, dO: O * 0.05, metoda: 'rocno', opis: 'ročni vnos (višinomer, trak)' };
  return null;
}

// ------------------------------------------------------------------ rezultati
function posodobi() {
  const D = trenutniD(), HO = trenutniHO();
  laiTloris(HO ? HO.O : null);
  const nat = $('natancnost');
  if (!D || !HO) {
    nat.style.setProperty('--b', 'var(--las-temna)');
    nat.innerHTML = `<h3 id="rN">Natančnost meritve</h3><p class="iz-pod">${!D ? 'Izmeri prsni premer (korak 2).' : 'Vnesi višino in krošnjo (korak 3).'}</p>`;
    $('eko').innerHTML = ''; $('primerjava').innerHTML = ''; $('metodologija').innerHTML = metodologija(null, D, HO);
    return;
  }
  const r = izracunaj({ rod: S.rod, d: D.D, dd: D.dd, H: HO.H, dH: HO.dH, O: HO.O, dO: HO.dO, metodaD: D.metoda });
  S.izid = r; S.D = D; S.HO = HO;
  narisiNatancnost(r, D, HO);
  narisiEko(r);
  narisiPrimerjavo(r);
  $('metodologija').innerHTML = metodologija(r, D, HO);
  document.body.dataset.izracun = `${r.vhod.d.toFixed(2)}|${r.zanesljivost}`;
}

function narisiNatancnost(r, D, HO) {
  const barva = { Visoka: '#3fae6a', Srednja: '#e0a526', Okvirna: '#d0533c' }[r.zanesljivost];
  const luc = (l, ime) => `<i data-l="${l}" class="${r.zanesljivost === ime ? 'on' : ''}"></i>`;
  const n = r.merilna;
  $('natancnost').style.setProperty('--b', barva);
  $('natancnost').innerHTML = `
   <h3 id="rN">Natančnost meritve</h3>
   <div class="iz-semafor"><span class="iz-luci" aria-hidden="true">${luc('v', 'Visoka')}${luc('s', 'Srednja')}${luc('o', 'Okvirna')}</span>
    <span class="iz-raven" id="zanesljivost">${r.zanesljivost}</span><span class="iz-pod">premer: ${D.opis}, višina: ${HO.opis}</span></div>
   <dl class="iz-razponi">
    <div><dt>Prsni premer</dt><dd id="izDbh">${fmt(D.D, 1)} ± ${fmt(D.dd, 1)} cm</dd></div>
    <div><dt>Višina</dt><dd>${fmt(HO.H, 1)} ± ${fmt(HO.dH, 1)} m</dd></div>
    <div><dt>Krošnja Ø</dt><dd>${fmt(HO.O, 1)} ± ${fmt(HO.dO, 1)} m</dd></div>
    <div><dt>Zaloga CO₂</dt><dd>±${pct(n.co2)}</dd></div>
    <div><dt>Vrednost drevesa</dt><dd>±${pct(n.vrednost)}</dd></div>
    <div><dt>Dež in prah</dt><dd>±${pct(n.dez)}</dd></div>
   </dl>
   ${r.opozorila.map((o) => `<p class="iz-sporocilo opozorilo">${o}</p>`).join('')}
   <p class="iz-pod samo-podrobno">Merilna napaka se v CO₂ prenese z eksponentom enačbe biomase (${fmt(r.skupina.b1, 2)} × ${pct(n.relD, 1)} = ${pct(n.co2Linearno, 1)}), v vrednost s kvadratom premera (2 × ${pct(n.relD, 1)}), v dež in delce s kvadratom širine krošnje (2 × ${pct(n.relO, 1)}).</p>`;
}

function kartica(naslov, st, enota, opis, razpon) {
  return `<article><h4>${naslov}</h4><div class="st">${st}<small>${enota}</small></div>${opis ? `<p>${opis}</p>` : ''}${razpon ? `<p class="samo-podrobno">${razpon}</p>` : ''}</article>`;
}
function narisiEko(r) {
  const s = r.s, z = r.razpon, co2 = sred(s.co2T), o2 = sred(s.o2Leto), dez = sred(s.dez);
  const dni = o2 / (KISIK_CLOVEK_KG / 365);
  const nad = s.nad;
  $('eko').innerHTML = [
    kartica('Shranjen ogljik', fmt(co2, co2 < 1 ? 2 : 1), 't CO₂', `${fmt(co2 * 1000 / 0.12 / 1000, 0)} tisoč km z avtom (120 g na km)`,
      `Model ${fmt(s.co2T[0], 2)} do ${fmt(s.co2T[1], 2)} t, z merilno napako ${fmt(z.co2T[0], 2)} do ${fmt(z.co2T[1], 2)} t`),
    kartica('Kisik na leto', fmt(o2, 0), 'kg', `za ${fmt(dni, 0)} dni dihanja enega človeka`,
      `Model ${fmt(s.o2Leto[0])} do ${fmt(s.o2Leto[1])} kg, z merilno napako ${fmt(z.o2Leto[0])} do ${fmt(z.o2Leto[1])} kg`),
    kartica('Zadržan dež', fmt(dez, 1), 'm³ na leto', `${fmt(dez * 1000 / 200, 0)} polnih kadi po 200 L`,
      `Krošnja ${fmt(s.A, 1)} m², LAI ${fmt(s.lai, 1)}. Razpon ${fmt(z.dez[0], 1)} do ${fmt(z.dez[1], 1)} m³`),
    kartica('Prašni delci PM10', fmt(s.pm10, 0), 'g na leto', `PM2,5 ${fmt(s.pm25, 0)} g na leto`,
      `PM10 ${fmt(z.pm10[0])} do ${fmt(z.pm10[1])} g, PM2,5 ${fmt(z.pm25[0])} do ${fmt(z.pm25[1])} g (ARSO Bežigrad, i-Tree)`),
    kartica('Letne storitve', fmt(sred(s.storitve), 0), '€ na leto', 'vezava CO₂ in čistejši zrak',
      `Model ${fmt(s.storitve[0])} do ${fmt(s.storitve[1])} €, z merilno napako ${fmt(z.storitve[0])} do ${fmt(z.storitve[1])} €. CO₂ po ${fmt(UBA_EUR_T)} €/t (UBA 2025), PM2,5 po ${fmt(DEFRA_EUR_KG, 1)} €/kg (Defra 2025)`),
    kartica('Vrednost drevesa', nad ? fmt(zaokr(nad.nalozba), 0) : '?', '€', 'cena enako velikega drevesa s sajenjem in posekom',
      nad ? `Razpon ${eur(z.nalozba[0])} do ${eur(z.nalozba[1])}. CAVAT ${eur(s.cavat)} (${eur(z.cavat[0])} do ${eur(z.cavat[1])}). Dunajsko pravilo: ${nad.sadik} sadik, posaditi ${nad.posajenih}, skupaj ${eur(nad.dunaj)}` : ''),
  ].join('');
}

function narisiPrimerjavo(r) {
  const k = S.katalog, ref = S.referenca;
  if (!k || !ref) { $('primerjava').innerHTML = '<p class="iz-pod">Podatki parka se nalagajo …</p>'; return; }
  const hrast = k.trees.find((t) => t.id === 't001');
  const h10 = ref['hrast-10let'], sad = ref.sadika;
  const vrste = [
    { ime: 'Tvoje drevo', vase: true, h: r.vhod.H, o: r.vhod.O, co2: sred(r.s.co2T), eur: sred(r.s.storitve), A: r.s.A, o2: sred(r.s.o2Leto) },
    { ime: 'Rdeči hrast', h: hrast.summary.height_m, o: hrast.summary.crown_spread_m, co2: sred(hrast.summary.eco.co2_t), eur: sred(hrast.summary.eco.total_annual_services_eur_per_year) },
    { ime: 'Hrast (10 let)', h: h10.metrics.h, o: h10.metrics.d, co2: h10.metrics.co2, eur: h10.metrics.eur },
    { ime: 'Sadika lipe', h: sad.metrics.h, o: sad.metrics.d, co2: sad.metrics.co2, eur: sad.metrics.eur, A: sad.metrics.k, o2: sad.metrics.o2 },
  ];
  const meritve = [
    ['Višina', 'h', (v) => m(v, 1)], ['Krošnja Ø', 'o', (v) => m(v, 1)],
    ['Zaloga CO₂', 'co2', (v) => `${fmt(v, v < 0.1 ? 3 : v < 10 ? 2 : 1)} t`], ['Letne storitve', 'eur', (v) => `${fmt(v, v < 10 ? 1 : 0)} €`],
  ];
  const blok = ([naslov, kl, f]) => {
    const max = Math.max(...vrste.map((v) => v[kl]));
    return `<div class="iz-merilo"><h4>${naslov}</h4>${vrste.map((v) => {
      const w = Math.max(0.4, (v[kl] / max) * 100), dol = w > 62;
      return `<div class="iz-palica${v.vase ? ' vase' : ''}"><span>${v.ime}</span><span class="trak"><i style="width:${w}%"></i><b style="${dol ? `right:${100 - w}%;padding-right:6px;color:#fff` : `left:calc(${w}% + 6px)`}">${f(v[kl])}</b></span></div>`;
    }).join('')}</div>`;
  };
  const tv = vrste[0], sd = vrste[3];
  const nKr = tv.A / sd.A, nO2 = tv.o2 / sd.o2, nad = r.s.nad;
  $('primerjava').innerHTML = meritve.map(blok).join('') +
    `<p class="iz-nadomesti" id="nadomesti">Tvoje drevo nadomesti <b>${fmt(nKr, 0)} sadik lipe</b> po senci krošnje in <b>${fmt(nO2, 0)} sadik</b> po letnem kisiku.${nad && nad.sadik ? ` Po dunajskem pravilu bi za posek moral posaditi ${nad.posajenih} novih dreves.` : ''}</p>`;
}

// ------------------------------------------------------------------ metodologija in viri (Podrobno)
function metodologija(r, D, HO) {
  const L = S.lidarMeritev, F = S.fotoD;
  const korakiD = !D ? '<li>Prsni premer še ni izmerjen.</li>' : D.metoda === 'lidar' && L ? `
    <li>Oblak ${fmt(S.lidar.p.n)} točk, os ${S.lidar.p.os} navzgor, enote ${S.lidar.p.enote}. Tla: 0,5. percentil višin točk do 1,5 m od debla (${m(L.tla, 3)}).</li>
    <li>Vodoravni rez ${m(L.h, 2)} ± ${m(L.pas, 2)}: ${fmt(L.tockVRezu)} točk, gruča debla ob središču ${fmt(L.tockVGruci)} točk (mreža 3 cm).</li>
    <li>RANSAC krog (600 poskusov, prag 1,5 cm) izloči veje in šum, Kåsa krog na ${fmt(L.inlierjev)} točkah na krogu (${pct(L.delezInlier)}), ostanek RMS ${cm(L.rmsCm, 2)}, pokritost loka ${fmt(L.pokritost)}°.</li>
    <li>d1,3 = 2 × polmer = ${cm(L.dbhIzmerjen)}${L.korekcija ? `, popravek iPhone LiDAR minus ${fmt(KRIZAJ_PRISTRANSKOST_CM, 2)} cm = ${cm(L.dbh)}` : ''}. Negotovost ±${cm(L.dd)} (RMSE ${fmt(KRIZAJ_RMSE_CM, 2)} cm${L.korekcija ? ' brez pristranskosti 2,24 cm' : ''}, povečano pri kratkem loku ali velikem ostanku).</li>` : D.metoda === 'foto' && F ? `
    <li>Merilo ${cm(F.L)} meri na sliki ${fmt(F.pxM)} px, deblo ${fmt(F.pxD)} px. Navidezni premer v ravnini merila ${cm(F.Dnav)}.</li>
    <li>Korekcija perspektive valja pri razdalji ${m(F.ds, 2)} do lubja (${F.lega === 'lubje' ? 'merilo na lubju' : 'merilo v ravnini robov'}): d1,3 = ${cm(F.D)} (+${pct(F.popravek, 1)}).</li>
    <li>Negotovost ±${cm(F.dd)}: postavitev točk 3 %, razdalja ±0,25 m, najmanj 0,3 cm.</li>` : `<li>d1,3 = obseg / π = ${cm(D.D)}, negotovost ±0,5 cm.</li>`;
  const n = r?.merilna;
  const izracun = r ? `
   <h4>Izračun za tvoje drevo</h4>
   <ol>${korakiD}
    <li>Biomasa po Chojnacky idr. 2014 (${r.skupina.ime}): <span class="iz-enacba">ln(AGB) = ${fmt(r.skupina.b0, 4)} + ${fmt(r.skupina.b1, 4)} · ln(${fmt(r.vhod.d, 1)})</span> = ${fmt(r.s.agbKg, 0)} kg${r.ekstrapolirano ? ' (izven območja enačbe)' : ''}.</li>
    <li>Ogljik s koreninami ${fmt(r.s.ogljikT[0], 2)} do ${fmt(r.s.ogljikT[1], 2)} t, CO₂ = C × 44/12 = ${fmt(r.s.co2T[0], 2)} do ${fmt(r.s.co2T[1], 2)} t.</li>
    <li>Propagacija: <span class="iz-enacba">ΔCO₂/CO₂ ≈ b₁ · Δd/d = ${fmt(r.skupina.b1, 2)} × ${fmt(r.vhod.dd, 2)}/${fmt(r.vhod.d, 1)} = ${pct(n.co2Linearno, 1)}</span> (točno ${pct(n.co2, 1)}). Vrednost: <span class="iz-enacba">ΔV/V ≈ 2 · Δd/d = ${pct(n.vrednostLinearno, 1)}</span>. Dež in delci: <span class="iz-enacba">ΔA/A ≈ 2 · ΔØ/Ø = ${pct(n.povrsinaLinearno, 1)}</span>, k temu vrstni razpon LAI ${fmt(r.vrsta.laiRazpon[0], 1)} do ${fmt(r.vrsta.laiRazpon[1], 1)}.</li>
    <li>Krošnja π × (${fmt(r.vhod.O, 2)}/2)² = ${fmt(r.s.A, 1)} m². Dež: ARSO ${fmt(LJ.padavine)} mm, 25 do 40 % prestrezanja v obdobju z listi. Delci: i-Tree (Hirabayashi idr. 2022), PM10 ${LJ.pm10} µg/m³ in PM2,5 ${LJ.pm25} µg/m³ (ARSO Bežigrad).</li>
    <li>Zanesljivost »${r.zanesljivost}«: največja relativna merilna napaka med CO₂ (${pct(n.co2)}), površino krošnje (${pct(n.povrsinaLinearno)}) in višino (${pct(n.relH)}). Visoka do 16 %, srednja do 32 %, nad tem okvirna.</li>
   </ol>` : '';
  const vasaVrsta = D ? { lidar: 'lidar', foto: 'foto', trak: 'trak' }[D.metoda] : '';
  const vr = (k) => (k === vasaVrsta ? ' class="vasa"' : '');
  return `
   <h3 id="rM">Natančnost, metodologija in viri</h3>
   <div class="iz-vir" id="virKrizaj">
    <p><b>Jaka Križaj (2023):</b> <a href="${KRIZAJ_URL}" target="_blank" rel="noopener">Ocena uporabnosti tehnologije Apple Iphone Lidar za izmero dreves na vzorčnih ploskvah gozdne inventure</a>. Diplomsko delo, Univerza v Ljubljani, Biotehniška fakulteta, Oddelek za gozdarstvo in obnovljive gozdne vire, mentor Mitja Skudnik.</p>
    <p>Štiri krožne vzorčne ploskve na Rožniku (Ljubljana), Apple iPhone 13 Pro Max, obdelava v CloudCompare in R. Prsni premer je bil precenjen za 1,49 cm (RMSE 2,68 cm), relativne napake so bile večje pri tanjših drevesih, čas skeniranja na premer ni vplival. Vodoravne razdalje so bile podcenjene za 7,1 cm (RMSE 24,7 cm), napaka narašča s časom skeniranja.</p>
   </div>
   <div class="iz-vir" id="virGV">
    <p><b>Jaka Križaj, Mitja Skudnik (2025):</b> <a href="${GV_URL}" target="_blank" rel="noopener">Uporaba iPhone lidar tehnologije za izmero dreves na vzorčnih ploskvah gozdne inventure</a>. Geodetski vestnik 69(3): 301 do 315.</p>
    <p>87 dreves s premerom vsaj 10 cm, aplikacija 3D Scanner App (način LiDAR Advanced, domet 5 m). Prsni premer precenjen za 0,95 cm (5,6 %), RMSE 2,43 cm, v razredu 10 do 19,9 cm je odstopanje minus 1,48 cm. Razdalje podcenjene za 6,7 cm (RMSE 24,1 cm), RMSE razdalj z vrstnim redom skeniranja naraste z 9,7 na 35,5 cm. Lesna zaloga precenjena za 2,6 % (11,1 m³/ha). Skupaj z diplomo: precenjenost premera 0,95 do 1,49 cm, RMSE 2,43 do 2,68 cm, razdalje podcenjene za 6,7 do 7,1 cm, RMSE 24 do 25 cm.</p>
   </div>
   <h4>Primerjava natančnosti metod za prsni premer</h4>
   <div class="iz-tabela-okvir"><table class="iz-tabela" id="tabelaNatancnosti">
    <thead><tr><th>Metoda</th><th>Napaka</th><th>Vir</th></tr></thead>
    <tbody>
     <tr${vr('trak')}><td>Merilni trak, premerka</td><td>SD 0,3 do 0,5 cm (1,5 do 2,2 %); višinomer SD 0,5 m</td><td>Luoma idr. 2017, Forests 8(2): 38</td></tr>
     <tr><td>Ročni laserski skener (PLS)</td><td>RMSE 1,59 cm</td><td>Gollob idr. 2021, Remote Sensing 13: 3129</td></tr>
     <tr><td>Mobilni ali terestrični laserski skener (MLS, TLS, parkovni skeni)</td><td>RMSE okoli 1 do 2 cm; parkovni Kåsa ostanek 0,8 do 1,2 cm</td><td>Gollob idr. 2021; ta park</td></tr>
     <tr${vr('lidar')}><td>iPhone LiDAR, Križaj 2023</td><td>+1,49 cm, RMSE 2,68 cm</td><td>diploma UL BF</td></tr>
     <tr${vr('lidar')}><td>iPhone LiDAR, Križaj in Skudnik 2025</td><td>+0,95 cm, RMSE 2,43 cm</td><td>Geodetski vestnik 69(3)</td></tr>
     <tr><td>iPad Pro LiDAR, Gollob 2021</td><td>RMSE 3,13 cm (SiteScape), 3,64 cm (3D Scanner App), 4,51 cm (Polycam)</td><td>Remote Sensing 13: 3129</td></tr>
     <tr><td>iPad Pro LiDAR, Mokroš 2021</td><td>rRMSE 8,6 do 12,9 %</td><td>Int. J. Appl. Earth Obs. Geoinf. 104: 102512</td></tr>
     <tr><td>iPhone in iPad, ForestScanner (Tatsumi idr.)</td><td>RMSE okoli 2,3 cm (10,3 %), +0,2 cm</td><td>Methods Ecol. Evol. 14: 1603</td></tr>
     <tr${vr('foto')}><td>Foto debla s kartico ali A4 (ta modul)</td><td>ocena ±3 do 5 % s korekcijo valja; brez nje do minus 20 %</td><td>geometrijska izpeljava</td></tr>
     <tr><td>Foto celega drevesa z osebo (ta modul)</td><td>višina ±5 do 12 % s popravkom naklona ob posnetku (brez njega širše), krošnja ±8 do 12 %</td><td>naša geometrijska ocena, ne vrednost iz objavljene študije; za primerjavo telefon z naklonomerom 1,2 do 9,2 % (Villasante in Fernández 2014)</td></tr>
    </tbody></table></div>
   ${izracun}
   <h4>Korekcija perspektive valja</h4>
   <p>Deblo je valj, zato kamera z razdalje d do osi vidi samo obod med dotikališčema, pod kotom sin α = R/d. Če je merilo v ravnini dotikališč, velja <span class="iz-enacba">D = D_navidezni / √(1 − (R/d)²)</span>: pri d = 1,5 m je napaka brez korekcije pri premeru 60 cm okoli 2 %, pri 100 cm okoli 6 %. Če je merilo prislonjeno na lubje (bližje kameri za R), je napaka večja: <span class="iz-enacba">D_navidezni = D · √(d_s / (d_s + D))</span>, d_s je razdalja do lubja. Pri 1,5 m in premeru 46 cm to pomeni minus 12 %, zato modul privzeto računa to različico.${F ? ` Tvoja meritev: popravek +${pct(F.popravek, 1)}.` : ''}</p>
   <h4>Omejitve</h4>
   <ul>
    <li>LiDAR v iPhonu in iPadu seže do okoli 5 m (Luetzenburg idr. 2021, Scientific Reports 11: 22221). Za prsni premer je odličen, za višino visokih dreves pa ne, zato višino izmeri s fotografijo ali višinomerom.</li>
    <li>Pri tankih drevesih (d1,3 pod 20 cm) napaka 2,43 cm pomeni okoli 30 % v zalogi CO₂ (pri 15 cm skoraj 40 %). Uporabi trak ali bližnjo fotko s kartico.</li>
    <li>Safari na iOS ne podpira WebXR in Depth Sensing API, zato spletna stran do LiDAR-ja ne more neposredno. Zato modul uvozi sken iz aplikacije (PLY, OBJ, XYZ), vse teče v brskalniku brez strežnika.</li>
    <li>Enačbe biomase so gozdne in severnoameriške, LAI je vrstno modeliran. Zdravje, poškodbe in obrezovanje niso upoštevani.</li>
   </ul>
   <h4>Drugi viri</h4>
   <ul>
    <li>Gollob C., Ritter T., Kraßnitzer R., Tockner A., Nothdurft A. (2021). Measurement of forest inventory parameters with Apple iPad Pro and integrated LiDAR technology. Remote Sensing 13(16): 3129. <a href="https://doi.org/10.3390/rs13163129" target="_blank" rel="noopener">doi.org/10.3390/rs13163129</a></li>
    <li>Mokroš M. idr. (2021). Novel low cost mobile mapping systems for forest inventories as terrestrial laser scanning alternatives. Int. J. Appl. Earth Obs. Geoinf. 104: 102512. <a href="https://doi.org/10.1016/j.jag.2021.102512" target="_blank" rel="noopener">doi.org/10.1016/j.jag.2021.102512</a></li>
    <li>Tatsumi S., Yamaguchi K., Furuya N. (2023). ForestScanner: A mobile application for measuring and mapping trees with LiDAR equipped iPhone and iPad. Methods in Ecology and Evolution 14(7): 1603 do 1609. <a href="https://doi.org/10.1111/2041-210X.13900" target="_blank" rel="noopener">doi.org/10.1111/2041-210X.13900</a></li>
    <li>Luoma V., Saarinen N., Wulder M. A., White J. C., Vastaranta M., Holopainen M., Hyyppä J. (2017). Assessing precision in conventional field measurements of individual tree attributes. Forests 8(2): 38. <a href="https://doi.org/10.3390/f8020038" target="_blank" rel="noopener">doi.org/10.3390/f8020038</a></li>
    <li>Luetzenburg G., Kroon A., Bjørk A. A. (2021). Evaluation of the Apple iPhone 12 Pro LiDAR for an application in geosciences. Scientific Reports 11: 22221. <a href="https://doi.org/10.1038/s41598-021-01763-9" target="_blank" rel="noopener">doi.org/10.1038/s41598-021-01763-9</a></li>
    <li>Chojnacky D. C., Heath L. S., Jenkins J. C. (2014). Updated generalized biomass equations for North American tree species. Forestry 87: 129 do 151.</li>
    <li>Holcomb A., Tong L., Keshav S. (2023). Robust single image tree diameter estimation with mobile phones. Remote Sensing 15(3): 772 (telefon s senzorjem globine, RMSE prsnega premera 3,7 cm).</li>
    <li>Villasante A., Fernández C. (2014). Measurement errors in the use of smartphones as low cost forestry hypsometers. Silva Fennica 48(5): 1114.</li>
    <li>Hirabayashi S. idr. (2022). i-Tree Eco Dry Deposition Model Descriptions V1.5. ARSO, ocena kakovosti zraka 2020 do 2024.</li>
   </ul>`;
}

// ------------------------------------------------------------------ zagon
async function zagon() {
  narisiVrste();
  zavihki('D', 'zavD', (z) => { if (z === 'foto' && !platnoDeblo.slika) $('vzorecDeblo').focus({ preventScroll: true }); });
  zavihki('H', 'zavH');
  $('nKratko').addEventListener('click', () => nastaviNacin('kratko'));
  $('nPodrobno').addEventListener('click', () => nastaviNacin('podrobno'));
  zagonLai();

  // LiDAR
  $('lidarDatoteka').addEventListener('change', async (e) => { const f = e.target.files[0]; if (f) await naloziLidar(await f.arrayBuffer(), f.name, f.name); });
  $('preizkusBreza').addEventListener('click', () => preizkusLidar('t002', 'Betula', 'Breza', 't002'));
  $('preizkusOreh').addEventListener('click', () => preizkusLidar('t006', 'Juglans', 'Oreh', 't006'));
  ['rezVisina', 'rezPas'].forEach((id) => $(id).addEventListener('input', preracunajLidar));
  $('korekcija').addEventListener('change', preracunajLidar);
  $('osGor').addEventListener('change', () => { if (S.lidar) { S.lidar.p = pripravi(S.lidar.oblak, $('osGor').value); preracunajLidar(); } });

  // foto debla
  platnoDeblo = new MerilnoPlatno($('platnoDeblo'), $('lupaDeblo'), [], preracunajFotoDeblo);
  $('vzorecDeblo').addEventListener('click', () => {
    const v = vzorcnaFotkaDebla(); nastaviTockeDeblo(v.tocke);
    $('meriloDeblo').value = '29.7'; $('razdalja').value = '1.5'; $('legaMerila').value = 'lubje';
    platnoDeblo.nastaviSliko(v.c); prikazi($('debloPrazno'), false); preracunajFotoDeblo();
  });
  $('fotoDeblo').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const c = await naloziSliko(f), W = c.width, H = c.height;
    nastaviTockeDeblo([[W * 0.5, H * 0.4], [W * 0.5, H * 0.6], [W * 0.28, H * 0.5], [W * 0.72, H * 0.5]]);
    platnoDeblo.nastaviSliko(c); prikazi($('debloPrazno'), false); preracunajFotoDeblo();
  });
  ['meriloDeblo', 'poMeri', 'razdalja', 'legaMerila'].forEach((id) => $(id).addEventListener('input', preracunajFotoDeblo));

  // trak
  $('obseg').addEventListener('input', () => preracunajTrak('obseg'));
  $('dbhRocno').addEventListener('input', () => preracunajTrak('dbh'));

  // foto drevesa
  platnoDrevo = new MerilnoPlatno($('platnoDrevo'), $('lupaDrevo'), [], preracunajFotoDrevo);
  $('vzorecDrevo').addEventListener('click', vzorcnaFotkaDrevesa);
  $('fotoDrevo').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const c = await naloziSliko(f); platnoDrevo.tocke = privzeteTockeDrevo(c.width, c.height);
    platnoDrevo.nastaviSliko(c); prikazi($('drevoPrazno'), false); preracunajFotoDrevo();
  });
  ['meriloDrevo', 'clovekVisina'].forEach((id) => $(id).addEventListener('input', preracunajFotoDrevo));
  $('libela').addEventListener('click', vklopiLibelo);
  ['hRocno', 'oRocno'].forEach((id) => $(id).addEventListener('input', posodobi));

  let n = 'kratko'; try { n = localStorage.getItem('izmeri-nacin') || 'kratko'; } catch { /* */ }
  if (new URLSearchParams(location.search).get('nacin') === 'podrobno') n = 'podrobno';
  preracunajTrak('obseg');
  nastaviNacin(n);

  // podatki parka za primerjavo (samo branje)
  try {
    const [k, r] = await Promise.all([fetch('../podatki/katalog.json').then((x) => x.json()), fetch('../podatki/referenca/referenca.json').then((x) => x.json())]);
    S.katalog = k; S.referenca = r;
  } catch { /* primerjava ostane prazna */ }
  posodobi();
  document.body.dataset.pripravljeno = '1';
}
zagon();
