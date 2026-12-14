// Gumb »nazaj« (telefon, brskalnik) zapre odprt sloj in ne zapusti strani.
// Sloji: 3D čez cel zaslon, okno mere ali formule (<dialog>), izbira drevesa na telefonu.
// Ob odprtju sloj doda en vnos v zgodovino (isti naslov). Nazaj ga odstrani in sloj zapre.
// Če sloj zapre gumb, Esc ali klik na ozadje, se vnos odstrani s history.back(), da v zgodovini ne ostanejo prazni koraki.
// Naslov se po vsakem povratku napiše znova iz stanja (pisiUrl), ker je med odprtim slojem lahko spremenjen (npr. drugo drevo).

import { pisiUrl } from './state.js';

const sklad = [];          // odprti sloji, zadnji na vrhu: { ime, zapri }
let lastniPovratek = 0;    // število history.back(), ki jih je sprožila ta datoteka

export function odprtSloj(ime, zapri) {
  history.pushState({ sloj: ime }, '', location.href);
  sklad.push({ ime, zapri });
}

// Klic, ko se sloj zapre brez gumba nazaj (gumb Končaj ali Zapri, Esc, ozadje, izbira drevesa).
export function zaprtSloj(ime) {
  for (let i = sklad.length - 1; i >= 0; i--) {
    if (sklad[i].ime !== ime) continue;
    sklad.splice(i, 1);
    lastniPovratek++;
    history.back();
    return;
  }
}

addEventListener('popstate', () => {
  if (lastniPovratek > 0) { lastniPovratek--; pisiUrl(); return; }
  const s = sklad.pop();      // gumb nazaj: zapri zgornji sloj (zaprtSloj ga potem ne najde več)
  if (s) s.zapri();
  pisiUrl();
});
