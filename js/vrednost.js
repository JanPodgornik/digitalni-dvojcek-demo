// Vrednost drevesa samo iz premera debla (sken) in lokacije (GPS). Modelni izračun, ni cenitev.
// Vir formul in privzetih vrednosti: baza znanja, raziskave/2026-12-12-nadomestna-vrednost-iz-skena-in-gps.md.
// A) CAVAT, vrednost za skupnost: UVF × presek × CTI × dostopnost × ambient × funkcija × življenjska doba.
// B) Vrednost drevesa (cena enako velikega drevesa iz drevesnice) in strošek poseka po dunajskem pravilu (Janove odločitve 12. 12. 2026). Vsi zneski z DDV.

export const CAVAT = { uvfGbp: 24.59, eurGbp: 1.15, cti: 1.5, dostopnost: 1, ambient: 1, funkcija: 1, doba: 0.95 };

export const presek = (dbhCm) => Math.PI * dbhCm * dbhCm / 4;
export const premer = (presekCm2) => 2 * Math.sqrt(presekCm2 / Math.PI);
// prilagojeni presek CTLA za debla nad 75 cm
export const presekCtla = (dbhCm) => (dbhCm <= 75 ? presek(dbhCm) : -0.335 * dbhCm * dbhCm + 176 * dbhCm - 7020);

export function cavat(dbhCm) {
  const c = CAVAT;
  return c.uvfGbp * c.eurGbp * presek(dbhCm) * c.cti * c.dostopnost * c.ambient * c.funkcija * c.doba;
}

// Vhodne cene so brez DDV (razen poseka), izračun jih prikaže z DDV (sadike 9,5 %, storitve 22 %), ker tako vidi potrošnik.
// c: povprečje cenikov MOGA in Urbano drevo 2026 v € na cm² preseka debla sadike. Gostota lesa v t na m³.
export const NADOMESTITEV = {
  ddvSadike: 1.095, ddvStoritve: 1.22,
  cenaCm2: { Quercus: 24.2, Betula: 18.8, Tilia: 17.3, Acer: 19.9, Fagus: 19.0, Juglans: 16.1 },
  gostota: { Quercus: 0.56, Fagus: 0.56, Juglans: 0.53, Acer: 0.52, Betula: 0.51, Tilia: 0.42 },
  presekSadike: 23.0,            // sadika z obsegom 16 do 18 cm
  sajenje: 80,                   // tržna cena
  zalivanje: { cena: 7, naLeto: 10, let: 5 },
  posek: [[8, 140], [15, 425], [25, 1050], [Infinity, 2250]],  // cenik Les je zlato, sredina razreda po višini, ŽE Z DDV
  odvozM3: 12,                   // 120 € na 10 m³, cenik ljubljanskih ponudnikov
  panjNaCm: 2, panjFaktor: 1.2,  // frezanje štora, premer štora = 1,2 × prsni premer
  dunaj: { obsegMin: 40, korak: 15, taksa: 5000 },  // Wiener Baumschutzgesetz § 6
  prijem: 0.70,                  // v prvih 5 letih propade okoli 30 % sadik (Hilbert idr. 2019)
};
export const rod = (znanstveno) => String(znanstveno || '').split(' ')[0];
// d: prsni premer v cm, visina v m, agbKg: suha masa nad tlemi po Chojnacky (iste enačbe kot ogljik)
export function nadomestitev({ d, rodIme, visina, agbKg }) {
  const N = NADOMESTITEV, c = N.cenaCm2[rodIme], g = N.gostota[rodIme];
  if (!c || !g || !d) return null;
  const posek = N.posek.find(([h]) => visina <= h)[1];
  const m3 = agbKg / 1000 / g, odvoz = m3 * N.odvozM3, panjCm = N.panjFaktor * d, panj = panjCm * N.panjNaCm;
  const posekSkupaj = posek + (odvoz + panj) * N.ddvStoritve;
  const zalivanje = N.zalivanje.cena * N.zalivanje.naLeto * N.zalivanje.let;
  const oskrba = (N.sajenje + zalivanje) * N.ddvStoritve;
  const sadika = c * N.presekSadike * N.ddvSadike + oskrba;
  const presekEf = presekCtla(d), drevo = c * presekEf * N.ddvSadike;
  const nalozba = drevo + oskrba + posekSkupaj;
  const obseg = Math.PI * d, n = obseg < N.dunaj.obsegMin ? 0 : Math.ceil(obseg / N.dunaj.korak);
  const posajenih = Math.ceil(n / N.prijem - 1e-9);
  return { c, g, posek, m3, odvoz, panjCm, panj, posekSkupaj, zalivanje, oskrba, sadika, presekEf, drevo, nalozba,
    obseg, sadik: n, posajenih, dunaj: posajenih * sadika + posekSkupaj, taksa: n * N.dunaj.taksa };
}
export const naTisoc = (v) => Math.round(v / 1000) * 1000;
export const naSto = (v) => Math.round(v / 100) * 100;

// Cena ogljika: samo družbeni strošek UBA 2025, 345 € na tono CO₂ (Janova odločitev 12. 12. 2026). Tržna cena se ne prikazuje.
export const UBA_EUR_T = 345;
export const ogljikLetno = (e) => e.co2_per_year_kg.map((kg) => kg / 1000 * UBA_EUR_T);
export const ogljikZaloga = (e) => e.co2_t.map((t) => t * UBA_EUR_T);
// letne storitve: čistejši zrak + letna vezava CO₂. Meteorna voda, hlajenje stavb in vrednost drevesa niso vštete.
// Zrak: samo PM2,5 po ceni škode Defra 2025 (114 £ na kg, 1,15 € za funt). PM10 nima lastne cene, zato delci niso šteti dvakrat. Plini niso ovrednoteni.
export const DEFRA_EUR_KG = 114 * 1.15;
// PM2,5 po ljubljanskem modelu (enako kot modelni drevesi; Janova odločitev V6, D3, 13. 12. 2026), rezerva Nowak 2013
export const zrak = (e) => (e.pm25_g_per_year_lj_range || e.pm25_g_per_year).map((g) => g / 1000 * DEFRA_EUR_KG);
export const storitve = (e) => { const z = zrak(e), o = ogljikLetno(e); return [z[0] + o[0], z[1] + o[1]]; };
export const DATUM_IZRACUNA = '2026-12-12';
