// Razširitvene točke (sloti) za prihodnje funkcije iz sheme. Vsaka točka je skrit <section data-slot="…"> v index.html.
// Točka se pokaže samo, kadar so v drevo.json (ali katalogu) zanjo podatki, različni od null oziroma praznega seznama.
// Nova funkcija: dopolni pogoj in izris spodaj, po potrebi dodaj slog v styles/components.css pod »razširitvene točke«.
// Izris vrne true, ko je točka pripravljena za prikaz. Dokler vrne false, ostane skrita.
//
//   zvok        zvočni vodič            drevo.media.audio[]            { file, title?, lang? }
//   casovnica   časovnica rasti         drevo.surveys[] z datumi in drevo.measurements[] (več zajemov)
//   primerjava  primerjava dveh dreves  ?cmp=<slug|id> (stanje st.cmp), skupine v drevo.compare.groups
//   ar          gumb AR                 drevo.media.ar.glb / .usdz / .poster
//   zemljevid   zemljevid parka         drevo.pointclouds.copc ali katalog.park (COPC, branje po delih prek HTTP Range)

import { esc } from './util.js';
import { st, relUrl } from './state.js';

const SLOTI = {
  zvok: {
    pogoj: (d) => (d.media?.audio || []).length > 0,
    izrisi(el, d) {
      el.innerHTML = '<h2>Zvočni vodič</h2>' + d.media.audio.map((a) =>
        `<figure>${a.title ? `<figcaption class="podpis">${esc(a.title)}</figcaption>` : ''}<audio controls preload="none" src="${esc(relUrl(a.file))}"></audio></figure>`).join('');
      return true;
    },
  },
  ar: {
    pogoj: (d) => !!(d.media?.ar?.glb || d.media?.ar?.usdz),
    izrisi(el, d) {
      const ar = d.media.ar;
      el.innerHTML = '<h2>Drevo v prostoru</h2><div class="raven">'
        + (ar.usdz ? `<a class="gumb" rel="ar" href="${esc(relUrl(ar.usdz))}">Odpri v AR (iPhone)</a>` : '')
        + (ar.glb ? `<a class="gumb" href="${esc(relUrl(ar.glb))}" download>Model GLB</a>` : '') + '</div>';
      return true;
    },
  },
  casovnica: {
    pogoj: (d) => (d.surveys || []).filter((s) => s.date).length > 1,
    izrisi: () => false, // pripravljeno mesto: graf mer po zajemih (drevo.measurements)
  },
  primerjava: {
    pogoj: () => !!st.cmp,
    izrisi: () => false, // pripravljeno mesto: dve tabli 1:100 v istem merilu in tabela mer
  },
  zemljevid: {
    pogoj: (d) => !!(d.pointclouds?.copc || st.kat?.park),
    izrisi: () => false, // pripravljeno mesto: tloris parka iz COPC z izbiro drevesa
  },
};

export function osveziSlote() {
  const d = st.drevo;
  for (const el of document.querySelectorAll('[data-slot]')) {
    const s = SLOTI[el.dataset.slot];
    let pokazi = false;
    try { pokazi = !!(s && d && s.pogoj(d) && s.izrisi(el, d)); } catch (e) { console.warn('slot', el.dataset.slot, e); }
    el.hidden = !pokazi;
    if (!pokazi) el.innerHTML = '';
  }
}
