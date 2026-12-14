// Podatkovni list drevesa (pogled »Podrobno«): kakovost zajema, ena tabela mer in ocen, metode in viri.
// Vsaka vrstica ima značko (izmerjeno, ocena, model) in gumb ƒ, ki odpre formulo in vire samo za to količino.

import { cavat, nadomestitev, rod, NADOMESTITEV, presek, premer, presekCtla, naTisoc, naSto, ogljikLetno, ogljikZaloga, storitve, zrak } from './vrednost.js';
import { $, nf, esc, latinskoHtml, NAMIZJE, protiNebu, mesecLeto, cisti } from './util.js';
import { st } from './state.js';
import { mere, odpriOknoMere, odpriOkno } from './render.js';
import { sredina, okroglo, ocena } from './infografika.js';
import { LIST, ENOTE, EKO_KISIK, EKO_KW, metodaSl } from './besedila.js';

const ZNACKA = { izm: 'izmerjeno', ocena: 'ocena', mod: 'model' };
const znacka = (k) => `<span class="znacka ${k}">${ZNACKA[k]}</span>`;
const razpon = (a, b, v) => `<span class="pl-razpon" aria-hidden="true"><b style="left:${Math.round(Math.max(0, Math.min(1, (v - a) / (b - a || 1))) * 100)}%"></b></span>`;
const od = (a, n, e) => `${nf(a[0], n)} do ${nf(a[1], n)} ${e}`;

function glava(d) {
  const m = d.metrics, pt = m.point_count, io = m.drawing_iou, zajem = (d.surveys || [])[0] || {};
  const polja = [
    ['Zajem', esc([zajem.method || 'ni zapisan', zajem.season].filter(Boolean).join(', ')), [zajem.date ? esc(mesecLeto(zajem.date)) : LIST.brezDatuma, esc(zajem.leaf_state || '')].filter(Boolean).join(' · ')],
    ['Točk v oblaku', nf(pt.raw, 0), `očiščen les ${nf(pt.clean, 0)}`],
    ['Ujemanje risbe in oblaka', io ? `${nf(100 * io.value, 0)} %` : 'ni izračunano', io ? LIST.ujemanjeOpis(io.view === 'plan' ? 'pogled od zgoraj' : 'pogled od strani') : ''],
    ['Merilo risb', '1:100', LIST.izhodisce],
  ];
  return `<div class="pl-naslov"><h2 id="plNaslov">${LIST.naslov}</h2><span>${esc(d.name?.sl || '')} · ${latinskoHtml(d.taxon.scientificName)}</span>`
    + `<span class="pl-id">${esc(d.id)}${zajem.date ? ` · zajem ${esc(zajem.date)}` : ''}${d.location?.x ? ` · državni koordinatni sistem D96/TM, E ${d.location.x.toFixed(1).replace('.', ',')} N ${d.location.y.toFixed(1).replace('.', ',')}` : ''}</span></div>`
    + `<p class="pl-opomba-vrste">${LIST.popisEas}</p>`
    + (d.taxon.determination_note ? `<p class="pl-opomba-vrste" title="${esc(cisti(metodaSl(d.taxon.determination_note)))}">${LIST.vrstaPredhodna}</p>` : '')
    + `<nav class="pl-skoki" aria-label="Razdelki podatkovnega lista">${LIST.skoki.map(([id, n]) => `<button type="button" class="gumb" data-skok="${id}">${n}</button>`).join('')}</nav>`
    + `<div class="pl-kakovost">${polja.map(([n, v, o]) => `<div><span>${n}</span><b>${v}</b><small>${o}</small></div>`).join('')}</div>`;
}

// vrstice mer iz oblaka (isti vir kot okno s podrobnostmi mere v render.js)
function vrsticeMer(d) {
  const m = d.metrics;
  return mere().filter((p) => p.k !== 'tocke').map((p) => {
    const z = p.ocena ? 'ocena' : 'izm';
    let r = '';
    if (p.k === 'sirina') r = `${nf(m.crown_spread_m.min, 2)} do ${nf(m.crown_spread_m.max, 2)} m `;
    if (p.k === 'dbh' && p.ocena) r = `${p.dod} `;
    const metoda = p.k === 'dbh' ? (p.v == null ? LIST.metoda.dbhBrez : p.ocena ? LIST.metoda.dbhOcena : LIST.metoda.dbh) : LIST.metoda[p.k];
    const cel = p.k === 'visina' ? nf(m.height_m.value, 1) : p.k === 'dbh' && m.dbh_cm.value != null ? nf(m.dbh_cm.value, 1) : null;
    return { k: p.k, n: p.n, v: p.v == null ? p.brez : `${cel ?? p.v} ${p.e}`, r: p.v == null ? '' : r + znacka(z), m: metoda, mera: p };
  }).concat(vrsticeStatike(m));
}

// 3D mere krošnje iz oblaka: prostornina, asimetrija, vitkost in zaščitna cona korenin
function vrsticeStatike(m) {
  const V = [], a = m.crown_asymmetry, rp = m.root_protection_bs5837_m;
  if (m.crown_volume_m3?.value != null) V.push({ k: 'prostornina', n: 'Prostornina krošnje', v: `${nf(okroglo(m.crown_volume_m3.value), 0)} m³`, r: znacka('ocena'), m: LIST.metoda.prostornina });
  if (a?.offset_m != null) V.push({ k: 'asimetrija', n: 'Asimetrija krošnje', v: `${nf(a.offset_m, 1)} m`, r: `${protiNebu(a.azimuth_deg)} ${znacka('izm')}`, m: LIST.metoda.asimetrija });
  if (m.slenderness_h_dbh?.value != null) V.push({ k: 'vitkost', n: st.nacin === 'stroka' ? 'Dimenzijsko razmerje h/d1,3' : 'Vitkost', v: nf(m.slenderness_h_dbh.value, 0), r: znacka(m.dbh_cm.value == null ? 'ocena' : 'izm'), m: LIST.metoda.vitkost });
  if (rp?.radius_m != null) V.push({ k: 'rpz', n: 'Zaščitna cona korenin', v: `polmer ${nf(rp.radius_m, 1)} m`, r: `${nf(rp.area_m2, 0)} m² ${znacka('ocena')}`, m: LIST.metoda.rpz });
  return V;
}
function oknoStatike(k, d, gumb) {
  const m = d.metrics, a = m.crown_asymmetry, rp = m.root_protection_bs5837_m;
  const V = {
    prostornina: ['Prostornina krošnje', [['Vrednost', `${nf(m.crown_volume_m3?.value, 0)} m³`], ['Metoda', cisti(m.crown_volume_m3?.method)], ['Opomba', LIST.statika.prostornina]]],
    asimetrija: ['Asimetrija krošnje', [['Odmik težišča', `${nf(a?.offset_m, 2)} m ${protiNebu(a?.azimuth_deg || 0)} (azimut ${nf(a?.azimuth_deg, 0)}°)`], ['Višina težišča', `${nf(a?.centroid_m?.[2], 1)} m`], ['Metoda', cisti(a?.method)], ['Opomba', LIST.statika.asimetrija]]],
    vitkost: [st.nacin === 'stroka' ? 'Dimenzijsko razmerje h/d1,3 (vitkost)' : 'Vitkost', [['Vrednost', nf(m.slenderness_h_dbh?.value, 1)], ...(m.height_m?.value && m.dbh_cm?.value ? [['Izračun', `${nf(m.height_m.value, 1)} m / ${nf(m.dbh_cm.value / 100, 3)} m = ${nf(m.slenderness_h_dbh?.value, 0)}`]] : []), ['Metoda', LIST.statika.vitkostMetoda], ['Opomba', LIST.statika.vitkost]]],
    rpz: ['Zaščitna cona korenin', [['Polmer in površina', `${nf(rp?.radius_m, 2)} m, ${nf(rp?.area_m2, 0)} m²`], ['Metoda', LIST.statika.rpzMetoda], ['Opomba', LIST.statika.rpz]]],
  }[k];
  odpriOkno(`<div class="okno-glava"><h3 id="oknoMereNaslov">${V[0]}</h3><button type="button" class="gumb" data-zapri>Zapri</button></div>`
    + `<dl>${V[1].concat([['Okvir', LIST.popisEas]]).map(([n, x]) => `<dt>${n}</dt><dd>${esc(x)}</dd>`).join('')}</dl>`, gumb);
}

// ekonomske ocene v evrih: vrednost je sredina razpona, letne storitve se ne prekrivajo
// vrednost drevesa (cena enako velikega drevesa iz drevesnice) in dunajsko pravilo iz premera, višine, rodu in suhe mase (Janove odločitve 12. 12. 2026)
const nadomD = (e) => { const dr = st.drevo, k = e.economics;
  return k?.basal_area_cm2 ? nadomestitev({ d: premer(k.basal_area_cm2), rodIme: rod(dr?.taxon?.scientificName), visina: dr?.metrics?.height_m?.value, agbKg: e.aboveground_biomass_kg }) : null; };
const tisocice = (x) => Math.round(x / 1000) * 1000;
// letne storitve brez meteorne vode (Jan, 12. 12. 2026): čistejši zrak + letna vezava CO₂, od tržne cene do družbenega stroška
export const storitveBrezVode = (k, e) => storitve(e);
function vrsticeEko(e) {
  const k = e?.economics;
  if (!k) return [];
  const o = st.okolica?.trees?.[st.drevo?.id];
  const V = [{ k: '', n: LIST.eko.okvirIme, v: '', r: '', m: LIST.eko.okvir, opomba: true }], eur = (a) => `${nf(a[0], 0)} do ${nf(a[1], 0)} €`;
  const vr = (kl, n, v, r, m) => V.push({ k: kl, n, v, r: `${r} ${znacka('ocena')}`, m });
  vr('e_zrak', 'Čistejši zrak', `${nf(okroglo(sredina(zrak(e))), 0)} € na leto`, eur(zrak(e)), LIST.eko.zrak);
  vr('e_banka', 'Shranjeni CO₂', `${nf(sredina(e.co2_t), 0)} t`, eur(ogljikZaloga(e)), LIST.eko.banka + (e.equation?.extrapolated ? LIST.eko.zunajEnacbe : '') + (e.inputs.dbh_estimated ? LIST.eko.dbhOcenjen : ''));
  vr('e_storitve', 'Letne storitve skupaj', `${nf(okroglo(sredina(storitve(e))), 0)} € na leto`, eur(storitve(e)), LIST.eko.storitve);
  // vrstici, odvisni od okolice, se pokažeta samo, kadar nista nič (Jan, 13. 12. 2026); sicer ena opisna vrstica na koncu
  const nicla = (a) => !a || !(a[1] > 0);
  const brezOkolice = o && nicla(o.cooling_eur_per_year) && nicla(o.stormwater_avoided_eur_per_year);
  if (o && !brezOkolice) {
    vr('e_hlajenje', 'Hlajenje stavb', `${nf(okroglo(sredina(o.cooling_eur_per_year)), 0)} € na leto`, eur(o.cooling_eur_per_year), LIST.eko.hlajenje(o));
    if (o.stormwater_avoided_eur_per_year) vr('e_voda', 'Padavinska voda, ki ne odteče v kanalizacijo', `${nf(okroglo(sredina(o.stormwater_avoided_eur_per_year)), 0)} € na leto`, eur(o.stormwater_avoided_eur_per_year), LIST.eko.voda(nf(o.impervious_share_under_crown * 100, 0)));
  }
  if (k.basal_area_cm2) {
    const d = premer(k.basal_area_cm2), x = nadomD(e), oc = e.inputs.dbh_estimated ? LIST.eko.dbhOcenjen : '';
    V.push({ k: 'e_vrednost', n: 'Vrednost za skupnost (CAVAT)', v: `${nf(naTisoc(cavat(d)), 0)} €`, r: znacka('mod'), m: LIST.eko.vrednost + (e.inputs.dbh_estimated ? LIST.eko.dbhOcenjen : '') });
    if (x) {
      V.push({ k: 'e_nalozba', n: 'Koliko je vredno to drevo', v: `okoli ${nf(naSto(x.nalozba), 0)} €`, r: znacka('mod'), m: LIST.eko.nalozba + oc });
      V.push({ k: 'e_dunaj', n: LIST.eko.nadomestitev, v: `okoli ${nf(naSto(x.dunaj), 0)} €`, r: znacka('mod'), m: LIST.eko.dunaj(x.sadik, x.posajenih, true) + oc });
      if (x.taksa) V.push({ k: 'e_taksa', n: LIST.eko.taksaIme, v: `${nf(x.taksa, 0)} €`, r: znacka('mod'), m: LIST.eko.taksa(x.sadik) });
      V.push({ k: '', n: LIST.eko.modeliIme, v: '', r: '', m: LIST.eko.modeli, opomba: true });
      V.push({ k: '', n: LIST.eko.dunajModelIme, v: '', r: '', m: LIST.eko.dunajModel, opomba: true });
    }
  }
  // EAS 05: vrste vrednosti se ne seštevajo. Hrup, biodiverziteta in slabosti so opisni, brez zneska.
  if (brezOkolice) V.push({ k: '', n: LIST.eko.brezOkolice[0], v: '', r: '', m: LIST.eko.brezOkolice[1], opomba: true });
  for (const [n, m] of LIST.eko.opisno(e)) V.push({ k: '', n, v: '', r: '', m, opomba: true });
  return V;
}

// vrstice ekoloških ocen: vrednost je sredina razpona, pri delcih račun z ljubljanskimi podatki
function vrsticeOcen(e) {
  if (!e) return [];
  const V = [], q = e.equation, lj = e.particles_ljubljana;
  const vr = (k, n, v, enota, a, dec, z, metoda, predpona = '') => V.push({ k, n, v: `${v} ${enota}`, m: metoda,
    r: `${predpona}${od(a, dec, enota.replace(' C', ''))} ${znacka(z)}${razpon(a[0], a[1], typeof v === 'number' ? v : sredina(a))}` });
  const c = sredina(e.carbon_t);
  V.push({ k: 'ogljik', n: 'Ogljik v lesu in koreninah', v: `${nf(c, 1)} t C`, r: `${od(e.carbon_t, 2, 't')} ${znacka('ocena')}${razpon(e.carbon_t[0], e.carbon_t[1], c)}`,
    m: LIST.metoda.ogljik + (q.extrapolated ? `, zunaj območja veljavnosti (${q.valid_dbh_cm[0]} do ${q.valid_dbh_cm[1]} cm)` : '') + (e.inputs.dbh_estimated ? ', prsni premer je ocenjen' : '') });
  vr('co2', 'Letna vezava CO₂', ocena(sredina(e.co2_per_year_kg), e), 'kg', e.co2_per_year_kg, 0, 'ocena', LIST.metoda.co2);
  vr('kisik', 'Kisik na leto', ocena(sredina(e.o2_per_year_kg), e), 'kg', e.o2_per_year_kg, 0, 'ocena', LIST.metoda.kisik(nf(e.o2_person_share[0], 1), nf(e.o2_person_share[1], 1)));
  vr('voda', 'Izhlapevanje na vroč dan', okroglo(sredina(e.transpiration_l_per_hot_day)), 'L', e.transpiration_l_per_hot_day, 0, 'mod', LIST.metoda.voda);
  if (lj && e.pm10_g_per_year) vr('pm10', 'Prašni delci PM10 na leto', okroglo(lj.pm10_g_per_year.total), 'g', e.pm10_g_per_year.range, 0, 'mod', LIST.metoda.pm10, LIST.modelZda);
  if (lj && e.pm25_g_per_year) vr('pm25', 'Drobni delci PM2,5 na leto', lj.pm25_g_per_year, 'g', e.pm25_g_per_year, 0, 'mod', LIST.metoda.pm25(nf(lj.inputs.lai, 1)), LIST.modelZda);
  const dz = e.rain_interception_share_in_leaf;
  V.push({ k: 'dez', n: 'Prestrezanje dežja', v: 'tretjina', r: `${nf(dz[0] * 100, 0)} do ${nf(dz[1] * 100, 0)} % ${znacka('mod')}`, m: LIST.metoda.dez });
  if (e.voc) V.push({ k: 'voc', n: 'Hlapne spojine', v: '', r: '', m: e.voc, opomba: true });
  return V;
}

// okno »Formula in viri« za eno ekološko oceno
function oknoOcene(k, e, d, gumb) {
  const q = e.equation, lj = e.particles_ljubljana, u = lj?.inputs, A = nf(e.inputs.crown_projection_area_m2, 1);
  const viri = (...ids) => ['Viri', ids.map((i) => e.sources.find((s) => s.id === i)).filter(Boolean).map((s) => `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(cisti(s.text))}</a>`).join('<br>')];
  const vhod = ['Vhodne mere', `prsni premer ${nf(e.inputs.dbh_cm, 1)} cm${e.inputs.dbh_estimated ? ' (ocena)' : ''}, projekcija krošnje ${A} m²`];
  const V = {
    ogljik: ['Ogljik v lesu in koreninah', [vhod,
      ['Enačba', `${esc(q.form)}<br>${esc(q.group)}: b0 = ${nf(q.b0, 4)}, b1 = ${nf(q.b1, 4)}, velja za ${q.valid_dbh_cm[0]} do ${q.valid_dbh_cm[1]} cm${q.extrapolated ? ' (tu ekstrapolacija)' : ''}`],
      ['Nadzemna biomasa', `${nf(e.aboveground_biomass_kg, 0)} kg suhe snovi`],
      ['Ogljik', LIST.formula.ogljik], ['Kot CO₂', od(e.co2_t, 1, 't')], viri('CHJ14', 'ITREE')]],
    co2: ['Letna vezava CO₂', [vhod, ['Formula', LIST.formula.co2],
      ['Primerjava', `${nf(okroglo(sredina(e.co2_per_year_kg) / ENOTE.avto_co2_kg_na_km), 0)} km vožnje z novim avtom (${nf(ENOTE.avto_co2_kg_na_km * 1000, 1)} g CO₂ na km)`], ...(q.extrapolated ? [['Opomba', LIST.staroDrevo]] : []), viri('CHJ14', 'ITREE')]],
    kisik: ['Kisik na leto', [['Formula', LIST.formula.kisik],
      ['Človek', `${nf(e.o2_person_kg_per_year, 0)} kg na leto, drevo pokrije ${nf(e.o2_person_share[0], 2)} do ${nf(e.o2_person_share[1], 2)} te porabe`],
      ['Opomba', EKO_KISIK], ...(q.extrapolated ? [['Zaokrožitev', LIST.staroDrevo]] : []), viri('NOW07', 'NASA23')]],
    voda: ['Izhlapevanje na vroč dan', [['Formula', `projekcija krošnje ${A} m² × 0,5 do 2 L na m²`],
      ['Energija', `${od(e.evaporation_energy_kw, 1, 'kW')}. ${EKO_KW}`], viri('RAH19', 'PACE21')]],
    pm10: ['Prašni delci PM10 na leto', lj ? [['Formula', LIST.formula.pm10],
      ['Vhodne vrednosti', `koncentracija ${nf(u.pm10_ug_m3, 0)} µg/m³ (Ljubljana Bežigrad), indeks listne površine ${nf(u.lai, 1)} (${LIST.lai}), indeks lubja ${nf(u.bai, 1)}, ${u.leaf_days} dni z listi, projekcija krošnje ${A} m²`],
      ['Deževni dnevi', LIST.formula.dez],
      ['Izid', `z listi ${nf(lj.pm10_g_per_year.in_leaf, 0)} g, brez listov ${nf(lj.pm10_g_per_year.leafless, 0)} g, skupaj ${nf(lj.pm10_g_per_year.total, 0)} g`],
      ['Model za mesta v ZDA', `${od(e.pm10_g_per_year.range, 0, 'g')}, mediana ${nf(e.pm10_g_per_year.median, 0)} g`], viri('HIR22', 'ARSO24', 'NOW06')] : []],
    pm25: ['Drobni delci PM2,5 na leto', lj ? [['Formula', LIST.formula.pm25],
      ['Vhodne vrednosti', `koncentracija ${nf(u.pm25_ug_m3, 0)} µg/m³ (Ljubljana Bežigrad), veter v krošnji 1,0 m/s (Bežigrad na odprtem ${nf(u.wind_m_s, 1)} m/s), indeks listne površine ${nf(u.lai, 1)} (${LIST.lai}), ${u.leaf_days} dni z listi`],
      ['Deževni dnevi', LIST.formula.dez],
      ['Model za mesta v ZDA', od(e.pm25_g_per_year, 0, 'g')], viri('HIR22', 'ARSO24', 'NOW13')] : []],
    dez: ['Prestrezanje dežja', [['Podatek', LIST.formula.dezDelez], viri('HESS19')]],
    ...(e.economics ? oknaEko(e, viri) : {}),
    voc: ['Hlapne spojine', [['Podatek', esc(e.voc || '')], ['Pomen', LIST.hlapne], viri('KARL09')]],
  }[k];
  odpriOkno(`<div class="okno-glava"><h3 id="oknoMereNaslov">${V[0]}</h3><button type="button" class="gumb" data-zapri>Zapri</button></div>`
    + `<dl>${V[1].concat([['Okvir', LIST.popisEas]]).map(([n, x]) => `<dt>${n}</dt><dd>${x}</dd>`).join('')}</dl>`, gumb);
}

// okna »Formula in viri« za ekonomske ocene
function oknaEko(e, viri) {
  const k = e.economics, g = e.gases_g_per_year || {}, lj = e.particles_ljubljana, eur = (a, n = 0) => `${nf(a[0], n)} do ${nf(a[1], n)} €`;
  const D = k.basal_area_cm2 ? premer(k.basal_area_cm2) : 0;
  const O = st.okolica?.trees?.[st.drevo?.id];
  const lai = ['Olistanost', `${LIST.eko.navidezno} Indeks listne površine ${nf(e.virtual_foliage?.modeled_lai, 1)}.`];
  return {
    e_zrak: ['Čistejši zrak', [['Formula', LIST.eko.fZrak], ['Zajeto na leto', `PM2,5 ${nf(lj?.pm25_g_per_year, 0)} g po računu za Ljubljano, ${od(e.pm25_g_per_year, 0, 'g')} po modelu za mesta v ZDA`], ['Cena', LIST.eko.cZrak], ['Vrednost', `${eur(zrak(e))} na leto`], ['Kaj cena pomeni', LIST.eko.pZrak], ['Ni ovrednoteno', `PM10 ${nf(lj?.pm10_g_per_year.total, 0)} g, ozon ${nf(g.o3, 0)} g, NO₂ ${nf(g.no2, 0)} g, SO₂ ${nf(g.so2, 0)} g na leto. ${LIST.eko.oZrak}`], lai, ['Viri', `${viri('HIR22', 'NOW14')[1]}<br><a href="https://uk-air.defra.gov.uk/assets/documents/reports/cat05/2512151700_Damage_cost_update_2025_Defra_FINAL.pdf" rel="noopener" target="_blank">Defra, Air quality damage cost update 2025</a>`]]],
    e_banka: ['Shranjeni CO₂', [['Zaloga', `${od(e.co2_t, 1, 't')} CO₂ v lesu in koreninah`], ['Cena', LIST.eko.cOgljik], ['Vrednost zaloge', eur(ogljikZaloga(e))], ['Opomba', `${LIST.eko.oBanka} ${LIST.eko.oOgljik}`], viri('CHJ14', 'UBA24')]],
    e_storitve: ['Letne storitve skupaj', [['Seštevek', LIST.eko.fStoritve], ['Čistejši zrak', `${eur(zrak(e))} na leto`], ['Letna vezava CO₂', `${eur(ogljikLetno(e))} na leto (${LIST.eko.cOgljik})`], ['Skupaj', `${eur(storitve(e))} na leto`], ['Opomba', LIST.eko.oStoritve], viri('UBA24', 'HIR22')]],
    ...(O ? { e_hlajenje: ['Hlajenje stavb', [['Formula', LIST.eko.fHlajenje], ['Stavbe v 18 m', O.buildings_within_18_m.length ? O.buildings_within_18_m.map((b) => LIST.eko.stavba(nf(b.distance_m, 1), b.tree_side_of_building, b.weight_direction, b.weight_distance)).join('<br>') : LIST.eko.brezStavb], ['Privzeto', LIST.eko.pHlajenje(nf(O.size_weight, 1))], ['Vrednost', `${od(O.cooling_kwh_per_year, 0, 'kWh')}, ${eur(O.cooling_eur_per_year)} na leto`], ['Opomba', LIST.eko.oHlajenje], LIST.eko.vOkolica]],
      e_voda: ['Padavinska voda, ki ne odteče v kanalizacijo', [['Formula', LIST.eko.fVoda], ['Zadržana voda', `${od(e.stormwater_retained_m3_per_year || [0, 0], 0, 'm³')} na leto`], ['Tlak pod krošnjo', `${nf((O.impervious_share_under_crown || 0) * 100, 0)} % projekcije krošnje (stavbe, ceste, parkirišča)`], ['Tarifa', LIST.eko.tVoda], ['Vrednost', `${eur(O.stormwater_avoided_eur_per_year || [0, 0])} na leto`], ['Opomba', LIST.eko.oVoda], LIST.eko.vOkolica]] } : {}),
    e_vrednost: ['Vrednost za skupnost (CAVAT)', [['Formula', LIST.eko.fVrednost], ['Iz skena', `premer debla ${nf(D, 1)} cm, presek ${nf(k.basal_area_cm2, 0)} cm²`], ['Iz lokacije', LIST.eko.cavatLokacija], ['Privzeto', LIST.eko.cavatPrivzeto], ['Cena enote', LIST.eko.cavatUvf], ['Vrednost', `${nf(naTisoc(cavat(D)), 0)} €`], ['Opozorilo', LIST.eko.oVrednost], LIST.eko.vVrednost]],
    ...(nadomD(e) ? oknaNadom(nadomD(e), D, k) : {}),
  };
}

// okni »Formula in viri« za vrednost drevesa in strošek poseka po dunajskem pravilu (vse z DDV)
function oknaNadom(x, D, k) {
  const N = NADOMESTITEV, E = (v, n = 0) => `${nf(v, n)} €`, h = st.drevo?.metrics?.height_m?.value, ime = st.drevo?.taxon?.scientificName || '';
  const presekV = D > 75 ? `${nf(x.presekEf, 0)} cm² (prilagojen, dejanski ${nf(k.basal_area_cm2, 0)} cm²)` : `${nf(k.basal_area_cm2, 0)} cm²`;
  const posek = ['Posek starega drevesa', `${LIST.eko.fPosek}<br>Posek: ${LIST.eko.razredPoseka(nf(h, 1), nf(x.posek, 0))}<br>Odvoz: ${LIST.eko.odvoz(nf(x.m3, 1), nf(x.odvoz, 0))}<br>Štor: ${LIST.eko.panj(nf(x.panjCm, 0), nf(x.panj, 0))}<br>Skupaj z DDV: ${E(x.posekSkupaj)}`];
  const cena = ['Cena sadike', LIST.eko.cNalozba(nf(x.c, 1), esc(ime.split(' ')[0]))];
  const oskrba = ['Sajenje in zalivanje', LIST.eko.oskrba];
  // pod obema zneskoma: dunajsko pravilo, opomba in viri (samo v oknu Formule)
  const skupno = [['Dunajsko pravilo', LIST.eko.pravilo], ['Opomba', LIST.eko.neSestevaj], LIST.eko.vSkupaj];
  return {
    e_nalozba: ['Koliko je vredno to drevo', [['Kako smo to izračunali?', LIST.eko.koraki(nf(D, 0), nf(naSto(presek(D)), 0), nf(Math.round(x.c), 0), D > 75 ? nf(naSto(x.presekEf), 0) : null)], ['V enem stavku', LIST.eko.nalozba], ['Formula', LIST.eko.fNalozba], ['Presek', presekV], cena,
      ['Drevo', `${nf(x.c, 1)} € × ${nf(x.presekEf, 0)} cm² × 1,095 = ${E(x.drevo)}`], oskrba, posek,
      ['Privzeto', LIST.eko.privzetoNalozba], ['Vrednost', `${E(x.nalozba)}, zaokroženo okoli ${E(naSto(x.nalozba))}`], ['Opozorilo', LIST.eko.oNalozba], ...skupno]],
    e_taksa: [LIST.eko.taksaIme, [['Formula', LIST.eko.fTaksa], ['Obseg debla', `π × ${nf(D, 1)} cm = ${nf(x.obseg, 0)} cm, ${nf(x.obseg, 0)} / ${N.dunaj.korak}, zaokroženo navzgor ${x.sadik} sadik`],
      ['Taksa', `${x.sadik} × 5.000 € = ${E(x.taksa)}`], ['Kaj pomeni', LIST.eko.oTaksa], ['Dunajsko pravilo', LIST.eko.pravilo], LIST.eko.vSkupaj]],
    e_dunaj: [LIST.eko.nadomestitev, [['Na kratko', LIST.eko.dunaj(x.sadik, x.posajenih, true)],
      ['Obseg debla', `π × ${nf(D, 1)} cm = ${nf(x.obseg, 0)} cm, ${nf(x.obseg, 0)} / ${N.dunaj.korak}, zaokroženo navzgor ${x.sadik} sadik`],
      ['Sadike, ki se ne primejo', LIST.eko.prijem(x.sadik, x.posajenih)],
      ['Sadika z obsegom 16 do 18 cm', `${nf(x.c, 1)} € × ${nf(N.presekSadike, 1)} cm² × 1,095 + ${E(x.oskrba, 2)} = ${E(x.sadika)}, posajena in 5 let zalivana`], cena, oskrba, posek,
      ['Formula', LIST.eko.fDunaj], ['Strošek', `${x.posajenih} × ${E(x.sadika)} + ${E(x.posekSkupaj)} = ${E(x.dunaj)}, zaokroženo okoli ${E(naSto(x.dunaj))}`],
      ['Taksa na Dunaju', `${x.sadik} × 5.000 € = ${E(x.taksa)}`], ...skupno]],
  };
}

const gumbF = (x) => (!x.k ? '<td class="f"></td>' : `<td class="f"><button type="button" class="gumb pl-f" data-k="${x.k}" aria-haspopup="dialog" aria-label="Formula in viri: ${esc(x.n)}">ƒ</button></td>`);

// skupina tabele: na telefonu harmonika (prva odprta), od tablice naprej vedno odprta
const skupina = (id, ime, vrstice, zaprta) => `<tbody class="pl-del${zaprta ? ' zaprta' : ''}"><tr class="pl-skupina"${id ? ` id="${id}"` : ''}><th colspan="5" scope="colgroup"><button type="button" class="pl-preklop" aria-expanded="${!zaprta}">${ime}</button></th></tr>${vrstice}</tbody>`;
function tabela(d) {
  const M = vrsticeMer(d), O = vrsticeOcen(d.eco), E = vrsticeEko(d.eco);
  const vrstica = (x) => (x.opomba ? `<tr class="pl-opomba"><th scope="row">${x.n}</th><td class="m" colspan="3">${esc(x.m)}</td>${gumbF(x)}</tr>`
    : `<tr class="z-${(/znacka (\w+)/.exec(x.r || '') || [])[1] || 'brez'}${(x.r || '').replace(/<span class="znacka[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '').trim() ? '' : ' brez-razpona'}"><th scope="row">${x.n}</th><td class="v">${x.v}</td><td class="r">${x.r}</td><td class="m">${esc(x.m)}</td>`
    + `${gumbF(x)}</tr>`);
  return `<p class="pl-legenda">${LIST.legenda.map(([k, t]) => `${znacka(k)} ${t}`).join(' ')}</p>`
    + '<table class="pl-tabela"><thead><tr><th scope="col">Količina</th><th scope="col">Vrednost</th><th scope="col">Razpon</th><th scope="col">Metoda na kratko</th><th></th></tr></thead>'
    + skupina('', LIST.skupinaMere, M.map(vrstica).join(''), false)
    + (O.length ? skupina('plOcene', LIST.skupinaOcene, O.map(vrstica).join(''), true) : '')
    + (E.length ? skupina('plEko', LIST.skupinaEko, E.map(vrstica).join(''), true) : '')
    + '</table>';
}

function metode(d) {
  const e = d.eco, io = d.metrics.drawing_iou;
  const M = mere().filter((p) => p.m?.method).map((p) => `<li><b>${p.n}.</b> ${esc(cisti(metodaSl(p.m.method)).replace(/^./, (c) => c.toUpperCase()))}</li>`).join('')
    + (io ? `<li><b>Ujemanje risbe in oblaka.</b> ${esc(cisti(metodaSl(io.method)))}</li>` : '');
  return `<details><summary>${LIST.metodeMere}</summary><ul>${M}</ul></details>`
    + (e ? `<details><summary>${LIST.metodeOcene}</summary><div><p>${esc(cisti(metodaSl(e.method)))}</p><p>${LIST.metodeDelci(nf(e.virtual_foliage?.modeled_lai ?? e.particles_ljubljana?.inputs.lai, 1))}</p><p>${esc(cisti(metodaSl(e.limits)))}</p></div></details>`
      + `<details><summary>Viri (${e.sources.length})</summary><ul>${e.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(cisti(s.text))}</a></li>`).join('')}</ul></details>` : '');
}

// V pogledu »Podrobno« so datoteke v desnem stolpcu pod vrsto, v pogledu »Na kratko« ostanejo v levem.
function postavi(s) {
  const dat = $('razDatoteke'), levo = $('stolpecLevo'), vrsta = $('razVrsta');
  if (s) vrsta.after(dat); else levo.appendChild(dat);
}

export function izrisiList() {
  const s = st.nacin === 'stroka', d = st.drevo;
  postavi(s);
  if (!s || !d) return;
  $('podList').innerHTML = glava(d);
  $('listTabela').innerHTML = tabela(d);
  $('listMetode').innerHTML = metode(d);
  const M = vrsticeMer(d);
  for (const b of $('listTabela').querySelectorAll('.pl-f')) {
    b.onclick = () => {
      const m = M.find((x) => x.k === b.dataset.k);
      if (m?.mera) odpriOknoMere(m.mera, b); else if (m) oknoStatike(b.dataset.k, d, b); else oknoOcene(b.dataset.k, d.eco, d, b);
    };
  }
  for (const b of $('listTabela').querySelectorAll('.pl-preklop')) b.onclick = () => { const z = b.closest('.pl-del').classList.toggle('zaprta'); b.setAttribute('aria-expanded', !z); };
  for (const b of $('podList').querySelectorAll('[data-skok]')) {
    // cilj se ustavi tik pod lepljivo glavo (na telefonu tanka vrstica, na namizju cela glava)
    b.onclick = () => {
      const del = $(b.dataset.skok)?.closest('.pl-del.zaprta');
      if (del) { del.classList.remove('zaprta'); del.querySelector('.pl-preklop').setAttribute('aria-expanded', 'true'); }
      const cilj = $(b.dataset.skok), gl = document.querySelector(matchMedia(NAMIZJE).matches ? '.glava' : '.glava-vrstica');
      if (cilj) scrollTo({ top: cilj.getBoundingClientRect().top + scrollY - gl.offsetHeight - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
  }
}
