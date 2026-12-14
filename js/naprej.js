// Razdelek »Kam naprej« na koncu pogleda »Podrobno«: kje je tehnologija uporabna in kaj bi izboljšalo natančnost.
// Naloži se šele, ko bralec razdelek odpre (začetni mobilni prenos ostane pod 700 kB).
// Vir: povezava/raziskava-uporaba-projekta-2026-12-13.md z Janovimi pripombami 13. 12. 2026.
// Predelano 13. 12. 2026 po Janovi pripombi: »cel ta del predelaj (po alinejah brez 1, 2 3,) razmisli o vsebini«.
// Prejšnja različica z devetimi sklopi je v varnostni kopiji pred-rundo-2.
import { $ } from './util.js';

const V = (ime, url) => `<a href="${url}" rel="noopener" target="_blank">${ime}</a>`;
const DELI = [
  ['Kje je tehnologija uporabna', [
    ['Cel park ali drevored.', 'Občina in upravljavec parka dobita seštevek za vsa drevesa: krošnje, shranjeni CO₂, kisik, prah in dež, z zemljevidom. Uredba EU o obnovi narave (2024/1991, 8. člen) zahteva, da mesta do leta 2030 ne izgubijo pokrovnosti krošenj, pozneje pa jo povečujejo. Demo zna vse izračune za posamezno drevo. Manjkajo samodejna ločitev dreves v oblaku celega parka, pregledovalnik parka v brskalniku in izvoz v občinski kataster dreves.'],
    ['Presoja poseka in nadomestitve.', 'Občine, investitorji in civilne pobude vidijo, koliko mladih dreves nadomesti staro drevo po krošnji, kisiku in prahu. Demo presojo že izvozi na eno stran (gumb »Presoja poseka (PDF)« pod tabelo primerjave). Manjka primerjava z načrtom zasaditve: koliko let potrebujejo nova drevesa, da nadomestijo staro.'],
    ['Varovanje dreves na gradbišču.', 'Projektant potrebuje načrt, kje se ob drevesu ne sme kopati, voziti in skladiščiti. Demo ima zaščitno cono korenin po britanskem standardu BS 5837, obris krošnje, tloris 1:100 in lego debla v državnem koordinatnem sistemu. Manjkajo cona po standardu SIST DIN 18920 (projekcija krošnje in še 1,5 m okoli nje), izvoz v DXF za projektantske programe in ponovni sken po gradnji, s katerim dokažemo, ali je bila krošnja poškodovana.'],
    ['Obrezovanje po evropskem standardu.', 'Evropski standard za obrezovanje (EAS 01:2021) dopušča, da naenkrat odvzamemo približno 10 % listne površine odraslega drevesa, 20 % odraščajočega in 30 % mladega. Ta delež danes ocenjujemo na oko. S skenom pred rezom in po njem ga izmerimo, naročnik pa dobi dokaz, da je bil rez v mejah standarda. Za točen delež potrebujemo poletni sken, ker zimski meri samo les. Raziskave, ki bi to merila s ponovljenim skenom, nismo našli.'],
    ['Spremljanje rasti.', 'Po ponovnem skenu čez nekaj let vidimo, koliko je drevo zraslo v višino in širino ter katere veje so se posušile ali odlomile. V podatkih dema je polje za časovnico že pripravljeno. Manjkata poravnava dveh posnetkov istega drevesa in prikaz razlik na risbi.'],
    ['Podpora oceni tveganja.', `Iz oblaka izmerimo mere, ki jih arborist sicer ocenjuje na oko: vitkost debla, asimetrijo krošnje, naklon debla ter dolžino in naklon vej. Demo vitkost in asimetrijo že kaže. Manjkata list s temi merami kot priloga k arboristovi oceni in primerjava ob ponovnem skenu. Univerza v São Paulu je leta 2026 na enem drevesu iz laserskega oblaka izračunala obremenitev z vetrom, avtorji to imenujejo dokaz koncepta (${V('FAPESP 2026', 'https://agencia.fapesp.br/laser-scanning-may-help-prevent-urban-trees-from-falling/58868')}).`],
    ['Učne poti in tablice ob drevesih.', 'Koda QR na tablici vodi na stran drevesa, naslov za vsako drevo je v demu pripravljen. Risbe 1:100 in botanične table so uporabne tudi v tisku ali na razstavi.'],
  ]],
  ['Kaj bi izboljšalo natančnost', [
    ['Poletni sken istih dreves.', 'Vseh šest dreves je posnetih pozimi, zato je listna površina vzeta iz literature. Od nje so odvisne ocene prahu, dežja in hlajenja. Razlika med poletnim in zimskim oblakom da izmerjeno listno površino vsakega drevesa. Potreben je dogovor z Gozdarskim inštitutom Slovenije, ki je posnel zimske oblake.'],
    ['Meritev listja s telefonom.', 'Poleti stojimo pod krošnjo in fotografiramo navpično navzgor. Program iz deleža vidnega neba izračuna indeks listne površine, po enakem načelu kot merilnik LAI-2200. Tako dobimo izmerjeno vrednost tudi brez poletnega skena. Orodje je v razdelku »Izmeri svoje drevo«.'],
    ['Letni prirastek.', 'Zdaj je privzet (0,5 do 1,0 cm premera na leto), od njega sta odvisna kisik in letna vezava CO₂. Izmerimo ga s ponovnim skenom čez nekaj let, z merilnim trakom na deblu ali z izvrtkom. Tanek izvrtek s prirastoslovnim svedrom da tudi izmerjeno gostoto lesa.'],
    ['Les in gostota lesa.', `Enačbe po premeru so narejene za gozdna drevesa. V švicarski raziskavi 55 posekanih in stehtanih mestnih dreves so težo zgrešile povprečno za tretjino, model iz laserskega skena pa za četrtino (${V('Kükenbrink idr. 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8557373/')}). Gostota lesa je v računu ena številka na vrsto, čeprav se med drevesi iste vrste razlikuje. Popravimo jo z vzorcem lesa, ki ga vzamemo ob obrezovanju.`],
    ['Primerjava z drugimi modeli lesa.', 'Naš model lesa primerjamo z uveljavljenim modelom TreeQSM. Kjer se ujemata na 15 %, vzamemo povprečje in ožji razpon. Kjer se ne ujemata, razpon razširimo in drevo izmerimo s trakom.'],
    ['Račun negotovosti.', 'Namesto ročnih razponov vsak vhod dobi svoj razpon, račun pa ponovimo 20.000-krat (metoda Monte Carlo). Tako vidimo, kateri vhod k negotovosti prispeva največ. Prvi izračun za CO₂ je narejen.'],
    ['Preverjanje na posekanem drevesu.', 'Najmočnejši dokaz je primerjava z drevesom, ki ga stehtamo. Drevo, ki je v mestu že določeno za posek, pozimi posnamemo, nato ga posekamo ter stehtamo deblo in veje posebej. Razlika med modelom in tehtnico je izmerjena napaka našega postopka.'],
    ['Slovenska raziskava teže mestnih dreves.', `Okoli 50 tako stehtanih dreves štirih do šestih najpogostejših vrst bi dalo prve slovenske enačbe za mestna drevesa. Münchenska raziskava (3.283 dreves, 10 vrst) je enačbe naredila iz laserskih modelov brez tehtanja (${V('Parhizgar idr. 2025', 'https://www.gs.tum.de/fileadmin/w00bik/grk-ugi/Documents/Parhizgar_et_al_2025.pdf')}). Potrebno je sodelovanje upravljavca mestnih dreves in raziskovalne ustanove.`],
  ]],
];
const MEJE = 'Sken ne vidi trohnobe, duplin, korenin in vitalnosti drevesa, zato ne nadomesti arboristovega pregleda. Zneski so modelne ocene.';

let narisano = false;
export function izrisiNaprej() {
  if (narisano) return;
  narisano = true;
  $('naprejTelo').innerHTML = DELI.map(([n, al]) => `<h3 class="naprej-del">${n}</h3><ul class="naprej-alineje">${al.map(([b, t]) => `<li><b>${b}</b> ${t}</li>`).join('')}</ul>`).join('')
    + `<p class="naprej-meje"><b>Meje.</b> ${MEJE}</p>`;
}
