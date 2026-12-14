// Digitalni dvojček parka · vstopna točka (statična stran, relativne poti, čisti ES moduli brez gradbenega koraka).
// Podatki v treh ravneh: podatki/katalog.json -> drevesa/<id>/drevo.json -> vrste/<rod-vrsta>.json.
//
// Moduli (js/):
//   util.js       DOM, slovensko oblikovanje števil, konstante
//   state.js      stanje, naslov URL, vodilo dogodkov
//   besedila.js   uredniška besedila vmesnika
//   geometry.js   preslikave koordinat 2D odra
//   stage2d.js    tabla 1:100: sloji, povečava, živo merilo, X-Ray
//   measure2d.js  2D merjenje z lupo
//   render.js     izbirnik, ploščice mer, biodiverziteta, prenosi
//   view3d.js     3D kartica, celozaslonski pogled in studio (leno uvozi ../viewer3d.js)
//   slots.js      skrite razširitvene točke (zvok, časovnica, primerjava, AR, zemljevid)

import { $, KOREN, jeNamizje, SLOGI_V_DEMU } from './js/util.js';
import { st, beriUrl, pisiUrl, shraniNacin, ob } from './js/state.js';
import { pripraviOder, izberiRisbo, nastaviXray, opisiRisbo, poveziOder } from './js/stage2d.js';
import { odpriMerjenje, zapriMerjenje, poveziRocaje } from './js/measure2d.js';
import { izrisiInfografiko } from './js/infografika.js';
import { poveziMobilno } from './js/mobilno.js';
import { izrisiIzbirnik, oznaciDrevo, izrisiNaslov, izrisiUvod, izrisiBio, izrisiPrenose } from './js/render.js';
import { INFO } from './js/besedila.js';
import { pripravi3D, povezi3D, pokazi3D, zapriMobilni3D, jeOdprt3D } from './js/view3d.js';
import { osveziSlote } from './js/slots.js';

// Leni moduli (začetni prenos na telefonu ostane pod 700 kB): podatkovni list in prerez samo v »Podrobno«,
// senca ob kliku na gumb, primerjava, ko se razdelek približa zaslonu.
const leni = {};
async function modul(ime) {
  if (!leni[ime]) {
    leni[ime] = import(`./js/${ime}.js`).then((m) => { ({ senca: m.poveziSenco, primerjava: m.poveziPrimerjavo, rezina: m.poveziRezino }[ime] || (() => {}))(); return m; });
  }
  return leni[ime];
}
let listNalozen = false;
function izrisiList() {
  if (st.nacin !== 'stroka' && !listNalozen) return;
  const drevo = st.drevo;
  modul('list').then((m) => { listNalozen = true; if (st.drevo === drevo) m.izrisiList(); });
  modul('rezina').then((m) => { if (st.drevo === drevo) m.izrisiRezino(); });
}
const zapriSenco = () => { if (leni.senca) leni.senca.then((m) => m.zapriSenco()); };
let sencaOdprta = () => false;
function izrisiPrimerjavo() { if (leni.primerjava) leni.primerjava.then((m) => m.izrisiPrimerjavo()); }

const KAT_URL = new URL('./podatki/katalog.json', KOREN).href;

function nastaviNacin(n, shrani = true) {
  st.nacin = n;
  document.body.classList.toggle('stroka', n === 'stroka');
  $('nJavnost').setAttribute('aria-pressed', n === 'javnost');
  $('nStroka').setAttribute('aria-pressed', n === 'stroka');
  if (shrani) shraniNacin(n);
  izrisiUvod();
  if (st.drevo) { izrisiList(); izrisiInfografiko(); izrisiBio(); izrisiPrenose(); opisiRisbo(); }
  pisiUrl();
}

const najdiDrevo = (k) => {
  if (!k) return null;
  k = k.toLowerCase();
  return st.kat.trees.find((t) => t.id === k || t.slug === k || (t.aliases || []).includes(k)) || null;
};

let zahteva = 0;
async function izberiDrevo(t, uporabnik = false) {
  const moja = ++zahteva;
  oznaciDrevo(t.id);
  const url = new URL(t.tree_file, KOREN).href;
  const drevo = await (await fetch(url)).json();
  if (moja !== zahteva) return; // medtem je bilo izbrano drugo drevo
  // v demu ostanejo slogi Tuš, Tloris, Izrez in Botanična (Jan, 13. 12. 2026: ostali »ne dosegajo kakovosti«)
  drevo.drawings = drevo.drawings.filter((r) => SLOGI_V_DEMU.includes(r.style));
  for (const r of drevo.drawings) if (r.style === 'izrez') r.style_name = 'Realistična upodobitev';   // ime sloga v demu (Jan, 13. 12. 2026), datoteke obdržijo ime izrez
  st.drevo = drevo; st.drevoUrl = url; st.hi.clear(); st.vrsta = null;
  if (uporabnik) { st.slog = st.risba?.style || null; st.sezona = st.risba?.season || null; }
  st.risba = null;
  izrisiNaslov(t);
  zapriMerjenje();
  pripraviOder();
  izberiRisbo(st.slog, st.sezona);
  izrisiList();
  izrisiInfografiko();
  izrisiPrimerjavo();
  izrisiPrenose();
  izrisiBio();
  fetch(new URL(drevo.taxon.species, url).href).then((r) => r.json()).then((v) => { if (st.drevo === drevo) { st.vrsta = v; izrisiBio(); } });
  pripravi3D();
  nastaviXray(st.view === 'xray');
  osveziSlote();
  pisiUrl();
}

function poveziDogodke() {
  $('nJavnost').onclick = () => nastaviNacin('javnost');
  $('nStroka').onclick = () => nastaviNacin('stroka');
  // infografika: povezava na razpone in formule preklopi na »Podrobno« in pokaže tabelo mer in ocen
  $('igPodrobno').textContent = INFO.podrobno;
  $('igOznaka').textContent = INFO.navidezno;
  $('igPodrobno').onclick = () => { nastaviNacin('stroka'); $('razMere').scrollIntoView({ block: 'start' }); };
  $('gXray').onclick = () => { if (st.merim) zapriMerjenje(); zapriSenco(); nastaviXray(st.view !== 'xray'); };
  $('gMeri').onclick = () => (st.merim ? zapriMerjenje() : (nastaviXray(false), zapriSenco(), odpriMerjenje()));
  $('gSenca').onclick = async () => { const m = await modul('senca'); sencaOdprta = m.sencaOdprta; if (m.sencaOdprta()) m.zapriSenco(); else m.odpriSenco(); };
  const odpriPrimerjavo = () => modul('primerjava').then((m) => m.izrisiPrimerjavo());
  $('razNaprej').addEventListener('toggle', (e) => { if (e.target.open) modul('naprej').then((m) => m.izrisiNaprej()); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((v) => { if (v.some((e) => e.isIntersecting)) { io.disconnect(); odpriPrimerjavo(); } }, { rootMargin: '300px 0px' });
    io.observe($('razPrimerjava'));
  } else odpriPrimerjavo();
  ob('primerjaj', async () => { await odpriPrimerjavo(); $('razPrimerjava').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('zapriMeri').onclick = zapriMerjenje;
  poveziOder();
  poveziRocaje();
  povezi3D();
  addEventListener('keydown', (e) => {
    // puščici levo in desno: prejšnje in naslednje drevo (Jan, 13. 12. 2026). Ne v vnosnih poljih, na drsnikih, v 3D in ob odprtem oknu.
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      const c = e.target instanceof Element ? e.target : document.body;
      if (c.closest('input, textarea, select, [contenteditable], [role="slider"], dialog, #namizje3d, #celozaslon, .rocaj, .tm') || document.querySelector('dialog[open]') || jeOdprt3D() || st.merim) return;
      const T = st.kat?.trees || [], i = T.findIndex((t) => t.id === st.drevo?.id);
      if (i < 0 || T.length < 2) return;
      e.preventDefault();
      izberiDrevo(T[(i + (e.key === 'ArrowRight' ? 1 : T.length - 1)) % T.length], true);   // naslov zamenja pisiUrl z replaceState, zgodovina ne raste
      return;
    }
    if (e.key !== 'Escape') return;
    if (jeOdprt3D()) zapriMobilni3D(); else if (st.merim) zapriMerjenje(); else if (sencaOdprta()) zapriSenco();
  });
  // dejanja iz ploščic in izbirnika (vodilo v state.js)
  const kOdru = () => $('oder').scrollIntoView({ block: 'center', behavior: 'smooth' });
  ob('drevo', (t) => izberiDrevo(t, true));
  ob('meri', () => { nastaviXray(false); zapriSenco(); const el = st.drevo.drawings.find((d) => d.view === 'elevation' && d.season === st.risba.season) || st.risba; if (st.risba.view !== 'elevation') izberiRisbo(el.style, el.season); odpriMerjenje(); kOdru(); });
  ob('tloris', () => { const tl = st.drevo.drawings.find((d) => d.view === 'plan'); if (tl) izberiRisbo(tl.style, tl.season); kOdru(); });
  ob('odpri3d', pokazi3D);
  ob('senca', () => { if (!sencaOdprta()) $('gSenca').click(); kOdru(); });
  poveziMobilno();
}

async function zagon() {
  const k = beriUrl();
  poveziDogodke();
  nastaviNacin(st.nacin, false);
  const dodatno = (ime) => fetch(new URL(`./podatki/${ime}.json`, KOREN).href).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [kat, okolica, ekon] = await Promise.all([fetch(KAT_URL).then((r) => r.json()), dodatno('okolica'), dodatno('ekonomika')]);
  st.kat = kat; st.okolica = okolica; st.ekon = ekon;
  izrisiIzbirnik();
  let t = najdiDrevo(k);
  if (k && !t) $('opisRisbe').textContent = `Drevesa »${k}« ni v katalogu. Izberi drevo zgoraj.`;
  t = t || [...st.kat.trees].sort((a, b) => (b.summary?.height_m || 0) - (a.summary?.height_m || 0))[0];
  const hocem3d = st.view === '3d';
  await izberiDrevo(t);
  if (hocem3d) {
    if (jeNamizje()) $('namizje3d').scrollIntoView({ block: 'start' });
    else $('k3d').scrollIntoView({ block: 'center' });
  }
}
zagon().catch((e) => { $('nalaga').textContent = `Strani ni mogoče naložiti (${e.message}).`; console.error(e); });
