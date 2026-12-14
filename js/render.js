// Izris vsebine iz podatkov: izbirnik dreves, naslov, morfometrične ploščice, biodiverziteta (Javnost / Stroka) in prenosni list.
// Modul samo bere stanje in piše HTML. Dejanja (izbira drevesa, merjenje, tloris, 3D) sporoči prek vodila v state.js.

import { POPIS_EAS } from './besedila.js';
import { $, KOREN, nf, esc, velikost, latinskoHtml } from './util.js';
import { st, relUrl, sporoci } from './state.js';
import { NASLOV, podnaslov, podnaslovKratko, UVOD, O_PROJEKTU, NOGA, KARTICA_3D, ZIVLJENJE, VEJICA, metodaSl } from './besedila.js';
import { odprtSloj, zaprtSloj } from './nazaj.js';

const stroka = () => st.nacin === 'stroka';

// ---------------------------------------------------------------- izbirnik dreves (od najvišjega do najnižjega)
export function izrisiIzbirnik() {
  const nav = $('drevesa');
  const drevesa = [...st.kat.trees].sort((a, b) => (b.summary?.height_m || 0) - (a.summary?.height_m || 0));
  const najvisje = drevesa[0]?.summary?.height_m || 1;
  nav.innerHTML = '';
  for (const t of drevesa) {
    const h = t.summary?.height_m;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = t.id;
    b.setAttribute('aria-pressed', 'false');
    // silhuete so v istem merilu: višina sličice je sorazmerna višini drevesa
    const vis = Math.max(16, Math.round(42 * (h || najvisje) / najvisje));
    b.innerHTML = `<span class="silhueta"><img src="${esc(new URL(t.thumbnail.file, KOREN).href)}" alt="" height="${vis}" style="height:${vis}px" loading="lazy" fetchpriority="low" decoding="async"></span>`
      + `<span><span class="ime">${esc(t.name)}</span><span class="visina">${h ? `${nf(h, 1)} m` : ''}</span></span>`;
    b.onclick = () => sporoci('drevo', t);
    nav.appendChild(b);
  }
  $('podnaslov').innerHTML = `<span class="samo-telefon">${esc(podnaslovKratko(st.kat.trees.length))}</span><span class="od-tablice">${esc(podnaslov(st.kat.trees.length))}</span>`;
}

// uvod pod izbirnikom (Javnost / Stroka), blok o projektu in noga: besedila so v js/besedila.js
let projektRocno = false;
export function izrisiUvod() {
  $('uvodBesedilo').textContent = UVOD[st.nacin] || UVOD.javnost;
  const p = $('oProjektu');
  if (!p.dataset.pripravljen) {
    p.dataset.pripravljen = '1';
    p.innerHTML = `<summary>${esc(O_PROJEKTU.naslov)}</summary><div><ol class="koraki">`
      + O_PROJEKTU.koraki.map(([n, t]) => `<li><b>${esc(n)}</b><span>${esc(t)}</span></li>`).join('') + '</ol>'
      + `<h3>${esc(O_PROJEKTU.pripravljenoNaslov)}</h3><ul class="pripravljeno">${O_PROJEKTU.pripravljeno.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
    p.querySelector('summary').addEventListener('click', () => { projektRocno = true; });
    $('noga').textContent = NOGA;
    $('k3dOpis').textContent = KARTICA_3D;
  }
  // na telefonu sta »O prikazu« in »O projektu« privzeto zaprta (Jan, 13. 12. 2026)
  const telefon = matchMedia('(max-width: 639px)').matches;
  if (!projektRocno) p.open = st.nacin === 'stroka' && !telefon;
  const u = $('uvod'); if (telefon && !u.dataset.zlozen) { u.dataset.zlozen = '1'; u.open = false; }
}

export function oznaciDrevo(id) {
  const nav = $('drevesa');
  const izb = st.kat.trees.find((t) => t.id === id);
  if (izb) { $('gDrevoIme').textContent = izb.name; $('gDrevoSlika').src = new URL(izb.thumbnail.file, KOREN).href; }
  for (const b of nav.children) {
    const izbran = b.dataset.id === id;
    b.setAttribute('aria-pressed', izbran);
    if (izbran && nav.scrollWidth > nav.clientWidth) {
      const l = b.offsetLeft - nav.offsetLeft, r = l + b.offsetWidth;
      if (l < nav.scrollLeft || r > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = Math.max(0, l - 40);
    }
  }
}

export function izrisiNaslov(t) {
  const d = st.drevo;
  const ime = d.name?.sl || t.name;
  $('imeDrevesa').textContent = ime;
  $('latinsko').innerHTML = latinskoHtml(d.taxon.scientificName);
  $('tablica').textContent = d.location?.plaque ? `Drevo ${d.location.plaque}` : '';
  document.title = `${ime} · ${NASLOV}`;
}

// ---------------------------------------------------------------- morfometrija: mere za podatkovni list (js/list.js)
export function mere() {
  const m = st.drevo.metrics, s = stroka(), pt = m.point_count;
  const brezDbh = m.dbh_cm.value == null;
  // ocena prsnega premera (polje estimate) se kaže samo v načinu Stroka, z oznako »ocena«
  const oc = brezDbh && s ? m.dbh_cm.estimate : null;
  return [
    { k: 'visina', n: s ? 'Višina drevesa h' : 'Višina', v: nf(m.height_m.value, s ? 2 : 1), e: 'm', m: m.height_m,
      r: s ? 'Navpična razdalja od dnišča drevesa do najvišjega poganjka, kot v nacionalni gozdni inventuri.' : 'Od tal ob deblu do najvišje točke krošnje.', dejanje: ['meri', 'Izmeri sam na risbi'] },
    { k: 'sirina', n: 'Širina krošnje', v: nf(m.crown_spread_m.value, s ? 2 : 1), e: 'm', m: m.crown_spread_m,
      dod: s ? `največ ${nf(m.crown_spread_m.max, 2)} m, najmanj ${nf(m.crown_spread_m.min, 2)} m` : '',
      r: 'Povprečje najširšega dela krošnje in širine pravokotno nanj.', dejanje: ['tloris', 'Pokaži tloris'] },
    { k: 'dbh', n: s ? 'Prsni premer d1,3' : 'Prsni premer', v: brezDbh ? (oc ? nf(oc.value, 0) : null) : nf(m.dbh_cm.value, s ? 1 : 0), e: 'cm', brez: 'ni merljiv',
      m: oc ? { method: oc.method } : m.dbh_cm, ocena: !!oc,
      dod: oc ? `${nf(oc.range[0], 0)} do ${nf(oc.range[1], 0)} cm${oc.at_height_m ? `, na višini ${nf(oc.at_height_m, 1)} m` : ''}` : '',
      r: oc ? 'Premer debla merimo 1,3 m nad tlemi. Pri tem drevesu ga tam ni mogoče izmeriti, zato je vrednost ocena.' : brezDbh ? 'Premer debla merimo 1,3 m nad tlemi. Pri tem drevesu ga ni mogoče izmeriti, ker se deblo razveji niže ali krošnja sega do tal.'
        : 'Premer debla 1,3 m nad tlemi. To je osnovna mera, po kateri primerjamo drevesa.' },
    { k: 'krosnja', n: s ? 'Višina do dnišča krošnje' : 'Začetek krošnje', v: nf(m.crown_base_height_m.value, s ? 2 : 1), e: 'm', m: m.crown_base_height_m,
      dod: s && m.height_m.value != null ? `dolžina krošnje ${nf(m.height_m.value - m.crown_base_height_m.value, 1)} m` : '',
      r: s ? 'Navpična razdalja od tal do mesta, kjer izraščajo prve veje strnjene krošnje. Sken je zimski, zato dnišče določajo veje, ne listje.' : 'Višina nad tlemi, na kateri se začne strnjena krošnja.', dejanje: ['meri', 'Izmeri sam na risbi'] },
    { k: 'projekcija', n: 'Projekcija krošnje', v: nf(m.crown_projection_area_m2.value, s ? 1 : 0), e: 'm²', m: m.crown_projection_area_m2, ocena: s && m.crown_projection_area_m2.label === 'ocena',
      r: 'Površina tal, ki jo krošnja pokriva, če drevo pogledamo od zgoraj.', dejanje: ['tloris', 'Pokaži tloris'] },
    { k: 'tocke', n: 'Točk v oblaku', v: s ? nf(pt.raw, 0) : nf(pt.raw / 1e6, 1), e: s ? '' : 'mio.', m: pt,
      dod: s ? `očiščen les ${nf(pt.clean, 0)}, splet ${nf(pt.web.raw, 0)} in ${nf(pt.web.clean, 0)}` : '',
      r: `Toliko točk je laserski skener izmeril na tem drevesu. Za prikaz v brskalniku je oblak razredčen na okoli ${nf(Math.round(pt.web.raw / 1000) * 1000, 0)} točk.`,
      dejanje: ['odpri3d', 'Odpri 3D oblak'] },
  ];
}

// Okno s podrobnostmi mere (samo Stroka). Domači <dialog>: tipka Esc, past za fokus in vrnitev fokusa na ploščico so vgrajeni.
function vrsticeOkna(p) {
  const m = st.drevo.metrics, V = [['Metoda', (p.m.method ? metodaSl(p.m.method) : 'ni zapisana').replace(/^./, (c) => c.toUpperCase())]];
  if (p.m.uncertainty != null) V.push(['Negotovost', `± ${p.m.uncertainty}`]);
  if (p.dod) V.push([p.ocena && p.k === 'dbh' ? 'Razpon ocene' : 'Tudi', p.dod]);
  if (p.k === 'dbh') {
    const c = m.dbh_cm.check, r = c && c.ransac;
    if (m.dbh_cm.value != null) V.push(['Višina meritve', `${nf(m.dbh_cm.at_height_m, 1)} m nad tlemi`]);
    if (r) V.push([p.ocena ? 'Rez na 1,3 m' : 'Kontrola', `robustni krog (RANSAC) ${nf(r.r_m * 200, 0)} cm, delež točk na krogu ${nf(r.delez_inlier * 100, 0)} %, pokritost oboda ${nf(r.pokritost_kota * 100, 0)} %`]);
    if (c && c.najvecja_gruca_obseg_m) V.push([p.ocena ? 'Prerez na 1,3 m' : 'Prerez debla', `${nf(c.najvecja_gruca_obseg_m[0], 2)} × ${nf(c.najvecja_gruca_obseg_m[1], 2)} m, ${nf(c.najvecja_gruca_tock, 0)} točk v rezu`]);
  }
  if (p.k === 'projekcija') V.push(['Zakaj ocena', 'Luknje v krošnji so zapolnjene, zato je to površina znotraj zunanjega obrisa krošnje.']);
  return V;
}
export function odpriOknoMere(p, gumb) {
  const o = $('oknoMere');
  o.innerHTML = `<div class="okno-glava"><h3 id="oknoMereNaslov">${p.n}${p.ocena ? ' <span class="znacka ocena">ocena</span>' : ''}</h3>`
    + '<button type="button" class="gumb" data-zapri>Zapri</button></div>'
    + `<p class="okno-vrednost">${p.v == null ? esc(p.brez) : `${p.v}${p.e ? ` <small>${p.e}</small>` : ''}`}</p>`
    + `<p>${esc(p.r)}</p>`
    + '<dl>' + vrsticeOkna(p).concat([['Okvir', POPIS_EAS]]).map(([n, x]) => `<dt>${n}</dt><dd>${esc(x)}</dd>`).join('') + '</dl>'
    + (p.dejanje ? `<button type="button" class="gumb" data-dejanje>${p.dejanje[1]}</button>` : '');
  o.querySelector('[data-zapri]').onclick = () => o.close();
  const d = o.querySelector('[data-dejanje]');
  if (d) d.onclick = () => { o.close(); sporoci(p.dejanje[0]); };
  o.onclick = (e) => { if (e.target === o) o.close(); };   // klik na zatemnjeno ozadje
  o.onclose = () => { gumb.setAttribute('aria-expanded', 'false'); zaprtSloj('okno'); };
  // namizje: okno ob ploščici. Telefon: list od spodaj (slog v components.css).
  o.style.left = o.style.top = '';
  gumb.setAttribute('aria-expanded', 'true');
  o.showModal();
  odprtSloj('okno', () => { if (o.open) o.close(); });   // gumb nazaj zapre okno
  if (matchMedia('(min-width: 640px)').matches) {
    const r = gumb.getBoundingClientRect(), w = o.offsetWidth, h = o.offsetHeight;
    o.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px`;
    o.style.top = `${Math.max(12, Math.min(r.bottom + 6, innerHeight - h - 12))}px`;
  }
}

// ---------------------------------------------------------------- okna in razdelek o vrsti
// splošno okno (formula in viri ene ekološke ocene): ista postavitev kot okno mere
export function odpriOkno(html, gumb) {
  const o = $('oknoMere');
  o.innerHTML = html;
  o.querySelector('[data-zapri]').onclick = () => o.close();
  o.onclick = (e) => { if (e.target === o) o.close(); };
  o.onclose = () => { gumb.setAttribute('aria-expanded', 'false'); zaprtSloj('okno'); };
  o.style.left = o.style.top = '';
  gumb.setAttribute('aria-expanded', 'true');
  o.showModal();
  odprtSloj('okno', () => { if (o.open) o.close(); });   // gumb nazaj zapre okno
  if (matchMedia('(min-width: 640px)').matches) {
    const r = gumb.getBoundingClientRect(), w = o.offsetWidth, h = o.offsetHeight;
    o.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px`;
    o.style.top = `${Math.max(12, Math.min(r.bottom + 6, innerHeight - h - 12))}px`;
  }
}

// Razdelka »O vrsti« in »Kdo živi na takem drevesu«: samo v pogledu »Podrobno« (razdelek ima razred samo-stroka).
export function izrisiBio() {
  const box = $('bio'), v = st.vrsta, Z = ZIVLJENJE, z = v?.zivljenje;
  if (!z) { box.innerHTML = ''; return; }
  const nb = (t) => esc(t).replace(/(\d) (?=(m|let|%|€)(\s|\.|,|$))/g, '$1\u00a0');   // število in enota v isti vrstici
  const vir = ([t, u]) => `<li>${u ? `<a href="${esc(u)}" rel="noopener" target="_blank">${esc(t)}</a>` : esc(t)}</li>`;
  // botanična tabla vejice: naloži se šele ob prikazu (loading="lazy", razdelek je viden samo v pogledu »Podrobno«)
  const id = st.drevo?.id, tabla = /^t00[1-6]$/.test(id || '') && !VEJICA.skrite.includes(id) ? `<figure class="bio-tabla"><img src="${esc(new URL(`./podatki/referenca/vejice/${id}-vejica.webp`, KOREN).href)}" alt="${esc(VEJICA.alt(st.kat?.trees.find((t) => t.id === id)?.name || ''))}" width="800" height="1000" loading="lazy" decoding="async">`
    + `<figcaption>${VEJICA.podpis}${VEJICA.samoRod.includes(id) ? `<small>${VEJICA.rod}</small>` : ''}</figcaption></figure>` : '';
  box.innerHTML = `<div class="bio-vrsta"><p class="bio-odstavek">${nb(z.o_vrsti)}</p>${tabla}</div>`
    + `<div class="razdelek-glava bio-glava"><h2>${Z.kdoZivi}</h2></div>`
    + `<p class="bio-odstavek">${esc(Z.skupnoKratko)}</p>`
    + `<details class="bio-vec"><summary>${Z.vec}</summary><p class="bio-odstavek">${esc(Z.skupnoVec)}</p></details>`
    + `<h3 class="bio-h">${Z.naDrevesu}</h3><p class="bio-odstavek">${nb(z.na_drevesu)}</p>`
    + `<details class="bio-viri"><summary>${Z.viri}</summary><ul class="viri">${Z.seznamVirov.map(vir).join('')}</ul></details>`;
}

// ---------------------------------------------------------------- prenosni list
const VRSTA_DATOTEKE = { pdf: 'PDF A3', png: 'PNG', svg: 'SVG' };
const velikaZaTelefon = 5e6;

export function izrisiPrenose() {
  const d = st.drevo, s = stroka();
  const licPodatki = d.license?.data || 'CC-BY-4.0', licRisbe = d.license?.drawings || licPodatki;
  $('licenca').textContent = licPodatki === licRisbe ? `licenca ${licPodatki}` : '';
  const gumb = (f, oznaka, b, ime) => `<a class="gumb" href="${esc(relUrl(f))}" download="${esc(ime)}">${oznaka} <small>${velikost(b)}</small></a>`;
  const sha = (pari) => (s && pari.some((p) => p[1]) ? `<details class="sha-skrito"><summary>Preveri datoteko</summary><div class="sha">${pari.filter((p) => p[1]).map(([oznaka, h]) =>
    `<button type="button" class="sha-vrstica" data-sha="${esc(h)}" title="Kopiraj SHA-256: ${esc(h)}"><span>SHA ${oznaka}</span><code>${esc(h.slice(0, 8))}…</code></button>`).join('')}</div></details>` : '');
  const opozorilo = '<p class="opozorilo">Večja datoteka. Na mobilnem omrežju jo raje prenesi prek Wi-Fi.</p>';

  const risbe = d.drawings.filter((r) => ['pdf', 'png', 'svg'].some((t) => r.files[t])).map((r) => {
    const tipi = ['pdf', 'png', 'svg'].filter((t) => r.files[t]);
    return `<li class="prenos"><div class="prenos-ime">${esc(r.style_name)}<small>${esc(r.season)} · ${r.view === 'plan' ? 'tloris' : 'naris'}</small></div>`
      + `<div class="prenos-gumbi">${tipi.map((t) => gumb(r.files[t], VRSTA_DATOTEKE[t], r.sizes?.[t]?.bytes, `${d.slug}-${r.files[t].split('/').pop()}`)).join('')}</div>`
      + sha(tipi.map((t) => [VRSTA_DATOTEKE[t], r.sizes?.[t]?.sha256])) + '</li>';
  }).join('');

  const oblaki = ['raw', 'clean'].filter((k) => d.pointclouds[k]).map((k) => {
    const p = d.pointclouds[k], opis = p.description.charAt(0).toUpperCase() + p.description.slice(1);
    return `<li class="prenos"><div class="prenos-ime">${esc(opis)}<small>${nf(p.points, 0)} točk · ${esc(p.format || 'LAZ')}</small></div>`
      + `<div class="prenos-gumbi">${gumb(p.file, '.laz', p.bytes, p.file.split('/').pop())}</div>`
      + (p.bytes > velikaZaTelefon ? opozorilo : '') + sha([['.laz', p.sha256]]) + '</li>';
  }).join('');

  // telefon: skupini sta zloženi (harmonika), od tablice naprej odprti
  const odprto = matchMedia('(max-width: 639px)').matches ? '' : ' open';
  $('prenosi').innerHTML =
    `<details class="prenos-skupina"${odprto}><summary><h3>Risbe 1:100 (PNG / A3 PDF)${licPodatki === licRisbe ? '' : `<span>licenca ${esc(licRisbe)}</span>`}</h3></summary><ul>${risbe}</ul></details>`
    + `<details class="prenos-skupina"${odprto}><summary><h3>3D oblaki točk (.laz)${licPodatki === licRisbe ? '' : `<span>licenca ${esc(licPodatki)}</span>`}</h3></summary><ul>${oblaki}</ul></details>`;
  // klik na skrajšano vrednost kopira celotno SHA-256. Če odložišče ni dovoljeno, se celotna vrednost izpiše in označi.
  for (const b of $('prenosi').querySelectorAll('[data-sha]')) {
    const koda = b.querySelector('code'), kratko = koda.textContent;
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.sha); koda.textContent = 'kopirano'; setTimeout(() => { koda.textContent = kratko; }, 1600); }
      catch { koda.textContent = b.dataset.sha; const r = document.createRange(); r.selectNodeContents(koda); getSelection().removeAllRanges(); getSelection().addRange(r); }
    };
  }
}
