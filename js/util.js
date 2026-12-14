// Skupni pripomočki: DOM, oblikovanje števil po slovensko, poti. Brez stanja in brez odvisnosti.

export const $ = (id) => document.getElementById(id);
export const KOREN = new URL('../', import.meta.url).href; // koren strani; poti v katalogu so relativne nanj
export const NAMIZJE = '(min-width: 1024px)';               // ista meja kot v styles/tokens.css
export const jeNamizje = () => matchMedia(NAMIZJE).matches;

// decimalna vejica, pika med tisočicami
// slovenski zapis: decimalna vejica, pika za tisočice tudi pri štirimestnih številih (5.100), minus kot −
export const nf = (v, d = 0) => { if (v == null || v === '') return ''; const n = Number(v); if (!Number.isFinite(n)) return '';
  const [c, dec] = Math.abs(n).toFixed(d).split('.'), cel = c.replace(/\B(?=(\d{3})+(?!\d))/g, '.'), nic = Number(c) === 0 && !(Number(dec) > 0);
  return `${n < 0 && !nic ? '−' : ''}${cel}${dec ? `,${dec}` : ''}`; };
export const velikost = (b) => (b == null ? '' : b >= 1e6 ? `${nf(b / 1e6, 1)} MB` : `${nf(b / 1e3, 0)} kB`);
export const metri = (m) => (m < 1 ? `${nf(m * 100, 0)} cm` : `${nf(m, 2)} m`);
export const tisoci = (n) => `${nf(n / 1000, 0)}k`;
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// azimut opazovalca (0 = sever, v smeri urinega kazalca) v besedo: »s severa«, »z juga« …
const SMERI = ['s severa', 's severovzhoda', 'z vzhoda', 'z jugovzhoda', 'z juga', 'z jugozahoda', 'z zahoda', 's severozahoda'];
export const smerPogleda = (az) => SMERI[Math.round((((az % 360) + 360) % 360) / 45) % 8];

// azimut (0 = sever, v smeri urinega kazalca) v stran neba: »proti jugovzhodu« in kratica »JV«
const NEBO = [['severu', 'S'], ['severovzhodu', 'SV'], ['vzhodu', 'V'], ['jugovzhodu', 'JV'], ['jugu', 'J'], ['jugozahodu', 'JZ'], ['zahodu', 'Z'], ['severozahodu', 'SZ']];
const osmina = (az) => Math.round((((az % 360) + 360) % 360) / 45) % 8;
export const protiNebu = (az) => `proti ${NEBO[osmina(az)][0]}`;
export const kraticaNeba = (az) => NEBO[osmina(az)][1];
const MESECI = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
// »2026-12« v »december 2026«
export const mesecLeto = (d) => { const m = /^(\d{4})-(\d{2})/.exec(d || ''); return m ? `${MESECI[+m[2] - 1]} ${m[1]}` : String(d || ''); };
// besedilo iz podatkov v slog vmesnika: brez podpičij in pomišljajev, decimalna vejica
export const cisti = (s) => String(s ?? '').replace(/\s*;\s*(\S)/g, (m, c) => `. ${c.toUpperCase()}`).replace(/(\d)\s*[–—]\s*(\d)/g, '$1 do $2').replace(/\s[–—]\s/g, ', ').replace(/(\d)\.(\d)/g, '$1,$2');

// znanstveno ime: rod in vrstni pridevek ležeče, »sp.« in avtor pokončno
export function latinskoHtml(ime) {
  const d = String(ime || '').split(/\s+/).filter(Boolean);
  if (!d.length) return '';
  const lez = [d[0]];
  if (d[1] && !/^(sp|spp|cf|aff)\.?$/i.test(d[1]) && /^[a-z×-]+$/.test(d[1])) lez.push(d[1]);
  const ost = d.slice(lez.length).join(' ');
  return `<i>${esc(lez.join(' '))}</i>${ost ? ` ${esc(ost)}` : ''}`;
}

export const SLOGI_V_DEMU = ['tus', 'tloris', 'izrez', 'botanicna'];
export const SEZONE = ['zima', 'poletje', 'jesen'];
// kratke oznake slogov za trak (polno ime ostane v drevo.json: style_name)
export const SLOG_KRATKO = { tus: 'Tuš', minimal: 'Črta', akvarel: 'Akvarel', tloris: 'Od zgoraj', izrez: 'Realistično', grafit: 'Grafit', botanicna: 'Botanična' };
// slogi, ki so načrtovani, a zanje še ni risb; v traku so označeni »v pripravi«
export const SLOGI_V_PRIPRAVI = [{ style: 'botanicna', style_name: 'Botanična tabla' }];
