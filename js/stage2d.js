// 2D oder: botanična tabla 1:100.
// Vsi sloji (risbe in projekciji oblaka) ležijo v isti celici mreže, preklop je samo opacity (0 CLS).
// Lastna povečava s Pointer Events (brez trajnega will-change), živo grafično merilo iz px_per_m × povečava, X-Ray (zavesa ali prosojnost).

import { $, nf, esc, jeNamizje, smerPogleda, SLOG_KRATKO, SLOGI_V_PRIPRAVI } from './util.js';
import { st, kljucRisbe, relUrl, pisiUrl, sporoci } from './state.js';
import { opisSloga, PREDLOGA, XRAY } from './besedila.js';
import { slikaRect, pxNaMeter, PX_NA_M_1_100 } from './geometry.js';
import { merjenje, zapriMerjenje, merjenjeDol, merjenjePremik, merjenjeGor, postaviTocke, izracunajMeritev, skrijLupo } from './measure2d.js';

const KODIRANJE = { 'webp-ll': 'WebP brez izgub', 'webp-q90': 'WebP, kakovost 90' };
const jePredloga = (d) => /predloga/i.test(d.source || '');
const virHi = (d) => relUrl(d.files.svg || d.files.webp);

// ---------------------------------------------------------------- sloji
export function pripraviOder() {
  const pl = $('platno');
  for (const el of [...pl.querySelectorAll('img')]) el.remove();
  st.sloji.clear(); st.proj.clear();
  const pe = st.drevo.projections.elevation;
  const ar = (pe.width_px / pe.height_px).toFixed(4);
  document.documentElement.style.setProperty('--ar', ar); // tabla, 3D kartica in studio delijo razmerje narisa
  const svg = $('meritevSvg');
  for (const pogled of Object.keys(st.drevo.projections)) {
    const im = new Image();
    im.className = 'projekcija'; im.alt = ''; im.decoding = 'async'; im.dataset.pogled = pogled;
    im.style.display = 'none';
    pl.insertBefore(im, svg);
    st.proj.set(pogled, im);
  }
  for (const d of st.drevo.drawings) {
    const im = new Image();
    im.className = 'sloj risba-sloj'; im.decoding = 'async';
    im.alt = `${d.style_name}, ${d.season}, ${d.view === 'plan' ? 'tloris' : 'naris'} v merilu 1:100`;
    im.width = d.width_px; im.height = d.height_px;
    pl.insertBefore(im, svg);
    st.sloji.set(kljucRisbe(d), im);
  }
  ponastaviPovecavo();
}

export function izberiRisbo(slog, sezona) {
  const R = st.drevo.drawings;
  const d = R.find((x) => x.style === slog && x.season === sezona) || (sezona && R.find((x) => x.season === sezona && x.style === 'tus'))
    || (sezona && R.find((x) => x.season === sezona)) || R.find((x) => x.style === slog) || R.find((x) => x.style === 'tus' && x.season === 'poletje') || R[0];
  const prej = st.risba;
  st.risba = d;
  const im = st.sloji.get(kljucRisbe(d));
  $('nalaga').hidden = false;
  if (!im.src) {
    im.fetchPriority = 'high';
    im.src = st.hi.has(kljucRisbe(d)) ? virHi(d) : relUrl(d.files.webp_preview);
  }
  const pokazi = () => {
    if (st.risba !== d) return;
    for (const [k, el] of st.sloji) el.classList.toggle('vidna', k === kljucRisbe(d));
    $('nalaga').hidden = true;
    for (const [pg, el] of st.proj) el.style.display = pg === d.projection ? '' : 'none';
    if (st.view === 'xray') naloziProjekcijo();
    predNalozi();
  };
  if (im.complete && im.naturalWidth) pokazi();
  else { im.onload = pokazi; im.onerror = () => { $('nalaga').textContent = 'Risbe ni mogoče naložiti.'; }; }
  if (prej && prej.view !== d.view) { ponastaviPovecavo(); zapriMerjenje(); }
  izrisiSloge();
  opisiRisbo();
  osveziMerilo();
  izracunajMeritev();
  pisiUrl();
  sporoci('risba');
}

function predNalozi() {
  // telefon: brez vnaprejšnjega nalaganja (podatki in baterija), slog se naloži ob dotiku
  if (!jeNamizje() || (navigator.connection && navigator.connection.saveData)) return;
  const drevo = st.drevo;
  (window.requestIdleCallback || ((f) => setTimeout(f, 400)))(() => {
    if (st.drevo !== drevo) return;
    for (const d of drevo.drawings) {
      const im = st.sloji.get(kljucRisbe(d));
      if (im && !im.src && d.view === st.risba.view) { im.fetchPriority = 'low'; im.src = relUrl(d.files.webp_preview); }
    }
  });
}

// ---------------------------------------------------------------- raven 1: trak slogov in sezone
function izrisiSloge() {
  const box = $('slogi'), R = st.drevo.drawings;
  const slogi = [];
  for (const d of R) if (!slogi.find((s) => s.style === d.style)) slogi.push(d);
  box.innerHTML = '';
  let aktiven = null;
  for (const s of slogi) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = SLOG_KRATKO[s.style] || s.style_name;
    const vSezoni = R.some((x) => x.style === s.style && x.season === st.risba?.season);
    const izbran = st.risba?.style === s.style;
    b.setAttribute('aria-pressed', izbran);
    b.title = vSezoni ? s.style_name : `${s.style_name}. V tej sezoni ga ni, zato se sezona zamenja.`;
    b.setAttribute('aria-label', s.style_name);
    b.classList.toggle('ni-v-sezoni', !vSezoni && !izbran);
    b.onclick = () => izberiRisbo(s.style, vSezoni ? st.risba.season : null);
    box.appendChild(b);
    if (izbran) aktiven = b;
  }
  for (const s of SLOGI_V_PRIPRAVI) {
    if (slogi.find((x) => x.style === s.style)) continue;
    const b = document.createElement('button');
    b.type = 'button'; b.disabled = true; b.className = 'v-pripravi';
    b.textContent = SLOG_KRATKO[s.style] || s.style_name;
    b.setAttribute('aria-label', `${s.style_name}, v pripravi`);
    box.appendChild(b);
  }
  if (aktiven) { // aktivni slog pripelji v vidni del traku, brez premika strani
    const l = aktiven.offsetLeft, r = l + aktiven.offsetWidth;
    if (l < box.scrollLeft) box.scrollLeft = l - 24; else if (r > box.scrollLeft + box.clientWidth) box.scrollLeft = r - box.clientWidth + 24;
  }
  for (const b of document.querySelectorAll('[data-sezona]')) {
    const sz = b.dataset.sezona;
    b.disabled = b.hidden = !R.some((x) => x.season === sz);   // letni čas brez risbe (jesen po odstranitvi Akvarela) se ne pokaže
    b.setAttribute('aria-pressed', st.risba?.season === sz);
  }
}

// oznaka na tabli, podpis pod kontrolami in hitri gumb PDF 1:100
export function opisiRisbo() {
  const d = st.risba;
  if (!d) return;
  const tloris = d.view === 'plan', az = st.drevo.views.elevation.azimuth_deg;
  $('oznakaRisbe').innerHTML = `${esc(SLOG_KRATKO[d.style] || d.style_name)} · ${esc(d.season)}${jePredloga(d) ? ' · <b>predloga</b>' : ''}`;
  let t = opisSloga(d);
  if (!tloris) t += ` Pogled ${smerPogleda(az)}.`;
  if (jePredloga(d)) t += ` ${PREDLOGA}`;
  if (st.nacin === 'stroka') {
    const pxm = pxNaMeter();
    t += ` Na tem zaslonu je merilo približno 1:${nf(100 * PX_NA_M_1_100 / pxm, 0)}.${d.files?.pdf_a3 || $('gPdf')?.hidden === false ? ' V merilu 1:100 je risba v PDF A3.' : ''}`;
  }
  $('opisRisbe').textContent = t;
  const a = $('gPdf');
  if (d.files.pdf) {
    a.href = relUrl(d.files.pdf);
    a.setAttribute('download', `${st.drevo.slug}-${d.files.pdf.split('/').pop()}`);
    a.title = `${d.style_name}, ${d.season}: PDF A3 v merilu 1:100`;
    a.hidden = false;
  } else {   // brez pripravljenega PDF gumba ni (prej siv gumb, ki ni naredil nič)
    a.removeAttribute('href'); a.removeAttribute('download');
    a.hidden = true;
  }
}

// ---------------------------------------------------------------- živo grafično merilo
const KORAKI = [[0.1, 0.2], [0.2, 0.5], [0.5, 1], [1, 2], [2, 5], [5, 10], [10, 20], [20, 50]];
let opisCas = 0;
export function osveziMerilo() {
  if (!st.risba) return;
  const m = $('merilo'), pxm = pxNaMeter(), naj = Math.max(72, Math.min(200, $('oder').clientWidth * 0.4));
  if (!(pxm > 0)) return;
  let k = KORAKI[0];
  for (const c of KORAKI) if (c[1] * pxm <= naj) k = c;
  const [a, b] = k, [i1, i2] = m.querySelectorAll('.merilo-letev i'), [, s1, s2] = m.querySelectorAll('.merilo-stevilke span');
  i1.style.width = `${a * pxm}px`; i2.style.width = `${(b - a) * pxm}px`;
  s1.textContent = nf(a, a < 1 ? 1 : 0); s1.style.left = `${a * pxm}px`;
  s2.textContent = `${nf(b, b < 1 ? 1 : 0)} m`; s2.style.left = `${b * pxm}px`;
  if (st.nacin === 'stroka') { clearTimeout(opisCas); opisCas = setTimeout(opisiRisbo, 120); }
}

// ---------------------------------------------------------------- povečava
function nastaviTransform() {
  $('gPonastavi').hidden = st.s === 1 && !st.tx && !st.ty;
  $('platno').style.transform = st.s === 1 && !st.tx && !st.ty ? '' : `translate(${st.tx}px, ${st.ty}px) scale(${st.s})`;
  $('oder').classList.toggle('povecan', st.s > 1.001);
  postaviRocaj();
  postaviTocke();
  osveziMerilo();
}
function omejiPremik() {
  const o = $('oder'), w = o.clientWidth, h = o.clientHeight;
  st.tx = Math.min(0, Math.max(w - w * st.s, st.tx));
  st.ty = Math.min(0, Math.max(h - h * st.s, st.ty));
}
export function povecaj(f, cx, cy) {
  const r = $('oder').getBoundingClientRect();
  if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
  const ns = Math.min(8, Math.max(1, st.s * f));
  const px = cx - r.left, py = cy - r.top;
  st.tx = px - (px - st.tx) * (ns / st.s);
  st.ty = py - (py - st.ty) * (ns / st.s);
  st.s = ns;
  omejiPremik(); nastaviTransform(); zakljuciPovecavo();
}
export function ponastaviPovecavo() { st.s = 1; st.tx = 0; st.ty = 0; nastaviTransform(); }
let hiCas = 0;
function zakljuciPovecavo() {
  // po koncu kretnje zamenjaj vir s polno ločljivostjo (ostrina brez will-change)
  clearTimeout(hiCas);
  hiCas = setTimeout(() => {
    if (st.s <= 1.5 || !st.risba) return;
    const k = kljucRisbe(st.risba);
    if (!st.hi.has(k)) {
      st.hi.add(k);
      const im = st.sloji.get(k), nov = new Image();
      nov.src = virHi(st.risba);
      nov.decode().then(() => { im.src = nov.src; }).catch(() => {});
    }
    if (st.view === 'xray') {
      const p = st.drevo.projections[st.risba.projection], pim = st.proj.get(st.risba.projection);
      if (pim && !pim.dataset.hi) { pim.dataset.hi = '1'; const n = new Image(); n.src = relUrl(p.files.webp); n.decode().then(() => { pim.src = n.src; }).catch(() => {}); }
    }
  }, 180);
}

// ---------------------------------------------------------------- kretnje na odru
const kaz = new Map();
let kretnja = null;
function oderDol(e) {
  if (e.target.closest('.tm') || e.target.closest('.rocaj')) return;
  kaz.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (kaz.size === 2) {
    const [a, b] = [...kaz.values()];
    kretnja = { tip: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), s0: st.s, tx0: st.tx, ty0: st.ty, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    skrijLupo();
    if (merjenje.vlecem) merjenje.vlecem = null;
    return;
  }
  if (st.merim) { $('oder').setPointerCapture(e.pointerId); merjenjeDol(e); return; }
  if (st.s > 1.001) { $('oder').setPointerCapture(e.pointerId); kretnja = { tip: 'pan', x0: e.clientX, y0: e.clientY, tx0: st.tx, ty0: st.ty }; return; }
  kretnja = { tip: 'tap', x0: e.clientX, y0: e.clientY };
}
function oderPremik(e) {
  if (!kaz.has(e.pointerId)) return;
  kaz.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (kretnja?.tip === 'pinch' && kaz.size >= 2) {
    const [a, b] = [...kaz.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), r = $('oder').getBoundingClientRect();
    const ns = Math.min(8, Math.max(1, kretnja.s0 * d / kretnja.d0));
    const px = kretnja.cx - r.left, py = kretnja.cy - r.top;
    st.tx = px - (px - kretnja.tx0) * (ns / kretnja.s0) + (a.x + b.x) / 2 - kretnja.cx;
    st.ty = py - (py - kretnja.ty0) * (ns / kretnja.s0) + (a.y + b.y) / 2 - kretnja.cy;
    st.s = ns; omejiPremik(); nastaviTransform();
  } else if (kretnja?.tip === 'pan') {
    st.tx = kretnja.tx0 + e.clientX - kretnja.x0; st.ty = kretnja.ty0 + e.clientY - kretnja.y0;
    omejiPremik(); nastaviTransform();
  } else if (st.merim && merjenje.vlecem) merjenjePremik(e);
}
function oderGor(e) {
  const bil = kaz.has(e.pointerId);
  kaz.delete(e.pointerId);
  if (!bil) return;
  if (kretnja?.tip === 'pinch') { if (kaz.size < 2) { kretnja = null; zakljuciPovecavo(); } return; }
  if (st.merim && merjenje.vlecem) { merjenjeGor(e); return; }
  if (kretnja?.tip === 'tap' && e.type === 'pointerup' && st.view === 'xray' && st.xmode === 'zavesa'
      && Math.hypot(e.clientX - kretnja.x0, e.clientY - kretnja.y0) < 8) {
    nastaviZaveso(e.clientX); // dotik na progo postavi zaveso (WCAG 2.5.7)
  }
  if (kretnja?.tip === 'pan') zakljuciPovecavo();
  kretnja = null;
}

// ---------------------------------------------------------------- X-Ray
function naloziProjekcijo() {
  const d = st.risba, p = st.drevo.projections[d.projection], im = st.proj.get(d.projection);
  if (im && !im.src) im.src = relUrl(st.s > 1.5 ? p.files.webp : p.files.webp_preview);
}
export function nastaviXray(vkl) {
  st.view = vkl ? 'xray' : (st.view === 'xray' ? 'risba' : st.view);
  const o = $('oder'), zavesa = st.xmode === 'zavesa';
  o.classList.toggle('xray', vkl);
  o.classList.toggle('zavesa', vkl && zavesa);
  $('gXray').setAttribute('aria-pressed', vkl);
  $('pasXray').hidden = !vkl;
  $('xZavesa').setAttribute('aria-pressed', zavesa);
  $('xProsojnost').setAttribute('aria-pressed', !zavesa);
  $('xOznaka').textContent = zavesa ? 'Zavesa' : 'Prosojnost oblaka';
  $('xNamig').textContent = XRAY[st.xmode];
  $('xDrsnik').value = zavesa ? st.xz : st.xop;
  o.style.setProperty('--xop', st.xop / 100);
  if (vkl) { naloziProjekcijo(); postaviRocaj(); }
  pisiUrl();
}
function postaviRocaj() {
  const o = $('oder');
  o.style.setProperty('--xz', `${st.xz}%`);
  $('rocaj').style.left = `${st.tx + st.s * o.clientWidth * st.xz / 100}px`;
  $('rocaj').setAttribute('aria-valuenow', Math.round(st.xz));
}
function nastaviZaveso(clientX) {
  const r = $('oder').getBoundingClientRect();
  st.xz = Math.min(100, Math.max(0, ((clientX - r.left - st.tx) / st.s) / r.width * 100));
  $('xDrsnik').value = st.xz;
  postaviRocaj();
}

// ---------------------------------------------------------------- dogodki odra
export function poveziOder() {
  for (const b of document.querySelectorAll('[data-sezona]')) b.onclick = () => izberiRisbo(st.risba?.style, b.dataset.sezona);
  $('gPonastavi').onclick = ponastaviPovecavo;
  $('xZavesa').onclick = () => { st.xmode = 'zavesa'; nastaviXray(true); };
  $('xProsojnost').onclick = () => { st.xmode = 'prosojnost'; nastaviXray(true); };
  $('xDrsnik').oninput = (e) => {
    if (st.xmode === 'zavesa') { st.xz = +e.target.value; postaviRocaj(); }
    else { st.xop = +e.target.value; $('oder').style.setProperty('--xop', st.xop / 100); }
  };
  const o = $('oder');
  o.addEventListener('pointerdown', oderDol);
  o.addEventListener('pointermove', oderPremik);
  o.addEventListener('pointerup', oderGor);
  o.addEventListener('pointercancel', oderGor);
  // miška neposredno na risbi (enako kot v 3D): kolešček povečuje proti kazalcu po kliku v tablo ali s Ctrl, dvojni klik poveča oziroma vrne na 1:100
  let aktiven = false;
  o.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') aktiven = true; });
  o.addEventListener('pointerleave', () => { aktiven = false; });
  o.addEventListener('wheel', (e) => { if (e.ctrlKey || aktiven) { e.preventDefault(); povecaj(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); } }, { passive: false });
  o.addEventListener('dblclick', (e) => { if (st.merim || st.view === 'xray') return; if (st.s > 1.001) ponastaviPovecavo(); else povecaj(2, e.clientX, e.clientY); });
  const r = $('rocaj');
  r.addEventListener('pointerdown', (e) => { e.stopPropagation(); r.setPointerCapture(e.pointerId); r.dataset.v = '1'; });
  r.addEventListener('pointermove', (e) => { if (r.dataset.v) nastaviZaveso(e.clientX); });
  r.addEventListener('pointerup', () => { delete r.dataset.v; });
  r.addEventListener('pointercancel', () => { delete r.dataset.v; });
  r.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    st.xz = Math.min(100, Math.max(0, st.xz + (e.key === 'ArrowLeft' ? -2 : 2)));
    $('xDrsnik').value = st.xz; postaviRocaj(); e.preventDefault();
  });
  new ResizeObserver(() => { omejiPremik(); nastaviTransform(); }).observe(o);
}
export { slikaRect };
