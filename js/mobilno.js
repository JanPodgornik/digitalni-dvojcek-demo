// Telefon: izbira drevesa v spodnjem listu (gumb v glavi) in spodnja vrstica za skok na razdelke.
// Od 640 px naprej je oboje skrito s CSS, izbirnik dreves ostane vrstica pod glavo.

import { $ } from './util.js';
import { st } from './state.js';
import { odprtSloj, zaprtSloj } from './nazaj.js';

const CILJI = { risba: () => 'oder', '3d': () => 'k3d', stevilke: () => (st.nacin === 'stroka' ? 'razMere' : 'infografika'), primerjava: () => 'razPrimerjava', podatki: () => 'razDatoteke' };
const mirno = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function izbira(odpri) {
  const bilo = document.body.classList.contains('izbira');
  if (odpri && !bilo) odprtSloj('izbira', () => izbira(false));   // gumb nazaj zapre izbiro drevesa
  if (!odpri && bilo) zaprtSloj('izbira');
  document.body.classList.toggle('izbira', odpri);
  $('zastor').hidden = !odpri;
  $('gDrevo').setAttribute('aria-expanded', odpri);
  if (odpri) $('drevesa').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

export function poveziMobilno() {
  $('gDrevo').onclick = () => izbira(!document.body.classList.contains('izbira'));
  $('zastor').onclick = () => izbira(false);
  $('drevesa').addEventListener('click', (e) => { if (e.target.closest('button')) izbira(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('izbira')) { izbira(false); $('gDrevo').focus(); } });

  const gumbi = [...$('spodnja').querySelectorAll('[data-cilj]')];
  const vrh = () => document.querySelector('.glava-vrstica').offsetHeight + 8;
  for (const g of gumbi) g.onclick = () => {
    const el = $(CILJI[g.dataset.cilj]());
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - vrh(), behavior: mirno() ? 'auto' : 'smooth' });
  };
  // označi razdelek, ki je trenutno pod glavo
  let caka = 0;
  const oznaci = () => {
    caka = 0;
    let zadnji = gumbi[0];
    for (const g of gumbi) { const el = $(CILJI[g.dataset.cilj]()); if (el && el.offsetParent && el.getBoundingClientRect().top - vrh() - 40 <= 0) zadnji = g; }
    for (const g of gumbi) { if (g === zadnji) g.setAttribute('aria-current', 'true'); else g.removeAttribute('aria-current'); }
  };
  addEventListener('scroll', () => { if (!caka) caka = requestAnimationFrame(oznaci); }, { passive: true });
  oznaci();
}
