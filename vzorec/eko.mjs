// Ekološke in ekonomske ocene za sintetično vzorčno drevo z istimi enačbami kot demo (izmeri/eko_izracun.js, js/vrednost.js).
// Uporaba: node vzorec/eko.mjs '{"rod":"Tilia","d":48,"dd":2,"H":15,"dH":0.5,"O":10,"dO":0.6}'
import { izracunaj, delciLj, LJ, KISIK_CLOVEK_KG } from '../izmeri/eko_izracun.js';
import { cavat, nadomestitev, zrak, ogljikLetno, ogljikZaloga, UBA_EUR_T, DEFRA_EUR_KG } from '../js/vrednost.js';
const v = JSON.parse(process.argv[2]);
const r = izracunaj({ ...v, metodaD: 'trak' });
const nad = nadomestitev({ d: v.d, rodIme: v.rod, visina: v.H, agbKg: r.s.agbKg });
const bL = delciLj(r.s.A, 0), dL = delciLj(r.s.A, r.s.lai);   // listje 0 = samo lubje
const eco = { co2_per_year_kg: r.razpon.co2Leto, co2_t: r.razpon.co2T, pm25_g_per_year: r.razpon.pm25 };
console.log(JSON.stringify({ s: r.s, razpon: r.razpon, sk: r.skupina, vrsta: r.vrsta, ekstrapolirano: r.ekstrapolirano, nad,
  cavat: cavat(v.d), LJ, pm10Brez: bL.pm10, pm10List: dL.pm10 - bL.pm10, zrak: zrak(eco), ogljikLetno: ogljikLetno(eco), ogljikZaloga: ogljikZaloga(eco), UBA_EUR_T, DEFRA_EUR_KG, KISIK_CLOVEK_KG }));
