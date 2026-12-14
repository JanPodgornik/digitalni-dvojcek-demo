// Lupina 3D pogleda: zaklenjena kartica in celozaslonski pogled na telefonu, stalni pogled v studiu na namizju.
// Sam pregledovalnik (../viewer3d.js s three.js iz ../lib/) se uvozi šele ob »Interakcija 3D« ali po prvem izrisu na namizju.
// Na telefonu drsenje strani ni nikoli ugrabljeno: 3D živi samo v celozaslonskem sloju s touch-action: none in gumbom »Končaj«.

import { $, nf, tisoci, jeNamizje, NAMIZJE } from './util.js';
import { st, relUrl, pisiUrl } from './state.js';
import { odprtSloj, zaprtSloj } from './nazaj.js';

const v3 = { mobilni: null, namizje: null, modul: null };
async function modul3D() { if (!v3.modul) v3.modul = await import('../viewer3d.js'); return v3.modul; }

export function pripravi3D() {
  const d = st.drevo, pe = d.projections.elevation, pc = d.pointclouds;
  // Slika na kartici je pod pregibom: naloži se šele, ko se kartica približa zaslonu (začetni prenos ostane pod 700 kB).
  // Mere so znane vnaprej, zato se postavitev ne premakne (0 CLS). Na namizju je kartica skrita in se slika sploh ne naloži.
  const slika = $('k3dSlika'), url = relUrl(pe.files.webp_preview);
  slika.width = pe.width_px; slika.height = pe.height_px;
  slika.removeAttribute('src'); slika.dataset.src = url;
  opazujKartico();
  for (const id of ['izgubljenM', 'izgubljenN']) { const i = $(id).querySelector('img'); i.loading = 'lazy'; i.src = url; }
  // proračun prenosa: oba spletna oblaka (surovi in očiščen les), stisnjena z gzip
  const tock = (pc.web_raw?.points || 0) + (pc.web_clean?.points || 0);
  const bajtov = (pc.web_raw?.gz_bytes || pc.web_raw?.bytes || 0) + (pc.web_clean?.gz_bytes || pc.web_clean?.bytes || 0);
  $('k3dProracun').textContent = `${tisoci(tock)} točk · ${nf(bajtov / 1e6, 1)} MB`;
  if (v3.namizje) v3.namizje.naloziDrevo(d, st.drevoUrl).catch(napaka3D);
  else if (jeNamizje()) (window.requestIdleCallback || ((f) => setTimeout(f, 600)))(() => odpriNamizje3D());
}
let opazovalec = null;
function naloziSlikoKartice() { const s = $('k3dSlika'); if (s.dataset.src && s.getAttribute('src') !== s.dataset.src) s.src = s.dataset.src; }
function opazujKartico() {
  if (!('IntersectionObserver' in window)) { naloziSlikoKartice(); return; }
  if (!opazovalec) opazovalec = new IntersectionObserver((v) => { if (v.some((e) => e.isIntersecting)) naloziSlikoKartice(); }, { rootMargin: '40px 0px' });   // majhen rob: po krajši orodni vrstici je kartica bliže in bi se slika štela v začetni prenos
  opazovalec.disconnect(); opazovalec.observe($('k3d'));
}
function napaka3D(e) {
  for (const id of ['stanje3dM', 'stanje3dN']) $(id).textContent = `3D se ni naložil (${e.message}).`;
  console.warn(e);
}

// kontrole: sloj in barvanje kot segmenta, pogledi in merjenje kot gumbi
function kontrole3D(box, v, namig) {
  box.innerHTML = '';
  const segment = (ime, moznosti, izbrana, f) => {
    const s = document.createElement('div');
    s.className = 'segment'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', ime);
    const gumbi = moznosti.map(([k, t]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', k === izbrana);
      b.onclick = () => { f(k); gumbi.forEach((x, i) => x.setAttribute('aria-pressed', moznosti[i][0] === k)); };
      s.appendChild(b);
      return b;
    });
    box.appendChild(s);
    return s;
  };
  const gumb = (t, f, oznaka) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gumb'; b.textContent = t; b.onclick = () => f(b);
    if (oznaka) b.setAttribute('aria-label', oznaka);
    box.appendChild(b);
    return b;
  };
  // privzeto: očiščen les v barvi lubja. Surovi sken in jakost odboja sta samo v »Podrobno«.
  v.nastaviSloj('clean'); v.nastaviBarvo('les');
  const sloj = segment('Oblak', [['clean', 'Brez listja'], ['dvobarvno', 'Z listjem'], ['raw', 'Surovi sken']], 'clean', (k) => v.nastaviSloj(k));
  sloj.lastChild.classList.add('samo-stroka');
  sloj.children[1].title = 'Navidezno olistano: listje je dodano za predstavo, sken je zimski.';
  const leg = document.createElement('span');
  leg.className = 'legenda3d'; leg.hidden = true;
  const barve = segment('Barve', [['les', 'Barva lesa'], ['z', 'Barva po višini'], ['naravno', 'Odboj']], 'les', (k) => { v.nastaviBarvo(k); leg.hidden = k !== 'z'; if (k === 'z') leg.innerHTML = `0 m<i></i>${nf(v.visina, 0)} m`; });
  barve.lastChild.classList.add('samo-stroka');
  barve.lastChild.title = 'Jakost odboja laserja. Skener barv ni posnel.';
  box.appendChild(leg);
  gumb('Od strani', () => v.naris(true), 'Pogled od strani (naris) v merilu 1:100');
  gumb('Od zgoraj', () => v.tloris(), 'Pogled od zgoraj (tloris)');
  const meri = gumb('Meri', () => {
    const vkl = meri.getAttribute('aria-pressed') !== 'true';
    meri.setAttribute('aria-pressed', vkl);
    v.merjenje(vkl);
    $(namig).textContent = vkl ? 'Dotakni se dveh točk oblaka.' : '';
  });
  meri.setAttribute('aria-pressed', 'false');
}

// ---------------------------------------------------------------- telefon: celozaslonski pogled
// Vzorec kot pri pregledovalnikih modelov (model-viewer, Sketchfab): platno čez ves prostor, zgoraj samo »zapri« in ime,
// spodaj ena vrstica velikih gumbov s kratkim imenom (brez ikon, Jan 13. 12. 2026), merilna letvica namesto razmerja, enkraten namig za kretnje.
const BARVE = [['les', 'Barva: les'], ['z', 'Barva: višina'], ['naravno', 'Barva: odboj']];
function kontroleMobilne(box, v) {
  box.innerHTML = '';
  const st3 = { listje: false, sken: false, barva: 'les' };
  const gumb = (ime, f, oznaka) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span></span>';
    b.querySelector('span').textContent = ime;
    if (oznaka) b.setAttribute('aria-label', oznaka);
    b.onclick = () => f(b);
    box.appendChild(b);
    return b;
  };
  const ime = (b, t) => { b.querySelector('span').textContent = t; };
  const sloj = () => v.nastaviSloj(st3.sken ? 'raw' : st3.listje ? 'dvobarvno' : 'clean');
  v.nastaviSloj('clean'); v.nastaviBarvo('les');
  const listje = gumb('Listje', (b) => {
    st3.listje = !st3.listje; st3.sken = false; sken.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-pressed', st3.listje); sloj();
  }, 'Navidezno listje (sken je zimski)');
  listje.setAttribute('aria-pressed', 'false');
  const leg = $('cz3dLegenda');
  const barva = gumb('Barva: les', (b) => {
    const moznosti = BARVE.filter(([k]) => k !== 'naravno' || st.nacin === 'stroka');
    const i = (moznosti.findIndex(([k]) => k === st3.barva) + 1) % moznosti.length;
    st3.barva = moznosti[i][0]; ime(b, moznosti[i][1]);
        v.nastaviBarvo(st3.barva);
    leg.hidden = st3.barva !== 'z';
    if (st3.barva === 'z') leg.innerHTML = `<span>0 m</span><i></i><span>${nf(v.visina, 0)} m</span>`;
  });
  const pogled = gumb('Od zgoraj', (b) => {
    const odZgoraj = v.pogled !== 'tloris';
    if (odZgoraj) v.tloris(); else v.naris(false);
    ime(b, odZgoraj ? 'Od strani' : 'Od zgoraj');
  });
  const meri = gumb('Meri', (b) => {
    const vkl = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', vkl);
    v.merjenje(vkl);
    $('namig3dM').textContent = vkl ? 'Tapni dve točki na drevesu.' : '';
  });
  meri.setAttribute('aria-pressed', 'false');
  const sken = gumb('Surovi', (b) => {
    st3.sken = !st3.sken; b.setAttribute('aria-pressed', st3.sken); sloj();
  }, 'Surovi sken s sosednjimi krošnjami');
  sken.setAttribute('aria-pressed', 'false');
  sken.classList.add('samo-stroka');
  leg.hidden = true;
  return { ponastavi: () => { if (v.pogled === 'tloris') v.tloris(); else v.naris(false); }, pogled };
}
// merilna letvica: okrogla dolžina 40–110 px
function merilo3D(pxm) {
  const el = $('cz3dMerilo');
  if (!el || !pxm) return;
  const L = [0.5, 1, 2, 5, 10, 20, 50].find((x) => x * pxm >= 40) || 50;
  el.querySelector('i').style.width = `${Math.round(L * pxm)}px`;
  el.querySelector('span').textContent = L < 1 ? '50 cm' : `${L} m`;
  el.hidden = false;
}
function namigKretenj() {
  const el = $('cz3dKretnje');
  let videno = false;
  try { videno = sessionStorage.getItem('kretnje3d') === '1'; } catch { /* zasebni način */ }
  if (videno) { el.hidden = true; return; }
  el.hidden = false; el.classList.remove('skrij');
  const skrij = () => { el.classList.add('skrij'); setTimeout(() => { el.hidden = true; }, 400); try { sessionStorage.setItem('kretnje3d', '1'); } catch { /* */ } };
  $('zaboj3dM').addEventListener('pointerdown', skrij, { once: true });
  setTimeout(skrij, 5000);
}

async function ustvari3D(zaboj, mobilni, stanje, izgubljen) {
  const M = await modul3D();
  return M.ustvari($(zaboj), {
    mobilni, ozadje: mobilni ? 0xF6F4EE : 0xFFFFFF,
    obStanju: (t, pxm) => { $(stanje).textContent = t; if (mobilni) merilo3D(pxm); },
    ob2D: (pokazi) => $(izgubljen).classList.toggle('vidno', pokazi),
  });
}
async function odpriNamizje3D() {
  if (v3.namizje || !jeNamizje() || !st.drevo) return;
  try {
    v3.namizje = await ustvari3D('zaboj3dN', false, 'stanje3dN', 'izgubljenN');
    v3.namizje.nastaviInterakcijo(true);
    kontrole3D($('kontrole3dN'), v3.namizje, 'namig3dN');
    await v3.namizje.naloziDrevo(st.drevo, st.drevoUrl);
  } catch (e) { napaka3D(e); }
}
export async function odpriMobilni3D() {
  if (!jeOdprt3D()) odprtSloj('3d', zapriMobilni3D);   // gumb nazaj zapre 3D in ne zapusti strani (ponovni zagon po izgubi WebGL ne doda vnosa)
  $('celozaslon').classList.add('odprt');
  document.documentElement.style.overflow = 'hidden';
  $('stanje3dM').textContent = 'Nalagam oblak …';
  $('namig3dM').textContent = '';
  try {
    $('cz3dIme').textContent = $('imeDrevesa').textContent;
    if (!v3.mobilni) {
      v3.mobilni = await ustvari3D('zaboj3dM', true, 'stanje3dM', 'izgubljenM');
      v3.kontroleM = kontroleMobilne($('kontrole3dM'), v3.mobilni);
    }
    namigKretenj();
    v3.mobilni.nastaviInterakcijo(true);
    await v3.mobilni.naloziDrevo(st.drevo, st.drevoUrl);
    if (!jeOdprt3D()) return;   // med nalaganjem zaprto z gumbom nazaj
    st.view = '3d'; pisiUrl();
    $('koncaj').focus({ preventScroll: true });
  } catch (e) { napaka3D(e); }
}
export function zapriMobilni3D() {
  if (!jeOdprt3D()) return;
  $('celozaslon').classList.remove('odprt');
  zaprtSloj('3d');
  document.documentElement.style.overflow = '';
  if (v3.mobilni) { v3.mobilni.dispose(); v3.mobilni = null; v3.kontroleM = null; } // sprosti pomnilnik (iOS)
  $('cz3dMerilo').hidden = true; $('cz3dLegenda').hidden = true;
  if (st.view === '3d') { st.view = 'risba'; pisiUrl(); }
  $('odkleni').focus({ preventScroll: true });
}
export const jeOdprt3D = () => $('celozaslon').classList.contains('odprt');

// odpre 3D ne glede na napravo (ploščica »Točk v oblaku«, ?view=3d)
export function pokazi3D() {
  if (jeNamizje()) $('namizje3d').scrollIntoView({ block: 'center', behavior: 'smooth' });
  else odpriMobilni3D();
}

export function povezi3D() {
  $('odkleni').onclick = odpriMobilni3D;
  $('koncaj').onclick = zapriMobilni3D;
  $('cz3dPonastavi').onclick = () => v3.kontroleM && v3.kontroleM.ponastavi();
  for (const [id, kateri] of [['izgubljenM', 'mobilni'], ['izgubljenN', 'namizje']]) {
    $(id).querySelector('button').onclick = () => {
      $(id).classList.remove('vidno');
      if (v3[kateri]) { v3[kateri].dispose(); v3[kateri] = null; }
      if (kateri === 'mobilni') odpriMobilni3D(); else odpriNamizje3D();
    };
  }
  matchMedia(NAMIZJE).addEventListener('change', (e) => { if (e.matches && st.drevo) odpriNamizje3D(); });
}
