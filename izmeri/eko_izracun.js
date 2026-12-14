// Izmeri svoje drevo · ekološke in ekonomske ocene z ločeno merilno in modelno negotovostjo.
// Enačbe so prepisane iz skripte web_demo_eko.py (glavni demo), cene in vrednost iz ../js/vrednost.js (isti vir kot glavni demo).
// Vse vrednosti so OCENE: gozdne enačbe biomase, modeliran poletni LAI, brez zdravja in obrezovanja.
import { cavat, nadomestitev, storitve, UBA_EUR_T, DEFRA_EUR_KG } from '../js/vrednost.js';

export { UBA_EUR_T, DEFRA_EUR_KG };

// Chojnacky, Heath, Jenkins 2014: ln(AGB kg) = b0 + b1 · ln(DBH cm)
export const SKUPINE = {
  fagaceae: { ime: 'Fagaceae, listopadne', b0: -2.0705, b1: 2.4410, veljavno: [3, 89] },
  aceraceae: { ime: 'Aceraceae, gostota vsaj 0,50', b0: -1.8011, b1: 2.3852, veljavno: [3, 70] },
  betulaceae: { ime: 'Betulaceae, gostota 0,40 do 0,49', b0: -2.2271, b1: 2.4513, veljavno: [3, 51] },
  tiliaceae: { ime: 'Hippocastanaceae in Tiliaceae', b0: -2.4108, b1: 2.4177, veljavno: [3, 56] },
  juglandaceae: { ime: 'Fabaceae in Juglandaceae, ostali', b0: -2.5095, b1: 2.5437, veljavno: [4, 42] },
};

// LAI: vrstno umerjen poletni indeks listne površine (isti kot v glavnem demu, web_demo_eko.py).
// razpon: okvirni vrstni razpon odraslih dreves srednje Evrope (Breuer idr. 2003, zaokroženo; preveri pred uporabo).
export const VRSTE = {
  Quercus: { ime: 'Hrast', latinsko: 'Quercus robur, Q. petraea, Q. rubra', skupina: 'fagaceae', lai: 5.0, laiRazpon: [4.0, 6.0], gostota: 0.56 },
  Betula: { ime: 'Breza', latinsko: 'Betula pendula', skupina: 'betulaceae', lai: 3.0, laiRazpon: [2.0, 4.0], gostota: 0.51 },
  Tilia: { ime: 'Lipa', latinsko: 'Tilia cordata, T. platyphyllos', skupina: 'tiliaceae', lai: 5.5, laiRazpon: [4.5, 6.5], gostota: 0.42 },
  Acer: { ime: 'Javor', latinsko: 'Acer platanoides, A. pseudoplatanus', skupina: 'aceraceae', lai: 5.0, laiRazpon: [4.0, 6.0], gostota: 0.52 },
  Fagus: { ime: 'Bukev', latinsko: 'Fagus sylvatica', skupina: 'fagaceae', lai: 6.0, laiRazpon: [5.0, 7.0], gostota: 0.56 },
  Juglans: { ime: 'Oreh', latinsko: 'Juglans regia', skupina: 'juglandaceae', lai: 4.0, laiRazpon: [3.0, 5.0], gostota: 0.53 },
};

// Ljubljana: ARSO Bežigrad 2020 do 2024, padavine 1360 mm (780 mm maj do okt, 580 mm nov do apr), i-Tree (Hirabayashi idr. 2022)
export const LJ = { pm10: 21, pm25: 14, dniListi: 188, bai: 1.7, vdPm10: 0.0064, vdPm25: 0.0003, ponovniDvig: 0.015, padavine: 1360 };
export const KISIK_CLOVEK_KG = 307;

const agb = (sk, d) => Math.exp(sk.b0 + sk.b1 * Math.log(d));
function ogljik(sk, d) {   // [min, max] t C v nadzemnem delu in koreninah
  const a = agb(sk, d), koren = Math.exp(-1.4485 - 0.03476 * Math.log(d));
  return [a * 0.8 * (1 + koren) * 0.47 / 1000, a * 1.26 * 0.5 / 1000];
}
export function delciLj(A, lai) {   // g na leto
  const suhiList = LJ.dniListi * (1 - 58 / 184) * 86400, suhiBrez = (365 - LJ.dniListi) * (1 - 52 / 181) * 86400;
  const vdList = LJ.vdPm10 * (LJ.bai + lai) / (LJ.bai + 6), vdBrez = LJ.vdPm10 * LJ.bai / (LJ.bai + 6);
  const pm10 = vdList * LJ.pm10 * 1e-6 * A * suhiList + vdBrez * LJ.pm10 * 1e-6 * A * suhiBrez;
  const pm25 = LJ.vdPm25 * LJ.pm25 * 1e-6 * A * lai * suhiList * (1 - LJ.ponovniDvig);
  return { pm10, pm25 };
}
const dez = (A, lai) => [A * (0.78 * 0.25 + 0.58 * 0.05) * (lai / 5) ** 0.35, A * (0.78 * 0.40 + 0.58 * 0.10) * (lai / 5) ** 0.35];

// Jedro: vse količine pri danem premeru d (cm), višini H (m), premeru krošnje O (m) in LAI.
export function jedro(rodIme, d, H, O, lai) {
  const v = VRSTE[rodIme], sk = SKUPINE[v.skupina], L = lai ?? v.lai;
  const c = ogljik(sk, d);
  const dc0 = ogljik(sk, d + 0.5)[0] - c[0], dc1 = ogljik(sk, d + 1.0)[1] - c[1];   // prirastek 0,5 do 1,0 cm na leto
  const A = Math.PI * (O / 2) ** 2;
  const co2Leto = [dc0 * 44 / 12 * 1000, dc1 * 44 / 12 * 1000];
  const del = delciLj(A, L), [dL0, dL1] = v.laiRazpon;
  const pm25Razpon = [delciLj(A, dL0).pm25, delciLj(A, dL1).pm25];
  const eur = storitve({ co2_per_year_kg: co2Leto, pm25_g_per_year: pm25Razpon });
  const agbKg = agb(sk, d);
  return {
    agbKg, ogljikT: c, co2T: c.map((x) => x * 44 / 12), co2Leto, o2Leto: [dc0 * 32 / 12 * 1000, dc1 * 32 / 12 * 1000],
    A, lai: L, dez: dez(A, L), pm10: del.pm10, pm25: del.pm25, storitve: eur,
    cavat: cavat(d), nad: nadomestitev({ d, rodIme, visina: H, agbKg }),
  };
}

const sred = (a) => (a[0] + a[1]) / 2;

// Glavni izračun z negotovostjo.
// vhod: { rod, d, dd, H, dH, O, dO, metodaD: 'lidar' | 'foto' | 'trak' }
export function izracunaj({ rod, d, dd, H, dH, O, dO, metodaD }) {
  const v = VRSTE[rod]; if (!v || !(d > 0) || !(H > 0) || !(O > 0)) return null;
  const sk = SKUPINE[v.skupina];
  const dMin = Math.max(1, d - dd), dMax = d + dd, OMin = Math.max(0.2, O - dO), OMax = O + dO;
  const s = jedro(rod, d, H, O);
  const dLo = jedro(rod, dMin, H, O), dHi = jedro(rod, dMax, H, O);
  const oLo = jedro(rod, d, H, OMin), oHi = jedro(rod, d, H, OMax);
  const rel = (lo, hi, c) => (hi - lo) / 2 / c;
  // 1) merilna negotovost (samo zaradi meritve, model pri sredini)
  const merilna = {
    d: dd, H: dH, O: dO,
    relD: dd / d, relH: dH / H, relO: dO / O,
    co2: rel(sred(dLo.co2T), sred(dHi.co2T), sred(s.co2T)),
    co2Linearno: sk.b1 * dd / d,
    o2: rel(sred(dLo.o2Leto), sred(dHi.o2Leto), sred(s.o2Leto)),
    vrednost: rel(dLo.cavat, dHi.cavat, s.cavat),
    vrednostLinearno: 2 * dd / d,
    dez: rel(sred(oLo.dez), sred(oHi.dez), sred(s.dez)),
    delci: rel(oLo.pm10, oHi.pm10, s.pm10),
    povrsinaLinearno: 2 * dO / O,
  };
  merilna.storitve = Math.hypot(rel(sred(dLo.storitve), sred(dHi.storitve), sred(s.storitve)), rel(sred(oLo.storitve), sred(oHi.storitve), sred(s.storitve)));
  // 2) skupni razpon: merilna napaka + modelni razpon (Chojnacky spodnja/zgornja meja, prirastek, vrstni LAI)
  const [l0, l1] = v.laiRazpon;
  const lo = jedro(rod, dMin, Math.max(1, H - dH), OMin, l0), hi = jedro(rod, dMax, H + dH, OMax, l1);
  const razpon = {
    co2T: [lo.co2T[0], hi.co2T[1]], co2Leto: [lo.co2Leto[0], hi.co2Leto[1]], o2Leto: [lo.o2Leto[0], hi.o2Leto[1]],
    dez: [lo.dez[0], hi.dez[1]], pm10: [lo.pm10, hi.pm10], pm25: [lo.pm25, hi.pm25], storitve: [lo.storitve[0], hi.storitve[1]],
    cavat: [dLo.cavat, dHi.cavat], nalozba: [dLo.nad?.nalozba, dHi.nad?.nalozba], A: [lo.A, hi.A],
  };
  // 3) zanesljivost: največja relativna merilna napaka med CO₂ (iz DBH) in površino krošnje (iz Ø)
  const ocena = Math.max(merilna.co2, merilna.povrsinaLinearno, merilna.relH);
  const zanesljivost = ocena <= 0.16 ? 'Visoka' : ocena <= 0.32 ? 'Srednja' : 'Okvirna';
  const opozorila = [];
  if (metodaD === 'lidar' && d < 20) opozorila.push(`Tanko deblo: pri ${fmt(d, 1)} cm napaka iPhone LiDAR-ja (RMSE 2,43 cm) pomeni ±${fmt(merilna.co2 * 100, 0)} % v zalogi CO₂. Premer raje izmeri z merilnim trakom (obseg) ali z bližnjo fotografijo s kartico.`);
  if (d < sk.veljavno[0] || d > sk.veljavno[1]) opozorila.push(`Prsni premer ${fmt(d, 1)} cm je zunaj območja enačbe (${sk.veljavno[0]} do ${sk.veljavno[1]} cm), ocena biomase je ekstrapolirana.`);
  if (H / (d / 100) > 120) opozorila.push('Razmerje višina proti premeru je nenavadno veliko. Preveri višino in premer.');
  return { vrsta: v, skupina: sk, vhod: { rod, d, dd, H, dH, O, dO, metodaD }, s, merilna, razpon, ocena, zanesljivost, opozorila, ekstrapolirano: d < sk.veljavno[0] || d > sk.veljavno[1] };
}

// število s slovensko decimalno vejico in pikami za tisočice
export function fmt(x, dec = 0) {
  if (x == null || !Number.isFinite(x)) return '?';
  return x.toLocaleString('sl-SI', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}
