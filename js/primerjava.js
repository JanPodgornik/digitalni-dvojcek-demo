// Primerjava štirih dreves v enotnem merilu (naris ali tloris) in pasica »Koliko dreves nadomesti to drevo?«.
//   a  glavno drevo strani            b  izbrano drugo parkovno drevo (katalog.json, ?cmp=<slug>)
//   c  hrast, 10 let po sajenju       d  sadika lipe 12–14 cm        (c in d: podatki/referenca/referenca.json)
// Namizje (od 768 px): vsa štiri drevesa in človek na eni talni črti, tabela s štirimi stolpci.
// Telefon: glavno drevo je zasidrano levo, desno je kartica primerjalnega drevesa (zavihki, puščici, poteg s prstom).
// Slike se naložijo šele, ko se razdelek približa zaslonu (modul uvozi app.js). Animacija pasice je na <canvas>, brez knjižnic.

import { naSto, UBA_EUR_T } from './vrednost.js';
import { $, esc, KOREN } from './util.js';
import { st, pisiUrl } from './state.js';
import { sredina, okroglo } from './infografika.js';
import { LIST } from './besedila.js';
import { PRIMERJAVA as B } from './besedila-primerjava.js';
import { odpriOkno } from './render.js';

const PX_1_100 = 1000 / 25.4 * 96 / 100;
const OZKO = '(max-width: 767px)';
const ZGORAJ = 12;            // najmanjši odmik nad vrhom najvišjega drevesa (px)
const REZA = 8;
const VLOGE = ['b', 'c', 'd'];
const CLOVEK = '<svg class="cmp-clovek" viewBox="0 0 10 28" aria-hidden="true"><circle cx="5" cy="3" r="2.6"/><path d="M2 8h6l1 9H7.4L7 28H5.6L5 19l-.6 9H3L2.6 17H1z"/></svg>';
const PUSCICA = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

// iste vrednosti kot podatki/referenca/referenca.json (rezerva, če se datoteka ne naloži)
const slikaRef = (ime, h, k, oy) => ({ file: `podatki/referenca/${ime}.webp`, width_px: 1024, height_px: h, px_per_m: k, origin_px: [512, oy] });
let ref = {
  'hrast-10let': { slug: 'hrast-10let', name: 'Hrast (10 let)', metrics: { h: 7.0, d: 4.0, k: 12.6, dbh_cm: 14.5, dez: 3.4, co2: 0.17, o2: 17, pm10: 17, pm25: 2.2, nad: 6900, nadN: 4, nadPos: 6, eur: 8.5, vr: 6700, aln: 5000 },
    media: { elevation: slikaRef('hrast-10let-naris', 1536, 180, 1460), plan: slikaRef('hrast-10let-tloris', 1024, 180, 512) } },
  sadika: { slug: 'sadika', name: 'Sadika lipe', metrics: { h: 3.8, d: 1.4, k: 1.5, dbh_cm: 3.9, dez: 0.4, co2: 0.0048, o2: 2.0, pm10: 1.8, pm25: 0.19, nad: 530, nadN: 1, nadPos: 1, eur: 1.0, vr: 530, aln: 530 },
    media: { elevation: slikaRef('sadika-lipa-naris', 1536, 340, 1460), plan: slikaRef('sadika-lipa-tloris', 1024, 500, 512) } },
};
// slogi primerjave so v ločeni datoteki in se naložijo s tem modulom (začetni mobilni prenos ostane pod 700 kB)
const slog = new Promise((konec) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./styles/primerjava.css', KOREN).href; l.onload = l.onerror = konec; document.head.append(l); });
const pripravljen = Promise.all([fetch(new URL('./podatki/referenca/referenca.json', KOREN).href), slog]).then(([r]) => (r.ok ? r.json() : null))
  .then((j) => { if (j && j['hrast-10let']?.media && j.sadika?.media) ref = j; }).catch(() => {});

// pogled določa merilo pasice: Krošnja (senca) kaže tloris, Dež in CO₂ naris. Ročnega preklopa ni.
const pogledZa = (merilo) => (merilo === 'krosnja' ? 'plan' : 'elevation');
const p = { pogled: 'plan', cilj: 'd', merilo: 'krosnja', ozko: false, enote: null, S: 0, pasovi: [], sirina: 0 };
const mirno = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- številke
// pika med tisočicami tudi pri štirimestnih številih (7.000), decimalna vejica
function nf(v, d = 0) {
  const [c, dec] = Math.abs(v).toFixed(d).split('.');
  return (v < 0 ? '−' : '') + c.replace(/\B(?=(\d{3})+$)/g, '.') + (dec ? `,${dec}` : '');
}
// majhne vrednosti dobijo decimalke, da se nikoli ne izpiše 0 (0,005 t, 0,3 m³, 1,5 €)
function stev(v, d) {
  if (v >= 10) return nf(v, d);
  if (v >= 1) return nf(v, Math.max(d, Number.isInteger(v) ? 0 : 1));
  if (v >= 0.1) return nf(v, 2).replace(/0$/, '');
  return nf(v, 3);
}

// ---------------------------------------------------------------- podatki
const trenutno = () => st.kat.trees.find((t) => t.id === st.drevo.id);
function drugo() {
  const a = trenutno();
  const b = st.cmp && st.kat.trees.find((t) => t.slug === st.cmp || t.id === st.cmp);
  if (b && b !== a) return b;
  const oreh = st.kat.trees.find((t) => t.slug === 'oreh');
  if (oreh && oreh !== a) return oreh;
  return [...st.kat.trees].filter((t) => t !== a).sort((x, y) => y.summary.height_m - x.summary.height_m)[0] || a;   // z enim drevesom v katalogu primerjava z njim samim
}
const sred = (a) => (a ? sredina(a) : null);
// letne storitve brez meteorne vode. Katalog ima samo vsoto, delež vode je m³ krat 0,80 do 1,80 €.
function brezVode(e) {
  const s = e?.total_annual_services_eur_per_year, v = e?.stormwater_retained_m3_per_year, c = e?.co2_per_year_kg;
  if (!s || !c) return null;
  // katalog ima samo vsoto: zrak = vsota - voda (0,80 do 1,80 € na m³) - ogljik po starih cenah (65 in 250 € na tono). Ogljik se nato šteje po UBA.
  const zrak = [Math.max(0, s[0] - (v ? v[0] * 0.8 : 0) - c[0] * 0.065), Math.max(0, s[1] - (v ? v[1] * 1.8 : 0) - c[1] * 0.25)];
  return okroglo(sredina([zrak[0] + c[0] / 1000 * UBA_EUR_T, zrak[1] + c[1] / 1000 * UBA_EUR_T]));
}
// enoten zapis drevesa za oder, tabelo in pasico. kKrog: površina krošnje za razmerje (pri referenčnih drevesih krog s premerom d).
function podatki(t, vloga) {
  if (vloga === 'c' || vloga === 'd') {
    const r = ref[vloga === 'c' ? 'hrast-10let' : 'sadika'], m = r.metrics;
    return { vloga, slug: r.slug, ime: r.name, h: m.h, d: m.d, k: m.k, kKrog: Math.PI * m.d * m.d / 4, dez: m.dez, co2: m.co2, o2: m.o2, pm10: m.pm10, pm25: m.pm25, dbh: m.dbh_cm, model: true, raz: r.ranges || {}, izr: r.izracun, post: r.postopek,   // razponi modelnih dreves: referenca.json, polje ranges { dez: [min, max], co2, o2, pm10, eur }
       eur: m.eur, nad: m.nad ?? null, nadN: m.nadN, nadPos: m.nadPos, aln: m.aln, asim: 0, media: r.media };
  }
  const s = t.summary, ek = st.ekon?.trees?.[t.id];
  return { vloga, id: t.id, slug: t.slug, ime: t.name, h: s.height_m, d: s.crown_spread_m, k: s.crown_projection_area_m2, kKrog: s.crown_projection_area_m2,
    dez: sred(s.eco?.stormwater_retained_m3_per_year), co2: sred(s.eco?.co2_t), o2: sred(s.eco?.o2_per_year_kg), dbh: s.dbh_cm, dbhOc: s.dbh_estimated, raz: { dez: s.eco?.stormwater_retained_m3_per_year, co2: s.eco?.co2_t, o2: s.eco?.o2_per_year_kg, pm10: s.eco?.pm10_g_per_year_lj_range, eur: ek?.services_eur_per_year }, pm10: s.eco?.pm10_g_per_year_lj, pm25: s.eco?.pm25_g_per_year_lj,
    eur: ek ? okroglo(sredina(ek.services_eur_per_year)) : brezVode(s.eco),
    // nadomestitev z mladimi drevesi: strošek, število sadik in koliko jih je treba posaditi (ekonomika.json, vienna_rule)
    nad: ek?.vienna_rule?.cost_eur != null ? naSto(ek.vienna_rule.cost_eur) : null, nadN: ek?.vienna_rule?.saplings, nadPos: ek?.vienna_rule?.planted,
    aln: ek?.investment_value_eur != null ? naSto(ek.investment_value_eur) : null,
    asim: s.crown_asymmetry_m || 0, media: t.compare_media, dbhOcenjen: s.dbh_estimated };
}
// polovična širina drevesa brez praznega roba slike (m)
const polSirine = (x, m) => Math.min(m.origin_px[0] / m.px_per_m, x.d / 2 * 1.15 + x.asim + 0.3);
// mere risbe v metrih okoli vznožja debla (naris) oziroma osi debla (tloris)
function mere(x) {
  const m = x.media[p.pogled], k = m.px_per_m, tesno = x.d / 2 * (p.pogled === 'plan' ? 1.3 : 1.15) + x.asim + 0.3;
  const L = Math.min(m.origin_px[0] / k, tesno), R = Math.min((m.width_px - m.origin_px[0]) / k, tesno);
  // navpično v tlorisu tesneje (polovica širine krošnje + odmik težišča), da oder na telefonu ni po nepotrebnem visok
  const gor = x.d / 2 * 1.08 + x.asim + 0.2;
  if (p.pogled === 'plan') return { L, R, T: Math.min(m.origin_px[1] / k, gor), D: Math.min((m.height_px - m.origin_px[1]) / k, gor), m };
  return { L, R, T: x.h * 1.03, D: Math.min((m.height_px - m.origin_px[1]) / k, 0.5), m };
}

// ---------------------------------------------------------------- oder
function postavi() {
  const oder = $('cmpOder'), E = p.enote;
  if (!oder || !E) return;
  if (matchMedia(OZKO).matches !== p.ozko) { izrisiPrimerjavo(); return; }
  const W = oder.clientWidth;
  if (!W) return;
  const plan = p.pogled === 'plan', M = { a: mere(E.a), b: mere(E.b), c: mere(E.c), d: mere(E.d) };
  const sirina = (v) => (v === 'clovek' ? 0.7 : M[v].L + M[v].R);
  const visina = (vl) => Math.max(...vl.map((v) => (plan ? M[v].T + M[v].D : M[v].T)));
  // merilo S (px na meter): omejeno z višino in s širino. Ozka drevesa dobijo najmanj prostor za napis.
  const resi = (vrsta, minDrevo, najvec, vl) => {
    const w = vrsta.map(sirina), mn = vrsta.map((v) => (v === 'clovek' ? 20 : minDrevo)), reze = (vrsta.length - 1) * REZA;
    let S = najvec / visina(vl);
    for (let i = 0; i < 6; i++) {
      let stalno = 0, prosto = 0;
      w.forEach((wi, j) => { if (wi * S < mn[j]) stalno += mn[j]; else prosto += wi; });
      if (stalno + prosto * S + reze <= W + 0.5 || !prosto) break;
      S = Math.max(0.5, (W - reze - stalno) / prosto);
    }
    return S;
  };
  const z = (v) => (plan && v === 'clovek' ? null : v);
  let vrsta, S, minDrevo, vl;
  if (p.ozko) {
    minDrevo = 96;
    const najvec = Math.min(280, Math.max(200, innerHeight * 0.36));   // nizek oder, da sta oder in pasica nadomestitve hkrati na zaslonu
    // kartici referenčnih dreves imata skupno merilo, da glavno drevo med njima miruje
    const skupina = p.cilj === 'b' ? ['b'] : ['c', 'd'];
    vl = ['a', ...skupina];
    S = Math.min(...skupina.map((v) => resi(['a', z('clovek'), v].filter(Boolean), minDrevo, najvec, vl)));
    vrsta = ['a', z('clovek'), p.cilj].filter(Boolean);
  } else {
    minDrevo = 132;
    vl = ['a', 'b', 'c', 'd'];
    vrsta = ['a', 'b', 'c', z('clovek'), 'd'].filter(Boolean);
    S = resi(vrsta, minDrevo, Math.min(560, Math.max(260, innerHeight * 0.6)), vl);
  }
  p.S = S;
  const H = visina(vl), Dmax = plan ? 0 : Math.max(...vl.map((v) => M[v].D));
  const tla = plan ? ZGORAJ + H * S / 2 : ZGORAJ + H * S;      // talna črta oziroma os tlorisov
  const risbeH = plan ? ZGORAJ + H * S + 4 : tla + Dmax * S;
  const reze = vrsta.map((v) => Math.max(sirina(v) * S, v === 'clovek' ? 20 : minDrevo));
  const skupaj = reze.reduce((a, b) => a + b, 0) + (vrsta.length - 1) * REZA;
  let x = p.ozko ? 0 : Math.max(0, (W - skupaj) / 2), napisH = 0;
  const karta = $('cmpKarta');
  p.pasovi = [];
  vrsta.forEach((v, j) => {
    let sl = reze[j];
    const x0 = x;
    if (p.ozko && j === vrsta.length - 1) sl = Math.max(sl, W - x);       // kartica zasede ves preostali prostor
    if (v === 'clovek') {
      const hh = 1.75 * S, ww = hh * 10 / 28;
      $('cmpClovek').style.cssText = `left:${x0 + sl / 2 - ww / 2}px;top:${tla - hh}px;height:${hh}px;width:${ww}px`;
    } else {
      const k = M[v], m = k.m, f = S / m.px_per_m, ox = x0 + (sl - (k.L + k.R) * S) / 2 + k.L * S;
      const vKarti = p.ozko && v !== 'a';
      if (vKarti) { karta.style.left = `${x0}px`; karta.style.width = `${sl}px`; karta.style.height = `${risbeH}px`; }
      $(`cmpS-${v}`).style.cssText = `left:${ox - m.origin_px[0] * f - (vKarti ? x0 : 0)}px;top:${tla - m.origin_px[1] * f}px;width:${m.width_px * f}px;height:${m.height_px * f}px`;
      const n = $(`cmpN-${v}`);
      n.style.cssText = `left:${x0}px;width:${sl}px;top:${risbeH + 6}px`;
      napisH = Math.max(napisH, n.offsetHeight);
      p.pasovi.push([v, x0, x0 + sl]);
    }
    x += sl + REZA;
  });
  $('cmpClovek').hidden = plan;
  $('cmpRisbe').style.height = `${risbeH}px`;
  $('cmpTla').style.top = `${tla}px`;
  $('cmpTla').hidden = plan;
  oder.style.height = `${Math.ceil(risbeH + 6 + napisH + 8)}px`;
  $('cmpLetev').style.width = `${5 * S}px`;
  $('cmpMerilo').textContent = B.merilo(nf(100 * PX_1_100 / S, 0));
}

const slikaHtml = (x) => {
  const m = x.media[p.pogled], plan = p.pogled === 'plan';
  return `<img id="cmpS-${x.vloga}" class="cmp-kos" alt="${esc(x.ime)}, ${plan ? 'tloris' : 'naris'}" decoding="async" draggable="false" width="${m.width_px}" height="${m.height_px}" src="${esc(new URL(m.file, KOREN).href)}">`;
};
function napisHtml(x) {
  const plan = p.pogled === 'plan', mera = plan ? `Ø ${nf(x.d, 1)} m` : `${nf(x.h, 1)} m`;
  const vsebina = `<b>${esc(x.ime)}</b><span>${mera}</span>${p.ozko ? '' : `<small>${B.cas[x.vloga]}</small>`}`;
  if (x.vloga === 'a' || p.ozko) return `<div id="cmpN-${x.vloga}" class="cmp-napis n-${x.vloga}">${vsebina}</div>`;
  return `<button type="button" id="cmpN-${x.vloga}" class="cmp-napis n-${x.vloga}" data-cmp-cilj="${x.vloga}" aria-pressed="${x.vloga === p.cilj}" title="${B.izbrano}">${vsebina}</button>`;
}
const izbirnikHtml = () => `<select id="cmpIzberi" class="cmp-select" aria-label="${B.izberi}">`
  + st.kat.trees.filter((t) => t.slug !== p.enote.a.slug).map((t) => `<option value="${esc(t.slug)}"${t.slug === p.enote.b.slug ? ' selected' : ''}>${esc(t.name)}</option>`).join('') + '</select>';
function poveziIzbirnik() {
  const s = $('cmpIzberi');
  if (s) s.onchange = (e) => { st.cmp = e.target.value; p.cilj = 'b'; pisiUrl(); izrisiPrimerjavo(); };
}

// ---------------------------------------------------------------- tabela
// telefon: ena vrstica na količino, enota pod imenom, številki in razmerje (kolikokrat je glavno drevo večje). Brez stolpcev in opomb.
// strokovni pogled (Podrobno): gumb ƒ ob vsaki vrstici odpre formulo, vhodne mere primerjanih dreves, vrednosti z razponi in vire
const gumbF = (k, ime) => ` <button type="button" class="gumb pl-f cmp-f samo-stroka" data-cmp-f="${k}" aria-haspopup="dialog" aria-label="${B.fOpis}: ${esc(ime)}">ƒ</button>`;
// podrobnosti parkovnega drevesa (izračun po korakih, postopek, razponi): drevo.json, naloži se šele ob odprtju okna
const podrobnosti = {};
const naloziPodrobnosti = (x) => {
  if (x.model || !x.id) return Promise.resolve();
  if (st.drevo?.id === x.id) { podrobnosti[x.id] = st.drevo; return Promise.resolve(); }
  return (podrobnosti[x.id] ??= fetch(new URL(`./drevesa/${x.id}/drevo.json`, KOREN).href).then((r) => (r.ok ? r.json() : null)).catch(() => null));
};
async function dopolniPodrobnosti(D) {
  await Promise.all(D.map(naloziPodrobnosti));
  for (const x of D) { const dr = podrobnosti[x.id] && (st.drevo?.id === x.id ? st.drevo : await podrobnosti[x.id]);
    if (dr) { x.izr = dr.izracun; x.post = dr.postopek; x.raz = { ...(dr.ranges || {}), ...Object.fromEntries(Object.entries(x.raz || {}).filter(([, v]) => v)) }; } }
}
const stevK = (v) => { const a = Math.abs(v); return nf(v, a < 0.1 ? 3 : a < 1 ? 2 : a < 100 ? 1 : 0); };
function dodatekOkna(k, D, enota) {
  // imena skript v besedilih zamenja opis s povezavo na razlago na dnu okna (B.fSkripte)
  const esc0 = esc, rabljene = new Set();
  const escS = (t) => B.fSkripte.reduce((b, S) => b.replace(S.vzorec, () => { rabljene.add(S.id); return `<a href="#cmpSkripta-${S.id}" class="cmp-skripta-pov" data-cmp-skripta="${S.id}">${S.ime}</a>`; }), esc0(t));
  const kljuci = k === 'pm10' ? ['pm10', 'pm25'] : [k], sl = (u) => esc(new URL(`./${u}`, KOREN).href);
  const izr = D.map((x) => {
    const deli = kljuci.map((kk) => { const z = x.izr?.[kk]; if (!z?.koraki?.length) return '';
      const kt = z.kontrola, od = kt?.odstopanje_pct;
      return `${kljuci.length > 1 ? `<p class="cmp-izr-kljuc">${kk === 'pm25' ? 'PM2,5' : 'PM10'}</p>` : ''}<ol>${z.koraki.map((t) => `<li>${escS(t)}</li>`).join('')}</ol>`
        + (kt ? `<p><span class="cmp-izr-ozn">${B.fKontrola}</span> ${escS(kt.metoda)}: <b>${stevK(kt.vrednost)} ${enota}</b>${od != null ? `, ${B.fOdstopanje} ${od > 0 ? '+' : od < 0 ? '−' : ''}${nf(Math.abs(od), 0)} %` : ''}${od != null && Math.abs(od) > 30 ? ` <span class="cmp-izr-opozorilo">${B.fVelikoOdstopanje}</span>` : ''}</p>` : '')
        + (z.obcutljivost ? `<p><span class="cmp-izr-ozn">${B.fObcutljivost}</span> ${esc(z.obcutljivost)}</p>` : ''); }).join('');
    return deli ? `<h4>${esc(x.ime)}</h4>${deli}` : '';
  }).join('');
  const slika = (kr, razred = '') => `<figure class="${razred}"><img loading="lazy" decoding="async" src="${sl(kr.slika)}" alt="${esc(kr.naslov)}"><figcaption><b>${esc(kr.naslov)}</b>${escS(kr.opis)}</figcaption></figure>`;
  const post = D.map((x) => { const P = x.post; if (!P?.koraki?.length) return '';
    const iz = P.izvor || {}, vrsta = (n, t) => (t?.length ? `<p><span class="cmp-izr-ozn">${n}</span> ${escS(t.join(', '))}</p>` : '');
    return `<h4>${esc(x.ime)}</h4><div class="cmp-koraki">${P.koraki.map((kr, i) => slika({ ...kr, naslov: `${i + 1}. ${kr.naslov}` })).join('')}</div>`
      + (P.zavrnjena_skica ? `<div class="cmp-koraki">${slika(P.zavrnjena_skica, 'zavrnjena')}</div>` : '')
      + (P.stevilke?.length ? `<table class="cmp-stevilke"><tbody>${P.stevilke.map(([n, v]) => `<tr><th scope="row">${esc(n)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : '')
      + (P.predpostavke?.length ? `<ul>${P.predpostavke.map((t) => `<li>${escS(t)}</li>`).join('')}</ul>` : '')
      + vrsta(B.fIzmerjeno, iz.izmerjeno) + vrsta(B.fLiteratura, iz.literatura) + vrsta(B.fIzModela, iz.model)
      + (P.skripta ? `<p class="cmp-izr-drobno">${escS(P.skripta).replace(/ \+ /g, ', ')}${P.razlicica ? `, ${esc(P.razlicica)}` : ''}${P.posodobljeno ? `, ${esc(P.posodobljeno.split('-').reverse().map(Number).join('. '))}` : ''}</p>` : '');
  }).join('');
  return (izr ? `<details class="cmp-vec"><summary>${B.fIzracun}</summary>${izr}</details>` : '') + (post ? `<details class="cmp-vec"><summary>${B.fPostopek}</summary>${post}</details>` : '')
    + B.fSkripte.filter((S) => rabljene.has(S.id)).map((S) => `<details class="cmp-vec cmp-skripta" id="cmpSkripta-${S.id}"><summary>${S.naslov}</summary>${S.html}</details>`).join('');
}
async function oknoPrimerjave(k, gumb) {
  const E = p.enote, D = (p.ozko ? ['a', p.cilj] : ['a', 'b', 'c', 'd']).map((v) => E[v]), [, ime, enota, dec] = B.vrstice.find((v) => v[0] === k), F = B.formule[k];
  await dopolniPodrobnosti(D);
  const viri = (F.viri || []).map((id) => st.drevo?.eco?.sources?.find((x) => x.id === id)).filter(Boolean)
    .map((x) => `<a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.text.replace(/\s+/g, ' '))}</a>`).join('<br>') + (F.viriHtml || '');
  const vhod = (x) => `<b>${esc(x.ime)}</b>: ${x.dbh ? `${B.fPremer} ${nf(x.dbh, 1)} cm${x.dbhOc ? ` (${B.fOcena})` : ''}, ` : ''}${B.fKrosnja} ${nf(x.k, 1)} m², ${B.fVisina} ${nf(x.h, 1)} m${x.model ? ` · ${B.fModel}` : ''}`;
  const vred = (x) => { const v = x[k], rz = x.raz?.[k];
    return `<b>${esc(x.ime)}</b>: ${v == null ? B.brez : `${stev(v, dec)} ${enota}`}${rz ? ` (${B.fRazpon} ${rz[1] < 1 ? stevK(rz[0]) : nf(rz[0], rz[1] < 10 ? 1 : 0)} ${B.fDo} ${rz[1] < 1 ? stevK(rz[1]) : nf(rz[1], rz[1] < 10 ? 1 : 0)})` : x.model && v != null ? ` (${B.fBrezRazpona})` : ''}`
      + (k === 'nad' && x.nadN ? `, ${B.nadSadik(x.nadN)}${x.nadPos > x.nadN ? `, ${B.fPosajenih(x.nadPos)}` : ''}` : ''); };
  const kl = k === 'k' ? 'kKrog' : k, A = D[0];
  let razRazm = false;
  const razm = D.slice(1).filter((x) => A[kl] && x[kl]).map((x) => { const ra = A.raz?.[k], rx = x.raz?.[k], vec = A[kl] >= x[kl];
    const rr = ra && rx && rx[0] > 0 && ra[0] > 0 ? (vec ? [ra[0] / rx[1], ra[1] / rx[0]] : [rx[0] / ra[1], rx[1] / ra[0]]) : null; if (rr) razRazm = true;
    return `${esc(A.ime)} : ${esc(x.ime)} = ${vec ? `${krat(A[kl] / x[kl])} : 1` : `1 : ${krat(x[kl] / A[kl])}`}${rr ? ` (${B.fRazpon} ${krat(rr[0])} ${B.fDo} ${krat(rr[1])})` : ''}`; }).join('<br>');
  const V = [[B.fKaj, F.kaj], [B.fFormula, F.formula], [B.fVhod, D.map(vhod).join('<br>')], [B.fVrednosti, D.map(vred).join('<br>')],
    ...(razm ? [[B.fRazmerje, razm + (razRazm ? `<br><span class="cmp-izr-ozn">${B.fRazmerjeOpomba}</span>` : '')]] : []), ...(D.some((x) => x.model) ? [[B.fModelIme, B.fModelOpis]] : []), ...(viri ? [[B.fViri, viri]] : [])];
  odpriOkno(`<div class="okno-glava"><h3 id="oknoMereNaslov">${esc(ime)}</h3><button type="button" class="gumb" data-zapri>${B.fZapri}</button></div><dl>${V.map(([n, x]) => `<dt>${n}</dt><dd>${x}</dd>`).join('')}</dl>${dodatekOkna(k, D, enota)}`, gumb);
  for (const pov of $('oknoMere').querySelectorAll('[data-cmp-skripta]')) pov.onclick = (e) => { e.preventDefault(); const r = $(`cmpSkripta-${pov.dataset.cmpSkripta}`); r.open = true; r.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
}
// kazalnik natančnosti (samo Podrobno): tri črtice po polovični širini razpona glede na vrednost; višina in krošnja parkovnih dreves sta izmerjeni
const polSirina = (x, k) => { const r = x.raz?.[k], v = x[k]; return r && v ? (r[1] - r[0]) / 2 / v : null; };
function nat(x, k) {
  const izm = !x.model && (k === 'h' || k === 'k'), q = polSirina(x, k);
  if (!izm && q == null) return '';
  const n = izm || q <= 0.10 ? 3 : q <= 0.30 ? 2 : 1, opis = izm ? B.natIzmerjeno : B.natRazpon(nf(q * 100, 0));
  return `<span class="cmp-nat n${n} samo-stroka" role="img" aria-label="${opis}" title="${opis}"><i></i><i></i><i></i></span>`;
}
const podTabelo = () => `<div class="cmp-orodja"><p class="cmp-nat-legenda samo-stroka"><span class="cmp-nat n3" aria-hidden="true"><i></i><i></i><i></i></span>${B.natL3}<span class="cmp-nat n2" aria-hidden="true"><i></i><i></i><i></i></span>${B.natL2}<span class="cmp-nat n1" aria-hidden="true"><i></i><i></i><i></i></span>${B.natL1}</p><span class="cmp-gumbi"><button type="button" class="gumb" id="cmpPdf">${B.pdfGumb}</button><button type="button" class="gumb samo-stroka" id="cmpCsv">${B.csvGumb}</button></span></div>`;
// izvoz primerjave v CSV (podpičje, decimalna vejica, UTF-8 z BOM za Excel): vsa štiri drevesa, vrednosti, razponi, razmerja in viri
async function izvoziCsv() {
  const E = p.enote, D = ['a', 'b', 'c', 'd'].map((v) => E[v]).filter(Boolean);
  await dopolniPodrobnosti(D);
  const st0 = (v) => (v == null || !Number.isFinite(Number(v)) ? '' : String(Math.round(Number(v) * 1e4) / 1e4).replace('.', ',')), q = (t) => `"${String(t ?? '').replace(/"/g, '""').replace(/\s+/g, ' ').trim()}"`;
  const glava = [B.csv.kolicina, B.csv.enota, B.csv.vrsta, ...D.flatMap((x) => [x.ime, `${x.ime} ${B.csv.min}`, `${x.ime} ${B.csv.max}`]), ...D.slice(1).map((x) => `${B.csv.razmerje} ${D[0].ime} : ${x.ime}`), B.csv.formula, B.csv.viri];
  const vrste = B.vrstice.map(([k, ime, enota]) => { const F = B.formule[k], kl = k === 'k' ? 'kKrog' : k, A = D[0];
    const viri = (F.viri || []).map((id) => st.drevo?.eco?.sources?.find((x) => x.id === id)).filter(Boolean).map((x) => `${x.text.replace(/\s+/g, ' ')} ${x.url || ''}`).join(' | ') || String(F.viriHtml || '').replace(/<[^>]+>/g, ' ');
    return [q(ime), q(enota), q(B.csv.vrste[k] || ''), ...D.flatMap((x) => { const r = x.raz?.[k]; return [st0(x[k]), st0(r?.[0]), st0(r?.[1])]; }),
      ...D.slice(1).map((x) => (A[kl] && x[kl] ? st0(A[kl] / x[kl]) : '')), q(F.formula), q(viri)].join(';'); });
  const opomba = [q(B.csv.opomba), q(`${B.csv.datum} ${new Date().toISOString().slice(0, 10)}`)].join(';');
  const blob = new Blob(['\ufeff' + [glava.map(q).join(';'), ...vrste, '', opomba].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `primerjava-${D[0].slug}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// presoja poseka in nadomestitve na eni strani A4: list se sestavi v skritem elementu, PDF naredi tiskanje brskalnika (brez knjižnic)
async function izvoziPresojo() {
  const E = p.enote, A = E.a, C = E.c, Dd = E.d, T = B.tisk, dr = st.drevo, m = dr?.metrics || {};
  await dopolniPodrobnosti([A]);
  const raz = (k, dec = 0) => { const r = A.raz?.[k]; return r ? ` <small>(${nf(r[0], dec)} ${B.fDo} ${nf(r[1], dec)})</small>` : ''; };
  const koliko = (X, kl) => (A[kl] && X?.[kl] ? nf(zaokrozi(Math.max(1, Math.round(A[kl] / X[kl])))) : T.brez);
  const vr = (n, v) => (v == null || v === '' ? '' : `<tr><th scope="row">${n}</th><td>${v}</td></tr>`);
  const slika = A.media?.elevation?.file ? `<img src="${esc(new URL(A.media.elevation.file, KOREN).href)}" alt="">` : '';
  const merila = [['krosnja', 'kKrog'], ['kisik', 'o2'], ['prah', 'pm25'], ['co2', 'co2']];
  const danes = new Date(), datum = `${danes.getDate()}. ${danes.getMonth() + 1}. ${danes.getFullYear()}`;
  let list = $('tiskPresoja');
  if (!list) { list = document.createElement('div'); list.id = 'tiskPresoja'; document.body.append(list); }
  list.innerHTML = `<header><p class="tp-vrsta">${T.naslov}</p><h1>${esc(A.ime)}${dr?.taxon?.scientificName ? ` <i>${esc(dr.taxon.scientificName)}</i>` : ''}</h1><p class="tp-pod">${T.pod(esc(dr?.id || ''), datum)}</p></header>`
    + `<div class="tp-zgoraj"><figure>${slika}<figcaption>${T.risba}</figcaption></figure><div>`
    + `<h2>${T.mere}</h2><table>${vr(T.visina, `${nf(A.h, 1)} m`)}${vr(T.sirina, `${nf(A.d, 1)} m`)}${vr(T.projekcija, `${nf(A.k, 0)} m²`)}${vr(T.premer, A.dbh ? `${nf(A.dbh, 0)} cm${A.dbhOc ? ` (${B.fOcena})` : ''}` : '')}${vr(T.prostornina, m.crown_volume_m3?.value ? `${nf(Math.round(m.crown_volume_m3.value / 100) * 100)} m³` : '')}</table>`
    + `<h2>${T.daje}</h2><table>${vr(T.o2, `${nf(A.o2, 0)} kg${raz('o2')}`)}${vr(T.prah, A.pm10 ? `${nf(Number(A.pm10.toPrecision(2)))} g${raz('pm10')}` : '')}${vr(T.dez, `${nf(A.dez, 0)} m³${raz('dez')}`)}${vr(T.eur, `${nf(A.eur, 0)} €${raz('eur')}`)}${vr(T.co2, `${nf(A.co2, 1)} t${raz('co2', 0)}`)}</table></div></div>`
    + `<h2>${T.koliko}</h2><table class="tp-koliko"><thead><tr><th scope="col">${T.poMerilu}</th><th scope="col">${esc(C.ime)}<small>${T.cOpis(nf(C.h, 0))}</small></th><th scope="col">${esc(Dd.ime)}<small>${T.dOpis(nf(Dd.h, 1))}</small></th></tr></thead><tbody>`
    + merila.map(([k, kl]) => `<tr><th scope="row">${T.merila[k]}</th><td>${koliko(C, kl)}</td><td>${koliko(Dd, kl)}</td></tr>`).join('') + '</tbody></table>'
    + `<p class="tp-opomba">${T.kolikoOpomba}</p>`
    + `<h2>${T.nadomestitev}</h2><table>${vr(T.nadN, A.nadN ? B.nadSadik(A.nadN) : '')}${vr(T.nadPos, A.nadPos > A.nadN ? T.posajenih(A.nadPos) : '')}${vr(T.nadEur, A.nad != null ? `${T.okoli} ${nf(A.nad)} €` : '')}${vr(T.vrednost, A.aln != null ? `${T.okoli} ${nf(A.aln)} €` : '')}</table>`
    + `<p class="tp-opomba">${T.nadOpomba}</p><footer><p>${T.okvir}</p><p>${T.viri}</p></footer>`;
  const img = list.querySelector('img');
  if (img && !img.complete) await new Promise((k) => { img.onload = img.onerror = k; });
  document.body.classList.add('tisk-presoja');
  const konec = () => { document.body.classList.remove('tisk-presoja'); removeEventListener('afterprint', konec); };
  addEventListener('afterprint', konec);
  window.print();
}
const poveziF = () => { const c = $('cmpCsv'); if (c) c.onclick = (e) => { e.stopPropagation(); izvoziCsv(); };
  const t = $('cmpPdf'); if (t) t.onclick = (e) => { e.stopPropagation(); izvoziPresojo(); }; for (const g of $('cmpTabelaBox').querySelectorAll('[data-cmp-f]')) g.onclick = (e) => { e.stopPropagation(); oknoPrimerjave(g.dataset.cmpF, g); }; };
function izrisiTabeloOzko() {
  const E = p.enote, A = E.a, X = E[p.cilj];
  const razmerje = (a, x) => {
    if (!a || !x) return '';
    const q = a / x;
    if (q >= 1) return `${q >= 10 ? nf(zaokrozi(Math.round(q))) : nf(q, 1).replace(',0', '')}×`;
    return `1/${nf(Math.round(1 / q))}`;
  };
  const telo = B.vrstice.map(([k, ime, enota, dec]) => {
    const a = A[k], x = X[k], kl = k === 'k' ? 'kKrog' : k, st1 = (v, x) => (v == null ? `<td class="cmp-brez">${B.brezKratko}</td>` : `<td><b>${stev(v, dec)}</b>${nat(x, k)}</td>`);
    const dod = (k === 'nad' && A.nadN ? B.nadSadik(A.nadN, A.nadPos) : '') || (k === 'aln' && X.vloga === 'd' ? `${esc(X.ime)}: ${B.sajenje}` : '') || (k === 'co2' && x != null && x < 0.1 ? `${esc(X.ime)}: ${nf(x * 1000, 0)} kg` : '');
    return `<tr${dod ? ' class="z-dodatkom"' : ''}><th scope="row">${ime}<small>${B.enoteKratko[k] || enota}</small>${gumbF(k, ime)}</th>${st1(a, A)}${st1(x, X)}<td class="cmp-krat">${razmerje(A[kl], X[kl])}</td></tr>`
      + (dod ? `<tr class="cmp-dodatek"><td colspan="4">${dod}</td></tr>` : '');
  }).join('');
  $('cmpTabelaBox').innerHTML = `<table class="cmp-tabela ozka"><thead><tr><th scope="col"><span class="samo-bralnik">${B.kolicina}</span></th><th scope="col" class="s-a">${esc(A.ime)}</th><th scope="col" class="s-${X.vloga}">${esc(X.ime)}</th><th scope="col"><span class="samo-bralnik">${B.razmerje}</span></th></tr></thead><tbody>${telo}</tbody></table>${podTabelo()}`;
  poveziF();
}
function izrisiTabelo() {
  if (p.ozko) { izrisiTabeloOzko(); return; }
  const E = p.enote, stolpci = p.ozko ? ['a', p.cilj] : ['a', 'b', 'c', 'd'];
  const izb = (v) => (v !== 'a' && v === p.cilj && !p.ozko ? ' izb' : ''), cilj = (v) => (v !== 'a' && !p.ozko ? ` data-cmp-cilj="${v}"` : '');
  const glava = (v) => {
    let t = esc(E[v].ime);
    if (!p.ozko && v === 'b') t = izbirnikHtml();
    else if (!p.ozko && v !== 'a') t = `<button type="button" class="cmp-glava-gumb" aria-pressed="${v === p.cilj}">${t}</button>`;
    return `<th scope="col" class="s-${v}${izb(v)}"${cilj(v)}>${t}</th>`;
  };
  const telo = B.vrstice.map(([k, ime, enota, dec]) => {
    const vr = stolpci.map((v) => E[v][k]), naj = Math.max(...vr.map((v) => v || 0)) || 1;
    return `<tr><th scope="row">${ime}${gumbF(k, ime)}</th>${stolpci.map((v, j) => {
      const val = vr[j];
      if (val == null) return `<td class="cmp-brez s-${v}${izb(v)}"${cilj(v)}>${B.brez}</td>`;
      const dodatek = (k === 'co2' && val < 0.1 ? ` <span class="cmp-oz">${B.ozKg(nf(val * 1000, 0))}</span>` : '')
        + (v === 'd' && k === 'aln' ? ` <span class="cmp-oz">${B.sajenje}</span>` : '')
        + (k === 'nad' && E[v].nadN ? ` <span class="cmp-oz">${B.nadSadik(E[v].nadN, E[v].nadPos)}</span>` : '');
      return `<td class="s-${v}${izb(v)}"${cilj(v)}><b>${stev(val, dec)}</b> ${enota}${nat(E[v], k)}${dodatek}<span class="cmp-stolpec ${v}" aria-hidden="true"><i style="width:${Math.max(2, Math.round(val / naj * 100))}%"></i></span></td>`;
    }).join('')}</tr>`;
  }).join('');
  const box = $('cmpTabelaBox');
  box.innerHTML = `<table class="cmp-tabela${p.ozko ? '' : ' stiri'}"><thead><tr><th scope="col"><span class="samo-bralnik">${B.kolicina}</span></th>${stolpci.map(glava).join('')}</tr></thead><tbody>${telo}</tbody></table>${podTabelo()}`;
  poveziF();
  if (!p.ozko) {
    poveziIzbirnik();
    box.querySelector('table').onclick = (e) => {
      if (e.target.closest('select')) return;
      const c = e.target.closest('[data-cmp-cilj]');
      if (c) nastaviCilj(c.dataset.cmpCilj);
    };
  }
}

// ---------------------------------------------------------------- pasica nadomestitve
const obl = (x) => B.oblike[x.slug] || { im: x.ime.toLowerCase(), toz: Array(4).fill(`× ${x.ime}`), daj: Array(3).fill(`× ${x.ime}`) };
const tozilnik = (x, n) => { const s = n % 100; return obl(x).toz[s === 1 ? 0 : s === 2 ? 1 : s === 3 || s === 4 ? 2 : 3]; };
// samostojen izpis ob števcu: pri 1 imenovalnik (1 sadika lipe), sicer oblika za štetje (2 sadiki, 3 sadike, 175 sadik)
const stetje = (x, n) => (n % 100 === 1 ? obl(x).im : tozilnik(x, n));
const dajalnik = (x, n) => { const s = n % 100; return obl(x).daj[s === 1 ? 0 : s === 2 ? 1 : 2]; };

// velika števila so groba ocena: nad 250 na desetice, nad 1000 na 500 (enako v povedi pasice in v tabeli)
const zaokrozi = (N) => (N > 250 ? (N >= 1000 ? Math.round(N / 500) * 500 : Math.round(N / 10) * 10) : N);
const krat = (r) => (r < 10 ? nf(r, 1).replace(',0', '') : nf(Math.round(r)));
function nastavitev() {
  const E = p.enote, A = E.a, X = E[p.cilj], kl = { krosnja: 'kKrog', kisik: 'o2', prah: 'pm25', co2: 'co2' }[p.merilo];
  const va = A[kl], vx = X[kl];
  if (!va || !vx) return null;
  const naprej = va >= vx, velik = naprej ? A : X, enota = naprej ? X : A, plan = p.pogled === 'plan';
  let N = Math.max(1, Math.round(naprej ? va / vx : vx / va));
  N = zaokrozi(N);
  const M = B.merila[p.merilo];
  const poved = naprej ? B.povedNaprej(M.za, obl(A).im, nf(N), tozilnik(X, N)) : B.povedNazaj(obl(X).im, M.po, nf(N), dajalnik(A, N));
  let n = N, nacin = plan ? 'krog' : 'gaj', dopis = plan ? B.dopisObris(B.rodilnik[velik.slug] || `drevesa ${obl(velik).im}`, nf(velik.k, 0)) : '';
  if (N > 250) {   // tisočih elementov ne rišemo: ena polna krošnja ali blok 100 dreves, števec teče do N
    const nK = Math.round(velik.kKrog / enota.kKrog);
    if (plan && nK >= 1 && nK <= 250) { n = nK; dopis = B.dopisKrosnja(krat(N / nK), `${nf(nK)} ${stetje(enota, nK)}`); }
    else { nacin = 'gaj'; n = 100; dopis = B.dopisBlok(krat(N / 100)); }
  }
  return { N, n, nacin, velik, enota, poved, dopis, trajanje: N > 250 ? 1200 : 1500 };
}

const an = { raf: 0, videl: false, io: null, cfg: null, sprite: null, velika: null, kljuc: '' };
const ublazi = (u) => 1 - (1 - u) ** 3;                    // ease-out
const SAJENJE = 0.86, RAST = 0.14;                          // delež časa za zaporedje sajenja in za rast zadnjega drevesa
const casSajenja = (i, n) => (n < 2 ? 0 : SAJENJE * (1 - (1 - i / (n - 1)) ** (1 / 3)));   // obrat ease-out: kdaj se posadi i-to drevo

// drevesce za gaj: izrez risbe (naris) v barvi črnila, okrepljen, da se vidi tudi pri nekaj pikah višine
function drevesce(x, visPx, dpr) {
  const im = $(`cmpS-${x.vloga}`), m = x.media.elevation;
  if (!im || !im.complete || !im.naturalWidth || p.pogled !== 'elevation') return null;
  const f = im.naturalWidth / m.width_px, k = m.px_per_m * f, pol = polSirine(x, m), vrh = x.h * 1.03;
  const ch = Math.max(8, Math.round(visPx * dpr)), cw = Math.max(4, Math.round(ch * 2 * pol / vrh));
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch);
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, m.origin_px[0] * f - pol * k, m.origin_px[1] * f - vrh * k, 2 * pol * k, vrh * k, 0, 0, cw, ch);
  try {
    const d = g.getImageData(0, 0, cw, ch), q = d.data, moc = ch > 140 ? 1.5 : ch > 60 ? 2.4 : 3.6;
    for (let i = 0; i < q.length; i += 4) {
      const tema = 255 - (q[i] * 0.3 + q[i + 1] * 0.59 + q[i + 2] * 0.11);
      q[i] = 30; q[i + 1] = 77; q[i + 2] = 59; q[i + 3] = Math.min(255, tema * moc);
    }
    g.putImageData(d, 0, 0);
  } catch { return null; }
  return c;
}
// krošnja za polnjenje v tlorisu: izrez prave tlorisne risbe, bel papir postane prosojen. pxNaM: merilo izrisa.
function krosnjica(x, pxNaM, dpr) {
  const im = $(`cmpS-${x.vloga}`), m = x.media.plan;
  if (!im || !im.complete || !im.naturalWidth || p.pogled !== 'plan') return null;
  const f = im.naturalWidth / m.width_px, k = m.px_per_m * f, pol = Math.min(m.origin_px[0] / m.px_per_m, m.origin_px[1] / m.px_per_m, x.d / 2 * 1.3 + x.asim + 0.3);
  const v = Math.max(6, Math.min(1024, Math.round(2 * pol * pxNaM * dpr)));
  const c = document.createElement('canvas');
  c.width = v; c.height = v;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, v, v);
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, m.origin_px[0] * f - pol * k, m.origin_px[1] * f - pol * k, 2 * pol * k, 2 * pol * k, 0, 0, v, v);
  try {
    const d = g.getImageData(0, 0, v, v), q = d.data, majhna = v < 40 * dpr;
    let sx = 0, sy = 0, sa = 0;
    for (let i = 0; i < q.length; i += 4) {
      const a = Math.min(255, (255 - Math.min(q[i], q[i + 1], q[i + 2])) * 5);
      // majhne krošnje so temnejše, da se na beli podlagi vidijo
      if (majhna) { q[i] *= 0.8; q[i + 1] *= 0.86; q[i + 2] *= 0.78; }
      q[i + 3] = a;
      if (a > 40) { const j = i / 4; sx += j % v; sy += (j / v) | 0; sa++; }
    }
    g.putImageData(d, 0, 0);
    // težišče krošnje v deležu izreza (0,5 = sredina): risba se v krog postavi s težiščem, ne z deblom
    return { c, pol, tx: sa ? sx / sa / v : 0.5, ty: sa ? sy / sa / v : 0.5 };
  } catch { return null; }
}
function gaj(n, W, H, razm) {
  // 1 do 5 globinskih vrst: vsaka zadnja vrsta je višje, manjša in svetlejša (0,85 → 0,30), vrste so zamaknjene za pol koraka
  const R = n < 4 ? 1 : n < 9 ? 2 : n < 60 ? 3 : n < 150 ? 4 : 5, c = Math.ceil(n / R), F = 0.8, DY = 0.3, M = 0.85;
  const zamik = R > 1 ? 0.5 : 0;
  const sh = Math.min((H - 16) / (DY * (R - 1) + M ** (R - 1)), (W - 16) / (F * (c - 1 + zamik) + 1) / razm, 170), sw = sh * razm, korak = sw * F;
  const polna = (c - 1 + zamik) * korak, drevesa = [];
  let i = 0;
  for (let r = 0; r < R && i < n; r++) {
    const kos = Math.min(c, n - i);
    const x0 = kos === c ? (W - polna) / 2 + (r % 2 ? korak * zamik : 0) : W / 2 - (kos - 1) * korak / 2;
    for (let j = 0; j < kos; j++, i++) drevesa.push({ i, x: x0 + j * korak, y: H - 8 - r * sh * DY, s: M ** r, a: R === 1 ? 0.85 : 0.85 - 0.55 * r / (R - 1) });
  }
  return { drevesa, sh, sw };
}

function risi(u) {
  const pl = $('cmpPlatno'), cfg = an.cfg;
  if (!pl || !cfg) return;
  const W = pl.clientWidth, H = pl.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (!W || !H) return;
  if (pl.width !== Math.round(W * dpr) || pl.height !== Math.round(H * dpr)) { pl.width = Math.round(W * dpr); pl.height = Math.round(H * dpr); an.kljuc = ''; }
  const g = pl.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const n = cfg.n, rast = (i) => Math.max(0, Math.min(1, (u - casSajenja(i, n)) / RAST));
  if (cfg.nacin === 'krog') {
    // tloris: krošnje enote po Fermatovi spirali napolnijo obris krošnje večjega drevesa. Polmer enote R/√n je pri merilu krošnje pravo razmerje površin.
    const R = Math.min(W, H) / 2 - 8, r = R / Math.sqrt(n), cx = W / 2, cy = H / 2;
    const E = cfg.enota, V = cfg.velik, mE = r / Math.sqrt(E.kKrog / Math.PI), mV = R / Math.sqrt(V.kKrog / Math.PI);   // px na meter za enoto in za veliko krošnjo
    const kljuc = `k|${E.vloga}|${E.slug}|${V.slug}|${Math.round(R)}|${n}|${dpr}`;
    if (an.kljuc !== kljuc || !an.sprite || !an.velika) { an.sprite = krosnjica(E, mE, dpr); an.velika = krosnjica(V, mV, dpr); an.kljuc = an.sprite && an.velika ? kljuc : ''; }
    // podlaga: bled pravi tloris velike krošnje
    if (an.velika) { const v = 2 * an.velika.pol * mV; g.globalAlpha = 0.28; g.drawImage(an.velika.c, cx - v * an.velika.tx, cy - v * an.velika.ty, v, v); g.globalAlpha = 1; }
    const drobno = r < 12;   // drobne krošnje dobijo podlago in debelejšo obrobo
    g.fillStyle = 'rgba(126,160,98,.38)'; g.strokeStyle = drobno ? 'rgba(30,77,59,.9)' : 'rgba(30,77,59,.55)'; g.lineWidth = drobno ? 1.3 : 1;
    for (let i = 0; i < n; i++) {
      const t = rast(i);
      if (t <= 0) break;
      const ro = (R - r) * Math.sqrt((i + 0.5) / n), kot = i * 2.399963, x = cx + ro * Math.cos(kot), y = cy + ro * Math.sin(kot), e = ublazi(t);
      if (drobno || !an.sprite) { g.beginPath(); g.arc(x, y, r * e, 0, 6.2832); g.fill(); }
      if (an.sprite) { const v = 2 * an.sprite.pol * mE * e; g.drawImage(an.sprite.c, x - v * an.sprite.tx, y - v * an.sprite.ty, v, v); }
      g.beginPath(); g.arc(x, y, r * e * (drobno ? 0.96 : 1), 0, 6.2832); g.stroke();
    }
    g.setLineDash([5, 4]); g.strokeStyle = '#1E4D3B'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.stroke(); g.setLineDash([]);
  } else {
    // naris: zamaknjeni gaj, zadnje vrste so svetlejše
    const x = cfg.enota, G = gaj(n, W, H, 2 * polSirine(x, x.media.elevation) / (x.h * 1.03)), kljuc = `${x.vloga}|${x.slug}|${Math.round(G.sh)}|${dpr}`;
    if (an.kljuc !== kljuc || !an.sprite) { an.sprite = drevesce(x, G.sh, dpr); an.kljuc = an.sprite ? kljuc : ''; }
    g.strokeStyle = 'rgba(125,82,45,.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(8, H - 7.5); g.lineTo(W - 8, H - 7.5); g.stroke();
    for (let k = G.drevesa.length - 1; k >= 0; k--) {
      const d = G.drevesa[k], t = rast(d.i);
      if (t <= 0) continue;
      const e = ublazi(t), w = G.sw * d.s * e, h = G.sh * d.s * e;
      g.globalAlpha = d.a * Math.min(1, t * 2);
      if (an.sprite) g.drawImage(an.sprite, d.x - w / 2, d.y - h, w, h);
      else {   // risba še ni naložena: preprosto drevesce
        g.fillStyle = '#1E4D3B';
        g.fillRect(d.x - Math.max(0.5, w * 0.03), d.y - h * 0.5, Math.max(1, w * 0.06), h * 0.5);
        g.beginPath(); g.ellipse(d.x, d.y - h * 0.68, w * 0.36, h * 0.32, 0, 0, 6.2832); g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  const s = $('cmpStevec'), zdaj = u >= 1 ? cfg.N : Math.max(1, Math.round(1 + (cfg.N - 1) * ublazi(Math.min(1, u / SAJENJE))));
  if (s) { s.textContent = (cfg.N > 250 ? '≈ ' : '') + nf(zdaj); $('cmpStevecIme').textContent = stetje(cfg.enota, zdaj); }   // »175 sadik lipe«, »1 sadika lipe«
}
function ustavi() { cancelAnimationFrame(an.raf); an.raf = 0; }
function zazeni() {
  ustavi();
  if (!an.cfg) return;
  if (mirno()) { risi(1); return; }
  let zacetek = 0;
  const korak = (t) => {
    if (!zacetek) zacetek = t;
    const u = Math.min(1, (t - zacetek) / an.cfg.trajanje);
    risi(u);
    an.raf = u < 1 ? requestAnimationFrame(korak) : 0;
  };
  an.raf = requestAnimationFrame(korak);
}
// merilo Kisik: koliko časa en človek diha s kisikom, ki ga drevo sprosti v enem letu. Trak ima 12 mesecev.
const KISIK_DAN_KG = 0.84;   // poraba kisika enega človeka na dan (NASA 2023), enako kot ENOTE.kisik_clovek_kg = 307 kg na leto
function dihanje(x) {
  const dni = x.o2 / KISIK_DAN_KG, delez = Math.min(1, dni / 365);
  const cas = dni >= 365 ? B.dihLjudi(nf(dni / 365, 1)) : dni >= 45 ? B.dihMesecev(Math.round(dni / 30.4)) : B.dihDni(Math.max(1, Math.round(dni)));
  const trak = Array.from({ length: 12 }, (_, i) => { const d = Math.max(0, Math.min(1, delez * 12 - i)); return `<i style="--d:${(d * 100).toFixed(0)}%"></i>`; }).join('');
  return `<div class="cmp-dih-vrsta s-${x.vloga}"><span class="cmp-dih-ime">${esc(x.ime)}</span><span class="cmp-dih-trak" aria-hidden="true">${trak}</span><span class="cmp-dih-cas">${cas}</span></div>`;
}
// merilo Prah: na koliko kilometrih vožnje avto spusti toliko drobnih delcev PM2,5, kot jih drevo ujame v enem letu
const AVTO_PM25_G_KM = 0.0157;   // enako kot ENOTE.avto_pm25_g_na_km
const AVTO = '<svg class="cmp-avto" viewBox="0 0 24 12" aria-hidden="true"><path d="M2 8V6l3-1 2-3h7l3 3 4 1v3h-2a2 2 0 0 0-4 0H8a2 2 0 0 0-4 0z"/><circle cx="6" cy="9" r="1.6"/><circle cx="17" cy="9" r="1.6"/></svg>';
function voznja(x, najvec) {
  const km = x.pm25 / AVTO_PM25_G_KM, d = Math.max(1.5, km / najvec * 100);
  return `<div class="cmp-dih-vrsta s-${x.vloga}"><span class="cmp-dih-ime">${esc(x.ime)}</span><span class="cmp-dih-cesta" aria-hidden="true"><i style="width:${d.toFixed(1)}%"></i></span><span class="cmp-dih-cas">${nf(okroglo(km))} km</span></div>`;
}
function izrisiDihanje() {
  const el = $('cmpDih'), E = p.enote, A = E.a, X = E[p.cilj];
  const kisik = p.merilo === 'kisik' && A.o2 && X.o2, prah = p.merilo === 'prah' && A.pm25 && X.pm25;
  el.hidden = !(kisik || prah);
  el.innerHTML = kisik ? `<p class="cmp-dih-naslov">${CLOVEK}${B.dihNaslov}</p>${dihanje(A)}${dihanje(X)}`
    : prah ? `<p class="cmp-dih-naslov">${AVTO}${B.prahNaslov}</p>${voznja(A, Math.max(A.pm25, X.pm25) / AVTO_PM25_G_KM)}${voznja(X, Math.max(A.pm25, X.pm25) / AVTO_PM25_G_KM)}<p class="cmp-dih-naslov">${B.prahZdravje}</p>` : '';
}
function osveziPasico() {
  const cfg = nastavitev();
  an.cfg = cfg; an.kljuc = ''; an.sprite = null; an.velika = null;
  ustavi();
  for (const g of document.querySelectorAll('[data-cmp-merilo]')) g.setAttribute('aria-pressed', g.dataset.cmpMerilo === p.merilo);
  $('cmpPoved').textContent = cfg ? cfg.poved : B.niOcene;
  $('cmpAnim').hidden = !cfg;
  if (!cfg) { $('cmpDih').hidden = true; return; }
  $('cmpDopis').textContent = cfg.dopis;
  $('cmpPlatno').classList.toggle('krog', cfg.nacin === 'krog');
  $('cmpPlatno').classList.toggle('nizko', p.merilo === 'kisik' || p.merilo === 'prah');   // prostor za trak dihanja
  izrisiDihanje();
  if (an.videl) zazeni(); else risi(1);
}
// risba drevesca se je naložila po izrisu: končno stanje nariši znova s pravo risbo
const poNalaganju = (im) => { if (im && !im.complete) im.addEventListener('load', () => { if (an.cfg && (!an.sprite || (an.cfg.nacin === 'krog' && !an.velika)) && !an.raf) risi(1); }, { once: true }); };

// ---------------------------------------------------------------- izbira primerjalnega drevesa
const pikeHtml = (i) => VLOGE.map((_, j) => `<i${j === i ? ' class="izb"' : ''}></i>`).join('') + `<span>${i + 1}/3</span>`;
function nastaviCilj(v, smer = 0) {
  if (!VLOGE.includes(v) || v === p.cilj) return;
  p.cilj = v;
  if (p.ozko) {
    const k = $('cmpKarta'), E = p.enote;
    k.innerHTML = slikaHtml(E[v]);
    k.style.transform = ''; k.style.opacity = '';
    k.classList.remove('vstop-l', 'vstop-d');
    if (smer && !mirno()) { void k.offsetWidth; k.classList.add(smer > 0 ? 'vstop-d' : 'vstop-l'); }
    $('cmpNapisKarte').innerHTML = napisHtml(E[v]);
    for (const g of document.querySelectorAll('.cmp-zavihki [data-cmp-cilj]')) g.setAttribute('aria-pressed', g.dataset.cmpCilj === v);
    $('cmpPike').innerHTML = pikeHtml(VLOGE.indexOf(v));
    postavi();
    poNalaganju($(`cmpS-${v}`));
  } else {
    for (const g of document.querySelectorAll('.cmp-napis[data-cmp-cilj]')) g.setAttribute('aria-pressed', g.dataset.cmpCilj === v);
  }
  izrisiTabelo();
  osveziPasico();
}
const premakni = (smer) => nastaviCilj(VLOGE[(VLOGE.indexOf(p.cilj) + smer + 3) % 3], smer);

// poteg s prstom po odru: vodoraven poteg zamenja kartico, navpično drsenje strani ostane brskalniku (touch-action: pan-y)
function poveziPoteg(oder) {
  let s = null;
  const vrni = () => { const k = $('cmpKarta'); if (k) { k.style.transform = ''; k.style.opacity = ''; } };
  oder.addEventListener('pointerdown', (e) => { if (p.ozko && (e.pointerType !== 'mouse' || e.button === 0)) s = { x: e.clientX, y: e.clientY, id: e.pointerId, vod: false }; });
  oder.addEventListener('pointermove', (e) => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.vod) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      s.vod = true;
      try { oder.setPointerCapture(s.id); } catch { /* kazalec je že sproščen */ }
    }
    const k = $('cmpKarta');
    k.classList.remove('vstop-l', 'vstop-d');
    k.style.transform = `translateX(${dx * 0.9}px)`;
    k.style.opacity = String(1 - Math.min(0.6, Math.abs(dx) / 280));
  });
  oder.addEventListener('pointerup', (e) => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x, vod = s.vod;
    s = null;
    if (vod && Math.abs(dx) > 44) premakni(dx < 0 ? 1 : -1); else vrni();
  });
  oder.addEventListener('pointercancel', () => { s = null; vrni(); });
}

// ---------------------------------------------------------------- izris
export async function izrisiPrimerjavo() {
  await pripravljen;
  const box = $('cmpTelo');
  if (!box || !st.drevo || !st.kat) return;
  if (st.cmp === 'sadika') { st.cmp = null; p.cilj = 'd'; }      // stara povezava ?cmp=sadika
  p.pogled = pogledZa(p.merilo);
  const a = trenutno(), b = drugo(), plan = p.pogled === 'plan';
  p.ozko = matchMedia(OZKO).matches;
  const E = p.enote = { a: podatki(a, 'a'), b: podatki(b, 'b'), c: podatki(null, 'c'), d: podatki(null, 'd') };
  const glava = p.ozko
    ? `<div class="cmp-zavihki" role="group" aria-label="${B.zavihkiOpis}"><button type="button" class="cmp-puscica" data-cmp-korak="-1" aria-label="${B.nazaj}">${PUSCICA('M15 6l-6 6 6 6')}</button>`
      + VLOGE.map((v) => `<button type="button" class="cmp-pilula" data-cmp-cilj="${v}" aria-pressed="${v === p.cilj}">${B.zavihki[v]}</button>`).join('')
      + `<button type="button" class="cmp-puscica" data-cmp-korak="1" aria-label="${B.naprej}">${PUSCICA('M9 6l6 6-6 6')}</button></div>`
      + `<div class="cmp-izbira">${izbirnikHtml()}</div>`
    : `<div class="cmp-izbira"><span class="cmp-ime">${esc(E.a.ime)}</span><span class="cmp-pogled-oznaka">${plan ? B.tloris : B.naris}</span></div>`;
  const risbe = p.ozko
    ? `${slikaHtml(E.a)}<div class="cmp-karta" id="cmpKarta">${slikaHtml(E[p.cilj])}</div>`
    : ['a', 'b', 'c', 'd'].map((v) => slikaHtml(E[v])).join('');
  const napisi = p.ozko ? `${napisHtml(E.a)}<div id="cmpNapisKarte">${napisHtml(E[p.cilj])}</div>` : ['a', 'b', 'c', 'd'].map((v) => napisHtml(E[v])).join('');
  const pike = p.ozko ? `<div class="cmp-pike" id="cmpPike" aria-hidden="true">${pikeHtml(VLOGE.indexOf(p.cilj))}</div>` : '';
  const podpis = `<div class="cmp-podpis"><span class="cmp-letev" id="cmpLetev"></span><span>5 m</span><span id="cmpMerilo"></span></div>`;
  const merila = Object.entries(B.merila).map(([k, m]) => `<button type="button" class="cmp-pilula" data-cmp-merilo="${k}" aria-pressed="${k === p.merilo}">${m.gumb}</button>`).join('');
  const platno = `<canvas id="cmpPlatno" role="img" aria-label="${B.animOpis}"></canvas>`, stevec = '<span class="cmp-stevec" aria-hidden="true"><b id="cmpStevec"></b> <span id="cmpStevecIme"></span></span>';
  // telefon: zgoščena pasica tik pod odrom (gumb Ponovi ob merilih, števec čez platno), da sta drevesi in nadomestitev vidni hkrati
  const pasica = p.ozko
    ? `<div class="cmp-pasica ozka${p.animOdprta ? ' odprta' : ''}"><h3>${B.pasica}</h3><div class="cmp-merila" role="group" aria-label="${B.merilaOpis}">${merila}`
      + `<button type="button" class="cmp-puscica" id="cmpPonovi" aria-label="${B.ponovi}" title="${B.ponovi}">${PUSCICA('M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7')}</button></div>`
      + `<p class="cmp-poved" id="cmpPoved" aria-live="polite"></p><button type="button" class="gumb cmp-anim-gumb samo-stroka" id="cmpAnimGumb" aria-expanded="${!!p.animOdprta}" aria-controls="cmpAnim">${p.animOdprta ? B.animSkrij : B.animPokazi}</button><div class="cmp-anim" id="cmpAnim">${platno}${stevec}<p class="podpis" id="cmpDopis"></p></div><div class="cmp-dih" id="cmpDih" hidden></div></div>`
    : `<div class="cmp-pasica"><h3>${B.pasica}</h3><div class="cmp-merila" role="group" aria-label="${B.merilaOpis}">${merila}</div><p class="cmp-poved" id="cmpPoved" aria-live="polite"></p>`
      + `<div class="cmp-anim" id="cmpAnim">${platno}<div class="cmp-anim-noga">${stevec}<button type="button" class="gumb" id="cmpPonovi">${B.ponovi}</button></div><p class="podpis" id="cmpDopis"></p></div><div class="cmp-dih" id="cmpDih" hidden></div></div>`;
  const oderHtml = `<div class="cmp-oder${p.ozko ? ' ozko' : ''}" id="cmpOder"><div class="cmp-risbe" id="cmpRisbe">${risbe}<div class="cmp-tla" id="cmpTla"></div><div id="cmpClovek" class="cmp-kos" title="${B.clovek}">${CLOVEK}</div></div>${napisi}${pike}</div>`;
  box.innerHTML = glava
    + (p.ozko ? `<div class="cmp-skupaj">${oderHtml}${pasica}</div>${podpis}` : oderHtml + podpis + pasica)
    + `<div id="cmpTabelaBox"></div>`;

  for (const g of box.querySelectorAll('[data-cmp-merilo]')) g.onclick = async () => {
    p.merilo = g.dataset.cmpMerilo;
    if (pogledZa(p.merilo) === p.pogled) { osveziPasico(); return; }
    // merilo zamenja pogled odra: pasica naj ostane na istem mestu zaslona, čeprav se višina odra spremeni
    const prej = document.querySelector('.cmp-pasica').getBoundingClientRect().top;
    p.pogled = pogledZa(p.merilo);
    await izrisiPrimerjavo();
    scrollBy(0, document.querySelector('.cmp-pasica').getBoundingClientRect().top - prej);
    document.querySelector(`[data-cmp-merilo="${p.merilo}"]`)?.focus({ preventScroll: true });
  };
  $('cmpPonovi').onclick = () => { an.videl = true; zazeni(); };
  // Podrobno na telefonu: animacija nadomestitve je zložena, poved s številom ostane vidna (krajša stran)
  const ag = $('cmpAnimGumb');
  if (ag) ag.onclick = () => { p.animOdprta = !p.animOdprta; ag.closest('.cmp-pasica').classList.toggle('odprta', p.animOdprta); ag.setAttribute('aria-expanded', p.animOdprta); ag.textContent = p.animOdprta ? B.animSkrij : B.animPokazi; if (p.animOdprta) { an.videl = true; zazeni(); } };
  const oder = $('cmpOder');
  if (p.ozko) {
    poveziIzbirnik();
    for (const g of box.querySelectorAll('.cmp-zavihki [data-cmp-cilj]')) g.onclick = () => nastaviCilj(g.dataset.cmpCilj, Math.sign(VLOGE.indexOf(g.dataset.cmpCilj) - VLOGE.indexOf(p.cilj)));
    for (const g of box.querySelectorAll('[data-cmp-korak]')) g.onclick = () => premakni(+g.dataset.cmpKorak);
    // poteg deluje na vseh delih primerjave: oder, pasica nadomestitve in tabela
    for (const el of [box.querySelector('.cmp-skupaj'), $('cmpTabelaBox')]) poveziPoteg(el);
  } else {
    // klik na drevo ali njegov napis ga izbere za pasico nadomestitve
    oder.onclick = (e) => {
      const x = e.clientX - oder.getBoundingClientRect().left, pas = p.pasovi.find(([, l, d]) => x >= l && x <= d);
      if (pas && pas[0] !== 'a') nastaviCilj(pas[0]);
    };
  }
  p.sirina = $('razPrimerjava').clientWidth;
  postavi();
  izrisiTabelo();
  // animacija se sproži, ko pasica prvič pride v pogled. Do takrat je narisano končno stanje.
  if (an.io) an.io.disconnect();
  an.videl = false;
  osveziPasico();
  for (const im of oder.querySelectorAll('img.cmp-kos')) poNalaganju(im);
  if ('IntersectionObserver' in window) {
    an.io = new IntersectionObserver((v) => { if (v.some((e) => e.isIntersecting)) { an.io.disconnect(); an.videl = true; zazeni(); } }, { threshold: 0.35 });
    an.io.observe($('cmpPlatno'));
  } else an.videl = true;
}

export function poveziPrimerjavo() {
  // modul se naloži šele, ko je razdelek blizu zaslona (app.js). Ob spremembi širine se oder postavi znova, animacija pokaže končno stanje.
  const raz = $('razPrimerjava');
  new ResizeObserver(() => {
    if (raz.clientWidth === p.sirina) return;
    p.sirina = raz.clientWidth;
    postavi();
    if (an.cfg && !an.raf) risi(1);
  }).observe(raz);
}
