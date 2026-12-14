// Stanje aplikacije in naslov URL.
// URL: ?tree=<slug|id>&view=<risba|xray|3d>&slog=<id>&sezona=<zima|poletje|jesen>&nacin=<javnost|stroka>[&cmp=<slug|id>]
// Naslov se piše s history.replaceState (brez novih vnosov v zgodovini). Parameter cmp je rezerviran za primerjavo dveh dreves.

import { SEZONE } from './util.js';

export const st = {
  kat: null, drevo: null, drevoUrl: null, vrsta: null,
  view: 'risba', slog: null, sezona: null, nacin: 'javnost', cmp: null,
  xmode: 'zavesa', xz: 50, xop: 60,          // X-Ray: način, položaj zavese (%), prosojnost oblaka (%)
  merim: false, s: 1, tx: 0, ty: 0,          // 2D oder: merjenje, povečava in premik
  risba: null, sloji: new Map(), proj: new Map(), hi: new Set(),
};

export const kljucRisbe = (d) => `${d.style}|${d.season}|${d.view}`;
export const relUrl = (f) => new URL(f, st.drevoUrl).href; // pot, relativna na drevo.json

export function beriUrl() {
  const p = new URLSearchParams(location.search);
  let shranjen = null;
  try { shranjen = localStorage.getItem('nacin'); } catch { /* zasebno okno */ }
  const n = p.get('nacin');
  st.nacin = n === 'stroka' || n === 'javnost' ? n : (p.get('src') === 'qr' ? 'javnost' : shranjen || 'javnost');
  st.view = ['risba', 'xray', '3d'].includes(p.get('view')) ? p.get('view') : 'risba';
  st.slog = p.get('slog');
  st.sezona = SEZONE.includes(p.get('sezona')) ? p.get('sezona') : null;
  st.cmp = p.get('cmp');
  return p.get('tree');
}

export function pisiUrl() {
  if (!st.drevo) return;
  const p = new URLSearchParams();
  p.set('tree', st.drevo.slug);
  if (st.view !== 'risba') p.set('view', st.view);
  if (st.risba) { p.set('slog', st.risba.style); p.set('sezona', st.risba.season); }
  if (st.nacin !== 'javnost') p.set('nacin', st.nacin);
  if (st.cmp) p.set('cmp', st.cmp);
  history.replaceState(null, '', `${location.pathname}?${p}`);
}

export function shraniNacin(n) {
  try { localStorage.setItem('nacin', n); } catch { /* zasebno okno */ }
}

// drobno vodilo dogodkov, da se moduli ne uvažajo navzkriž (npr. ploščica mere odpre merjenje ali 3D)
const poslusalci = new Map();
export function ob(ime, f) { (poslusalci.get(ime) || poslusalci.set(ime, []).get(ime)).push(f); }
export function sporoci(ime, podatek) { for (const f of poslusalci.get(ime) || []) f(podatek); }
