// Infografika »Drevo v številkah«: mere in ekološke funkcije za javnost.
// Pravila prikaza (Jan, 11. 12. 2026):
//  - ena številka na kartico, sredina razpona ocene, zaokrožena. Razpon, formule in viri so v strokovnih podatkih;
//  - brez piktogramov enot (pike, vedra, parkirišča). Slike so samo tam, kjer kažejo obliko: merilo višine, tloris korenin, kaplje dežja;
//  - vsaka kartica ima poved s številko, zato slika nikoli ni edini nosilec podatka.
// Številke pridejo iz drevo.json (metrics, eco). Besedila in primerjalne enote so v besedila.js.

import { nadomestitev, rod, premer, naSto, storitve } from './vrednost.js';
import { $, KOREN, nf, esc } from './util.js';
import { st, sporoci } from './state.js';
import { INFO, ENOTE, LIST } from './besedila.js';

export const sredina = (a) => (a[0] + a[1]) / 2;
export const okroglo = (x) => (x >= 1000 ? Math.round(x / 100) * 100 : x >= 100 ? Math.round(x / 10) * 10 : x >= 20 ? Math.round(x / 5) * 5 : Math.round(x));
// ocena zunaj območja enačbe biomase (premer debla nad mejo veljavnosti): bolj groba zaokrožitev, na 50
// enako zaokroževanje kot v primerjavi (Jan, 13. 12. 2026): negotovost pri ekstrapolaciji pokaže razpon, ne grobo zaokrožena sredina
export const ocena = (x) => okroglo(x);
const stevilo = (predpona, v) => `${predpona ? `<small>${predpona}</small> ` : ''}${v}`;
const kartica = (ime, vrednost, enota, poved, dodatek = '', razred = '') => `<figure class="ig-k ${razred}"><figcaption><span class="ig-n">${ime}</span>`
  + `<span class="ig-v">${vrednost}${enota ? ` <small>${enota}</small>` : ''}</span></figcaption>${dodatek}<p>${esc(poved)}</p></figure>`;

function kVelikost(d) {
  const m = d.metrics, H = m.height_m.value, t = st.kat.trees.find((x) => x.id === d.id);
  const delez = ENOTE.figura_m / H;   // človek v istem merilu kot drevo (višino risbe določa --v v components.css)
  return `<figure class="ig-k ig-velikost"><figcaption><span class="ig-n">${INFO.velikost}</span><span class="ig-v">${nf(H, 0)} <small>m</small></span></figcaption>`
    + `<div class="ig-merilo" style="--clovek:${delez.toFixed(4)}">`
    + `<span class="ig-kota" aria-hidden="true"><i></i><b>${nf(H, 0)} m</b></span>`
    + `<img class="ig-drevo" src="${esc(new URL(t.thumbnail.file, KOREN).href)}" alt="" loading="lazy" decoding="async">`
    + '<svg class="ig-clovek" viewBox="0 0 10 28" aria-hidden="true"><circle cx="5" cy="3" r="2.6"/><path d="M2 8h6l1 9H7.4L7 28H5.6L5 19l-.6 9H3L2.6 17H1z"/></svg>'
    + '</div>'
    + `<p>${esc(INFO.velikostPoved(nf(m.crown_spread_m.value, 1)))}</p>`
    + `<div class="ig-gumbi"><button type="button" class="gumb" data-dejanje="meri">${INFO.izmeri}</button><button type="button" class="gumb" data-dejanje="primerjaj">${INFO.primerjaj}</button></div></figure>`;
}

function kartice(d, e) {
  const A = d.metrics.crown_projection_area_m2.value, K = [];
  if (e) {
    const groba = (e.equation?.extrapolated && INFO.zunajEnacbe ? ` ${INFO.zunajEnacbe}` : '') + (e.inputs?.dbh_estimated && INFO.dbhOcenjen ? ` ${INFO.dbhOcenjen}` : '');
    const o2 = sredina(e.o2_per_year_kg), delez = o2 / ENOTE.kisik_clovek_kg;
    K.push(kartica(INFO.kisik, stevilo(INFO.okoli, nf(ocena(o2, e), 0)), INFO.naLeto,
      (delez >= 0.9 ? INFO.kisikLeto : INFO.kisikDreves(Math.round(1 / delez))) + groba));
    const co2 = sredina(e.co2_per_year_kg);
    K.push(kartica(INFO.co2, stevilo(INFO.okoli, nf(ocena(co2, e), 0)), INFO.naLeto, INFO.co2Poved(nf(okroglo(co2 / ENOTE.avto_co2_kg_na_km), 0)) + groba));
    K.push(kartica(INFO.voda, stevilo(INFO.okoli, nf(okroglo(sredina(e.transpiration_l_per_hot_day)), 0)), INFO.vodaEnota, INFO.vodaPoved));
    const max = Math.max(...INFO.hladC.map((x) => x[1]));
    const stolpci = `<ul class="ig-hlad">${INFO.hladC.map(([ime, s]) => `<li><span class="ime">${ime}</span><span class="os" aria-hidden="true"><i style="width:${s / max * 100}%"></i></span><span class="st">${s} °C</span></li>`).join('')}</ul>`;
    // poudarjena kartica je Hlad, ker sloni na meritvah (Jan, 12. 12. 2026)
    K.push(kartica(INFO.hlad, stevilo(INFO.okoli, max), INFO.hladEnota, INFO.hladPoved, `${stolpci}<div class="ig-gumbi"><button type="button" class="gumb" data-dejanje="senca">${INFO.sencaGumb}</button></div>`));
    const kaplja = (x, r) => `<path class="ig-${r}" d="M${x + 14} 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16z"/>`;
    const ok = st.okolica?.trees?.[d.id];
    K.push(kartica(INFO.dez, '⅓', '', INFO.dezPoved(nf(okroglo(sredina(e.stormwater_retained_m3_per_year || [0, 0])), 0)) + (ok && ok.impervious_share_under_crown != null ? ` ${INFO.dezTlak(Math.round(ok.impervious_share_under_crown * 100), ok.stormwater_avoided_eur_per_year ? nf(okroglo(sredina(ok.stormwater_avoided_eur_per_year)), 0) : '0')}` : ''),
      `<div class="ig-pik"><svg viewBox="0 0 90 32" width="90" height="32" role="img" aria-label="${esc(INFO.dezOpis)}">${kaplja(0, 'p')}${kaplja(30, 'o')}${kaplja(60, 'o')}</svg></div>`, 'ig-siroka'));
    if (e.pm10_g_per_year) {
      // račun z ljubljanskimi podatki (eco.particles_ljubljana), enaka številka kot v podatkovnem listu. Nad 950 g v kilogramih.
      const g = e.particles_ljubljana?.pm10_g_per_year.total ?? e.pm10_g_per_year.median, kg = g >= 950;
      K.push(kartica(INFO.prah, stevilo(INFO.okoli, kg ? nf(Math.round(g / 100) / 10, 1).replace(/,0$/, '') : nf(okroglo(g), 0)), kg ? INFO.prahKg : INFO.prahG, INFO.prahPoved));
    }
  }
  K.push(kartica(INFO.korenine, stevilo('', nf(A, 0)), 'm²', INFO.koreninePoved));
  const k = e?.economics, V = [];
  if (k) {   // ekonomski kartici: ena številka, sredina razpona (formule in razponi so v pogledu »Podrobno«)
    V.push(kartica(INFO.storitve, stevilo(INFO.okoli, nf(okroglo(sredina(storitve(e))), 0)), INFO.storitveEnota, INFO.storitvePoved(nf(okroglo(sredina(storitve(e))), 0)), ''));
    // osnovni pogled: samo cena enako velikega drevesa iz drevesnice, brez razlage in opomb (Jan, 12. 12. 2026). CAVAT ostane v pogledu »Podrobno«.
    const dbh = k.basal_area_cm2 ? premer(k.basal_area_cm2) : 0;
    const nad = dbh ? nadomestitev({ d: dbh, rodIme: rod(d.taxon?.scientificName), visina: d.metrics?.height_m?.value, agbKg: e.aboveground_biomass_kg }) : null;
    if (nad) {
      // hrast: »raslo več kot sto let«, ostala drevesa: »raslo desetletja« (Jan, 12. 12. 2026)
      V.push(kartica(INFO.vrednost, stevilo(INFO.okoli, nf(naSto(nad.nalozba), 0)), '€', INFO.vrednostPoved(rod(d.taxon?.scientificName) === 'Quercus' ? INFO.starostStaro : INFO.starostSicer)));
      V.push(kartica(LIST.eko.nadomestitev, stevilo(INFO.okoli, nf(naSto(nad.dunaj), 0)), '€', LIST.eko.dunaj(nad.sadik, nad.posajenih)));
    }
  }
  return K.join('') + (V.length ? `<div class="ig-vrednost"><h3>${INFO.vrednostSkupina}</h3><div>${V.join('')}</div></div>` : '');
}

// Fotografiji z dronom: prikažeta se samo prave fotografije, brez nadomestnih okvirjev (Jan, 12. 12. 2026).
// Dodata se v drevo.json kot photos.drone.zima in photos.drone.pomlad ({ file, alt }), brez spremembe kode.
function zrak(d) {
  const f = (d.photos && d.photos.drone) || {};
  const okvir = (k, ime) => (f[k] ? `<figure class="ig-foto"><div class="ig-foto-okvir"><img src="${esc(new URL(f[k].file, st.drevoUrl || KOREN).href)}" alt="${esc(f[k].alt || ime)}" loading="lazy" decoding="async"></div><figcaption>${ime}</figcaption></figure>` : '');
  return okvir('zima', INFO.zrakZima) + okvir('pomlad', INFO.zrakPomlad);
}

export function izrisiInfografiko() {
  const box = $('infografika'), d = st.drevo;
  if (!box || !d || !st.kat) return;
  const e = d.eco;
  $('igMreza').innerHTML = kVelikost(d) + kartice(d, e);
  const foto = zrak(d);
  $('igZrak').innerHTML = foto;
  const sekcija = $('igZrak').closest('section');
  if (sekcija) sekcija.hidden = !foto;   // brez pravih fotografij razdelka ni
  $('igOpomba').textContent = INFO.opomba; $('igOpomba').hidden = !INFO.opomba;
  for (const g of box.querySelectorAll('[data-dejanje]')) g.onclick = () => sporoci(g.dataset.dejanje);
}
