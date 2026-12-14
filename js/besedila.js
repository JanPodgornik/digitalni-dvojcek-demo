// Vsa uredniška besedila vmesnika na enem mestu (uvod, opisi slogov, navodila ob orodjih, blok o projektu, noga).
// Pravila: brez pomišljajev in podpičij, narekovaji »…«, decimalna vejica, presledek pred enoto, razpon z besedo »do«.
// Vir: Janov pregledan dokument »Besedila za Digitalni dvojček parka« (11. 12. 2026). Dejstva o drevesih in vrstah niso tu, so v podatkih.

export const NASLOV = 'Digitalni dvojček parka';
// Na telefonu je v glavi prostor samo za kratko različico (Jan, 11. 12. 2026).
export const podnaslovKratko = (n) => `${n} ${n === 1 ? 'drevo' : n === 2 ? 'drevesi' : n < 5 ? 'drevesa' : 'dreves'} · 3D MLS in 1:100`;
export const podnaslov = (n) => `${n} ${n === 1 ? 'parkovno drevo' : n === 2 ? 'parkovni drevesi' : n < 5 ? 'parkovna drevesa' : 'parkovnih dreves'} · 3D MLS in risbe 1:100`;

export const UVOD = {
  javnost: 'Šest dreves iz parka, posnetih z laserskim skenerjem. Oglej si jih v 3D, zamenjaj letni čas ali slog risbe in izmeri krošnjo.',
  stroka: 'Prototip digitalnega dvojčka iz mobilnega laserskega skeniranja (MLS). Risbe 1:100 so izrisane v istem koordinatnem sistemu kot oblak točk, kar preveriš z X-Ray. Spletni oblaki so zapisani na 1 mm natančno (DDT1), ob vsaki meri je navedena metoda.',
};

// ena vrstica pod risbo: ključ je slog ali slog|sezona
const SLOGI = {
  'tus|zima': 'Zimski naris 1:100. Brez listja se vidita deblo in razrast vej.',
  'tus|poletje': 'Poletni naris 1:100 z olistano krošnjo.',
  akvarel: 'Tuš z akvarelom v poletnih ali jesenskih barvah, narisan po 3D posnetku.',
  tloris: 'Krošnja od zgoraj v merilu 1:100. Sever je zgoraj.',
  minimal: 'Tehnični obris s tanko črto 0,13 mm.',
  izrez: 'Realistična barvna upodobitev drevesa na beli podlagi.',
  grafit: 'Mehka skica s svinčnikom.',
  botanicna: 'Klasična botanična ilustracija v slogu 19. stoletja.',
};
export function opisSloga(d) {
  const t = SLOGI[`${d.style}|${d.season}`] || SLOGI[d.style] || `${d.style_name}, ${d.season}.`;
  return d.files?.svg ? `${t} Na voljo je tudi kot vektor SVG.` : t;
}
export const PREDLOGA = 'Risba je predloga, izrisana neposredno iz oblaka točk. Končna risba je v pripravi.';

export const XRAY = {
  zavesa: 'Povleci ročaj in primerjaj. Levo je risba 1:100, desno laserski posnetek istega drevesa.',
  prosojnost: 'Risba leži čez laserski posnetek. Z drsnikom nastaviš, koliko se oblak vidi.',
};
export const MERI = {
  zacetek: 'Dotakni se dveh točk na risbi. Lupa ti pomaga zadeti rob krošnje ali debla.',
  konec: 'Zdaj postavi še končno točko.',
  popravi: 'Točki lahko povlečeš ali premakneš s puščicami.',
};
export const KARTICA_3D = '3D oblak točk iz laserskega posnetka. Odpre se čez cel zaslon.';

export const O_PROJEKTU = {
  naslov: 'O projektu in pot do celotnega parka',
  koraki: [
    ['Laserski zajem', 'Mobilni laserski skener (MLS) izmeri drevo kot oblak točk, od 0,5 do 3,3 milijona točk na drevo. Iz oblaka odstranimo šum in izračunamo višino, širino krošnje, prsni premer in tloris.'],
    ['Risba 1:100', 'Risbe v več slogih in letnih časih nastanejo v istem koordinatnem sistemu kot oblak točk. Ujemanje preveriš z X-Ray.'],
    ['Spletni pregledovalnik', 'Stran je statična, brez baze in strežniške kode, zato jo lahko prenesemo na kateri koli strežnik. Narejena je najprej za telefon.'],
  ],
  pripravljenoNaslov: 'Kaj je pripravljeno za cel park',
  pripravljeno: [
    'Oblak celega parka v eni datoteki COPC, ki jo brskalnik bere po delih. V podatkih je zanj pripravljeno polje.',
    'Vsako drevo ima svoj naslov, na primer d/t001/, s predogledom ob deljenju. Nanj lahko kaže koda QR na tablici ob drevesu.',
    'Za terenski popis mikrohabitatov in za ponovna skeniranja so v podatkih pripravljena polja. Iz več skeniranj nastane časovnica rasti.',
    'Drevesa so posneta pozimi brez listja, decembra 2026. Zimski posnetek pokaže les: deblo, veje in površino lubja. Poletna krošnja je v tem prikazu navidezna, listna površina je vzeta iz literature za vrsto.',
    'S ponovnim posnetkom junija ali julija izmerimo pravo listno površino (razlika med poletnim in zimskim posnetkom), prepustnost krošnje za senco in rast. Takrat modelirane ocene nadomestimo z izmerjenimi.',
  ],
};
export const NOGA = 'Prototip: 6 dreves iz posnetka MLS Gozdarskega inštituta Slovenije. Izvedba DrevoRez. Merilo 1:100 velja za natisnjen PDF A3.';

// Kartica »Ekološke funkcije« (Javnost). Številke pridejo iz drevo.json (eco), tu so samo povedi in zaokroževanje.
export const EKO_NASLOV = 'Ekološke funkcije';
export function ekoJavnost(e, nf, rod) {
  const t = (x) => (x < 2 ? nf(x, 1) : nf(Math.round(x), 0));
  const d = (x) => nf(Math.max(10, Math.round(x / 10) * 10), 0);
  const kisik = kisikPoved(e, nf);
  const V = [
    kisik,
    `V lesu in koreninah hrani okoli ${t(e.carbon_t[0])} do ${t(e.carbon_t[1])} t ogljika.`,
    `Vsako leto veže okoli ${d(e.co2_per_year_kg[0])} do ${d(e.co2_per_year_kg[1])} kg CO₂.`,
    `Na vroč dan izhlapi okoli ${d(e.transpiration_l_per_hot_day[0])} do ${d(e.transpiration_l_per_hot_day[1])} L vode. Tla v senci krošnje so lahko več kot 10 °C hladnejša.`,
    'Krošnja prestreže okoli tretjino poletnega dežja, ki pade nanjo.',
  ];
  if (rod !== 'Quercus') V.push('Na listih se ustavljajo prašni delci.');
  return V;
}
export const EKO_BREZ = 'Ocene ni, ker prsnega premera ni mogoče izmeriti.';
export const EKO_KISIK = 'Drevo neto sprošča kisik, dokler raste.';
export const EKO_KW = 'To je energija izhlapevanja in ne pomeni, da se zrak toliko ohladi.';

// Kisik je glavno sporočilo (Jan, 11. 12. 2026): primerjava z letno porabo enega človeka.
export function kisikPoved(e, nf) {
  // kisik je glavno sporočilo kartice (Jan, 11. 12. 2026): primerjava z letno porabo enega človeka
  const [k0, k1] = e.o2_person_share, mes = (x) => Math.max(1, Math.round(x * 12));
  const kisik = k1 < 1 ? `Vsako leto sprosti toliko kisika, kot ga en človek porabi za dihanje v ${mes(k0) === mes(k1) ? `${mes(k1)}` : `${mes(k0)} do ${mes(k1)}`} mesecih.`
    : k0 >= 1.5 ? `Vsako leto sprosti toliko kisika, kot ga za dihanje porabi ${nf(Math.round(k0), 0)} do ${nf(Math.round(k1), 0)} ljudi.`
      : 'Vsako leto sprosti približno toliko kisika, kot ga en človek porabi za dihanje v enem letu.';
  return kisik;
}

// ---------------------------------------------------------------- infografika »Drevo v številkah«
// Primerjalne enote. Vsaka ima vir. Jan (11. 12. 2026): ena številka (sredina razpona ocene), brez pik, veder in parkirišč.
export const ENOTE = {
  figura_m: 1.75,             // človeška figura za merilo (dogovor, napisan ob risbi)
  kisik_clovek_kg: 307,       // letna poraba kisika enega človeka, 0,84 kg na dan (NASA 2023)
  avto_pm25_g_na_km: 0.0157,  // 13,4 mg iz pnevmatik, zavor in ceste (EMEP/EEA 2023) in do 4,5 mg iz izpuha (meja Euro 6), sredina
  avto_co2_kg_na_km: 0.1067,  // novi osebni avtomobili v EU 2024, 106,7 g CO₂ na km (Evropska agencija za okolje)
};
export const INFO = {
  // vsaka kartica: ime, številka z enoto in ena kratka vrstica (Jan, 11. 12. 2026: »precej krajše«)
  okoli: 'okoli',
  nad: 'nad',
  velikost: 'Višina',
  velikostPoved: (s) => `Krošnja je široka ${s} m. Človek ob drevesu meri 1,75 m.`,
  izmeri: 'Izmeri na risbi',
  kisik: 'Kisik',
  naLeto: 'kg na leto',
  kisikLeto: 'Približno toliko, kot ga v letu porabi en človek.',
  kisikDreves: (n) => (n === 2 ? 'Za dihanje enega človeka sta potrebni 2 taki drevesi.'
    : n <= 4 ? `Za dihanje enega človeka so potrebna ${n} taka drevesa.` : `Za dihanje enega človeka je potrebnih ${n} takih dreves.`),
  // prej kartica Korenine; del o koreninah črtan (Jan, 13. 12. 2026)
  korenine: 'Krošnja',
  koreninePoved: 'Toliko tal pokrije krošnja.',
  voda: 'Voda',
  vodaEnota: 'L na vroč dan',
  vodaPoved: 'Izhlapi skozi liste ter hladi krošnjo in okolico.',
  // tla v senci krošnje proti tlom na soncu: termokamera pod 332 krošnjami v Bocnu, mediana (vir v bazi znanja)
  hlad: 'Hlad', hladEnota: '°C hladneje', sencaGumb: 'Senca čez dan', vrednostSkupina: 'Koliko je vredno',
  hladC: [['hladneje kot asfalt na soncu', 16], ['hladneje kot trava na soncu', 8]],
  hladPoved: 'Tla v senci krošnje so hladnejša kot na soncu.',
  zunajEnacbe: '',   // črtano (Jan, 13. 12. 2026); pojasnilo ostane v oknu z metodo
  dbhOcenjen: '',   // črtano iz Na kratko (Jan, 13. 12. 2026); pripis ostane v podatkovnem listu
  opomba: '',   // črtano (Jan, 13. 12. 2026)
  dez: 'Dež',
  dezPoved: (m3) => `Krošnja zadrži okoli tretjino poletnega dežja, na leto okoli ${m3} m³. Ob nalivu je zato manj vode na cestah in v kanalizaciji, kar občinam znižuje stroške odvodnjavanja.`,
  dezTlak: (p, eur) => (p ? `Pod krošnjo je ${p} % tlaka. Ker manj vode odteče v kanalizacijo, občina prihrani okoli ${eur} € na leto.` : ''),
  storitve: 'Letna vrednost storitev',
  storitveEnota: '€ na leto',
  // besedilo Jan, 13. 12. 2026
  storitvePoved: (eur) => `${eur} € na leto drevo prihrani družbi: manj prašnih delcev pomeni manj bolezni dihal, ujeti ogljik pa manj podnebne škode. Senca, hlad in lepota v tem znesku niso všteti.`,
  vrednost: 'Koliko je vredno to drevo',
  vrednostPoved: (leta) => `To je cena, ki bi jo morali plačati za enako veliko drevo, če bi ga lahko kupili v drevesnici. Takega drevesa ni mogoče kupiti, saj je raslo ${leta}. Zato je to vrednost, ki jo izgubimo, ko drevo izgine.`,
  starostStaro: 'več kot sto let', starostSicer: 'desetletja',
  navidezno: 'poletna olistanost je navidezna · posneto pozimi, decembra 2026',
  primerjaj: 'Primerjaj z drugimi drevesi',
  dezOpis: 'Tri kaplje, ena od treh ostane na krošnji.',
  co2: 'Ogljikov dioksid',
  co2Poved: (km) => `Drevo ga veže v les. Toliko ga izpusti nov avto na ${km} km vožnje.`,
  prah: 'Prašni delci',
  prahG: 'g na leto',
  prahKg: 'kg na leto',
  prahPoved: 'Listi in veje jih ujamejo iz zraka, dež jih spere na tla.',
  podrobno: 'Razponi in formule',
  zrak: 'Drevo iz zraka',
  zrakZima: 'Zima',
  zrakPomlad: 'Pomlad',
};

// Podatkovni list drevesa (pogled »Podrobno«, js/list.js)
// Razdelka »O vrsti« in »Kdo živi na takem drevesu« (samo pogled Podrobno). Besedila o vrsti so v vrste/*.json (zivljenje).
// Skupno besedilo velja za vsa drevesa, prvi del je viden, ostalo za »Več« (Jan, 12. 12. 2026).
export const ZIVLJENJE = {
  oVrsti: 'O vrsti', kdoZivi: 'Kdo živi na takem drevesu', naDrevesu: 'Na takem drevesu', vec: 'Več', viri: 'Viri',
  skupnoKratko: 'Staro drevo je dom za veliko živih bitij. V krošnji se hranijo žuželke in pajki, z njimi pa ptice.',
  skupnoVec: 'V duplih gnezdijo ptice duplarice, zavetje najdejo netopirji, polhi in veverice. Na lubju rastejo lišaji in mahovi, v suhih vejah živijo ličinke hroščev in glive. Čim debelejše in starejše je drevo, tem več dupel in razpok ima. Vsaj četrtina gozdnih vrst je odvisna od odmrlega lesa in takih dreves ali ima od njih korist.',
  seznamVirov: [
    ['Brändle in Brandl 2001: Species richness of insects and mites on trees, Journal of Animal Ecology 70 (prek LWF Wissen 85)', 'https://www.lwf.bayern.de/mam/cms04/biodiversitaet/dateien/w8504_schmidt_die_stechpalme_aus_tierischer_sicht_s._27-32.pdf'],
    ['LWF Wissen 60: Pilze und Insekten an der Walnuss', 'https://lfl.bayern.de/mam/cms04/waldschutz/dateien/w60-pilze-und-insekten-an-der-walnuss.pdf'],
    ['LWF Wissen 78: Die Winterlinde als Lebensraum für Tierarten', 'https://www.lwf.bayern.de/mam/cms04/biodiversitaet/dateien/w78_winterlinde_lebensraum_tierarten.pdf'],
    ['LWF Wissen 86: Buche', 'https://lwf.bayern.de/biodiversitaet/biologische-vielfalt/315023/index.php'],
    ['LWF Wissen 89: Roteiche', 'https://www.lwf.bayern.de/mam/cms04/biodiversitaet/dateien/w89_s.37-48_muekroe-schmidt_web.pdf'],
    ['EUFORGEN: Tilia, Slovenija', 'https://euforgen.org/fileadmin/templates/euforgen.org/upload/Countries/Slovenia/Technical_guidelines/Tilia_spp_SVN.pdf'],
    ['WSL: Hänge-Birke', 'https://wsl.ch/gehoelze/haengebirke'],
    ['SDW: Spitzahorn, Baum des Jahres 1995', 'https://www.sdw.de/fileadmin/Bundesverband/01_Dateien/Baum_des_Jahres/1995_Baum_des_Jahres_Spitzahorn.pdf'],
    ['waldwissen.net: Buche', 'https://waldwissen.net/wald/baeume_waldpflanzen/laub/bfw_buche/index_EN'],
    ['JRC, European Atlas of Forest Tree Species: Juglans regia', 'https://forest.jrc.ec.europa.eu/media/atlas/Juglans_regia.pdf'],
    ['Marinšek, Bobič Červek: Rdeči hrast (Gozdarski inštitut Slovenije in Skupna občinska uprava Maribor)', 'https://okolje.maribor.si/data/user_upload/okolje/Rdeci_hrast.pdf'],
    ['NIJZ: Cvetni prah 2024', 'https://nijz.si/wp-content/uploads/2025/12/3.6.4_Pelod-Cvetni-prah_2024_Z.pdf'],
    ['Bütler, Lachat, Larrieu, Paillet: Habitat trees, key elements for forest biodiversity (EFI)', 'https://www.wsl.ch/fileadmin/user_upload/WSL/Mitarbeitende/buetler/InFocus-Integrate-chapterHabitat_trees-final.pdf'],
    ['RTV SLO 2017: How a tree became a Slovenian symbol', 'https://www.rtvslo.si/news-in-english/slovenia-revealed/how-a-tree-became-a-slovenian-symbol/356123'],
  ],

};
// opozorilo po EAS 04: na listu, v oknih s formulami in v metodah
export const POPIS_EAS = 'Za izračune je privzeto zdravo drevo.';
export const LIST = {
  popisEas: POPIS_EAS,
  naslov: 'Podatkovni list drevesa',
  brezDatuma: 'datum v oblaku ni zapisan',
  izhodisce: '1 cm na risbi je 1 m v naravi',
  ujemanjeOpis: (pogled) => `prekrivanje obrisov, ${pogled}`,
  skoki: [['razMere', 'Mere'], ['plOcene', 'Ekološke ocene'], ['plEko', 'Ekonomika'], ['razRezina', 'Prerez'], ['razVrsta', 'Vrsta'], ['razDatoteke', 'Prenosi'], ['razMetode', 'Metode in viri']],
  legenda: [['izm', 'iz oblaka točk'], ['ocena', 'izračun iz mer'], ['mod', 'koeficient iz literature']],
  skupinaMere: 'Mere iz oblaka točk',
  skupinaOcene: 'Ekološke ocene',
  skupinaEko: 'Ekonomske ocene (EUR)',
  vrstaPredhodna: 'Vrsta je določena predhodno in še ni potrjena na terenu.',
  statika: {
    prostornina: 'To je prostornina ovojnice krošnje in ne prostornina lesa. Vsaka rezina je konveksni obris, zato je vrednost zgornja meja.',
    asimetrija: 'Po odmiku vidimo, kam je krošnja nagnjena glede na vznožje debla. Večji odmik pomeni večjo obremenitev debla na eno stran.',
    vitkostMetoda: 'višina drevesa h, deljena s prsnim premerom d1,3, oboje v metrih (dimenzijsko razmerje h/d, v gozdarstvu tudi stopnja vitkosti)',
    vitkost: 'Drevesa, ki so rasla na prostem, imajo razmerje okoli 30 in so proti vetru stabilna. Po Matthecku je drevo, ki je zraslo v sestoju in zdaj stoji samo, bolj ogroženo, kadar razmerje preseže 50. Razmerje je opozorilo in ne nadomešča pregleda drevesa.',
    rpzMetoda: 'polmer je 12 premerov debla, največ 15 m (britanski standard za drevesa ob gradnji BS 5837)',
    rpz: 'To je cona, v kateri se ob gradnji ne sme kopati, voziti in skladiščiti. To ni izmerjen obseg korenin. Korenine odraslega drevesa lahko segajo dlje. Standard meri premer debla na višini 1,5 m, tu je vzet prsni premer d1,3.',
  },
  eko: {
    navidezno: 'Poletna olistanost je navidezna, drevo je posneto pozimi.',
    zrak: 'zajeti drobni delci PM2,5 krat cena zdravstvene škode po ceniku Defra (britansko ministrstvo za okolje)',
    banka: 'zaloga v lesu krat družbeni strošek ogljika 345 € na tono',
    cOgljik: '345 € na tono CO₂, družbeni strošek po nemškem uradu za okolje (UBA 2025)',
    zunajEnacbe: '. Deblo je debelejše od veljavnosti enačbe, ocena je groba',
    dbhOcenjen: '. Premer debla je ocenjen in ni izmerjen',
    okvirIme: 'Okvir',
    okvir: 'Modelne ocene z dne 12. 12. 2026. Vrste vrednosti se ne seštevajo: letne storitve, zaloga ogljika in vrednost drevesa so ločene.',
    opisno: (e) => [
      ['Hrup', 'Ni ovrednoten.'],
      ['Biodiverziteta', 'Brez zneska. Mikrohabitati (dupla, suhe veje, razpoke) iz posnetka niso popisani.'],
      ['Slabosti', `${e.voc && /oddajnik izoprena/.test(e.voc) ? 'Vrsta oddaja izopren, ki ob vročini prispeva k nastajanju ozona. ' : ''}Alergenost cvetnega prahu, poraba vode in stroški vzdrževanja niso ovrednoteni in se od koristi ne odštevajo.`],
    ],
    storitve: 'čistejši zrak in letna vezava CO₂ po 345 € na tono',
    brezOkolice: ['Hlajenje stavb in padavinska voda', '0 € na leto. V 18 m od debla ni stavbe, ki bi jo krošnja senčila, in pod krošnjo ni tlaka, s katerega bi voda odtekla v kanalizacijo. Obe koristi sta odvisni od okolice drevesa.'],
    taksaIme: 'Taksa, če nadomestnih dreves ne posadiš (dunajski zakon)', taksa: (n) => `${n} ${n === 1 ? 'drevo' : n === 2 ? 'drevesi' : n <= 4 ? 'drevesa' : 'dreves'} po 5.000 €. Kdor posadi vsa, takse ne plača.`,
    fTaksa: 'število nadomestnih sadik × 5.000 €',
    oTaksa: 'Taksa je znesek, ki ga na Dunaju plača lastnik, če nadomestnih dreves ne more posaditi. Mesto z njo sadi drugje. Je pravno določena cena izgube drevesa in ni strošek zasaditve. V Sloveniji take takse ni, zato je tu samo primerjava.',
    modeliIme: 'Zakaj več zneskov',
    modeli: 'Vsak model odgovarja na drugo vprašanje. Cena drevesnice: koliko bi stalo enako debelo drevo, če bi ga lahko kupili in posadili. CAVAT: koliko je drevo vredno skupnosti glede na velikost in število ljudi v okolici. Nadomestitev: koliko stane posek in zasaditev toliko mladih dreves, kot jih zahteva dunajsko pravilo. Taksa: koliko bi na Dunaju plačali, če nadomestnih dreves ne bi posadili. Shranjeni CO₂: koliko škode bi povzročil izpust ogljika iz lesa. Zneski se ne seštevajo.',
    dunajModelIme: 'Dunajski model',
    dunajModel: 'Primer dobre prakse. Dunajski zakon o varstvu dreves (Wiener Baumschutzgesetz, § 6) varuje vsako drevo z obsegom debla od 40 cm. Za posekano drevo je treba posaditi eno sadiko z obsegom 16 do 18 cm na vsakih začetih 15 cm obsega debla. Kdor ne posadi, plača 5.000 € na sadiko. Debelejše drevo tako zahteva sorazmerno več nadomestnih dreves. Ker se okoli 30 % sadik v prvih petih letih ne prime (Hilbert idr. 2019), jih je treba posaditi več, kot zahteva pravilo. V Sloveniji takega pravila ni.',
    hlajenje: (o) => (o.buildings_within_18_m.length ? `v 18 m ${(n => (n === 1 ? 'je ena stavba' : n === 2 ? 'sta 2 stavbi' : n <= 4 ? `so ${n} stavbe` : `je ${n} stavb`))(o.buildings_within_18_m.length)}, najbližja ${String(o.buildings_within_18_m[0].distance_m).replace('.', ',')} m. Pomembni sta smer in razdalja` : 'v 18 m od debla ni stavbe, zato je korist 0 €'),
    voda: (p) => `zadržana voda krat delež tlaka pod krošnjo (${p} %) krat tarifa odvajanja in čiščenja`,
    fVoda: 'zadržana voda na leto × delež neprepustnih tal pod krošnjo × 0,4768 € na m³',
    tVoda: 'VOKA SNAGA od 1. 2. 2026: odvajanje 0,2315 € in čiščenje 0,2453 € na m³ z DDV, brez omrežnine.',
    oVoda: 'Na travi voda ponikne tudi brez drevesa, zato upoštevamo samo del krošnje nad tlakom. V računu je krošnja krog z enako površino kot projekcija krošnje.',
    vOkolica: ['Viri', 'Obrisi stavb, cest in parkirišč: avtorji OpenStreetMap, licenca ODbL, prebrano 12. 12. 2026. McPherson in Simpson 1999 ter Hwang, Wiseman in Thomas 2016 za hlajenje stavb.'],
    brezStavb: 'V 18 m od debla ni stavbe.',
    stavba: (d, s, us, ur) => `${d} m, drevo je na ${({ S: 'severni', J: 'južni', V: 'vzhodni', Z: 'zahodni', SV: 'severovzhodni', SZ: 'severozahodni', JV: 'jugovzhodni', JZ: 'jugozahodni' })[s]} strani stavbe, utež smeri ${String(us).replace('.', ',')}, utež razdalje ${String(ur).replace('.', ',')}`,
    pHlajenje: (u) => `Osnovni prihranek 20 do 100 kWh na leto za drevo nad 15 m, utež velikosti tega drevesa ${u}. Elektrika 0,216 € na kWh. Privzeto je, da so stavbe hlajene.`,
    vrednost: 'britanska metoda za vrednost drevesa za skupnost (CAVAT, pripravilo združenje londonskih občinskih strokovnjakov za drevesa LTOA), izračunana iz premera debla in lege. Privzeli smo zdravo drevo',
    nalozba: 'Toliko bi plačali, če bi tako debelo drevo kupili po ceni, ki jo drevesnice zaračunajo za mlada drevesa, in ga posadili na njegovo mesto.',
    koraki: (d, a, c, aEf) => ['<ol class="pl-koraki">',
      `<li><b>Debelina debla:</b> izmerili smo premer debla na višini 1,3 m (${d} cm) in izračunali, koliko površine ima prerez debla, okoli ${a} cm².</li>`,
      `<li><b>Cena v drevesnici:</b> mlado drevo stane v slovenskih drevesnicah okoli ${c} € za vsak cm² prereza debla (povprečje cen MOGA in Urbano drevo).</li>`,
      aEf ? `<li><b>Popravek za stara drevesa:</b> pri deblih nad 75 cm vrednost ne raste več enako hitro kot debelina, zato štejemo okoli ${aEf} cm².</li>` : '<li><b>Popravek za stara drevesa:</b> velja šele za debla nad 75 cm, tu ga ni.</li>',
      '<li><b>Sajenje, nega in posek:</b> prišteli smo posek starega drevesa, odvoz lesa, frezanje štora, sajenje in 5 let zalivanja.</li>',
      '<li><b>Z DDV</b>, kot plačamo kupci.</li></ol>'].join(''),
    nadomestitev: 'Nadomestitev z mladimi drevesi',
    // Janovo končno besedilo za javnost (12. 12. 2026), dunajsko pravilo se tu ne omenja
    dunaj: (n, pos, strokovno) => `Da bi nadomestili eno veliko drevo, bi morali posaditi ${n} mladih dreves. ${strokovno ? `Ker se približno tretjina sadik v prvih petih letih ne prime, jih je treba posaditi ${pos}. ` : ''}Znesek zajema posek starega drevesa, sajenje in pet let zalivanja. Enako senco in hlad bodo mlada drevesa dajala šele čez nekaj desetletij.`,
    neSestevaj: 'Zneska odgovarjata na različni vprašanji, zato se ne seštevata. Cene vključujejo DDV.',
    fZrak: 'masa zajetih delcev PM2,5 na leto × 131 € na kg',
    cZrak: 'PM2,5 114 £ na kg (Defra 2025, državno povprečje). Po tečaju 1,15 € za funt je to 131 € na kg.',
    pZrak: 'Cena škode (angleško damage cost) je znesek, ki ga družbo stane kilogram onesnaževala v zraku: bolezni dihal in srca, bolniške odsotnosti, prezgodnje smrti. Kar drevo ujame, te škode ne povzroči.',
    defra: 'Defra je britansko ministrstvo za okolje. V posodobitvi 2025 vrednoti PM2,5 s 114 £ na kg, to je 131 € na kg (državno povprečje). PM10 nima lastne cene, vrednoti se samo PM2,5. Naš razpon za PM2,5 to vrednost zajame.',
    oZrak: 'PM2,5 je del PM10, zato se vrednoti samo PM2,5 in delci niso šteti dvakrat. Za pline ni preverjene cene. Nekatere vrste, med njimi hrasti, oddajajo izopren, ki sodeluje pri nastajanju ozona.',
    oOgljik: 'Standard EAS 05 navaja vrednotenje po tržni ceni ogljika. Tu uporabljamo družbeni strošek, ker zajame škodo, do katere ne pride, dokler ogljik ostane v lesu.',
    oBanka: 'To je zaloga in ne letna količina. Ob poseku in razkroju se ogljik sprosti.',
    fStoritve: 'čistejši zrak (PM2,5) + letna vezava CO₂ po 345 € na tono. Padavinska voda in hlajenje stavb sta prikazana posebej, ker sta odvisna od okolice. Vrednost drevesa ni všteta. Množitelji EAS 05 za mestna območja niso uporabljeni.',
    oStoritve: 'Razpon izhaja iz negotovosti letnega prirastka in količine zajetih delcev. Ceni se ne spreminjata.',
    oHlajenje: 'Največ prihrani drevo na zahodni strani stavbe. Listopadno drevo na južni strani pozimi senči in lahko poveča ogrevanje, zato ima utež 0. Ogrevanje ni všteto. Uteži in osnovni prihranek so ocena, niso izmerjeni.',
    fHlajenje: 'za vsako stavbo v 18 m: osnovni prihranek × utež velikosti × utež smeri × utež razdalje × 0,216 € na kWh',
    fVrednost: 'cena enote × presek debla × gostota prebivalstva × dostopnost × ambient × funkcija × življenjska doba',
    cavatLokacija: 'Gostota prebivalstva okoli 45 oseb na hektar (četrtna skupnost), razred 40 do 59, faktor 150 %. Javni park, dostopnost 100 %.',
    cavatPrivzeto: 'Zdravo drevo, funkcija 100 %. Srednja ambientalna vrednost, 100 % (razpon od −40 do +40 %). Pričakovana življenjska doba 40 do 80 let, 95 %. Teh treh lastnosti iz skena in lege ne moremo določiti, oceni jih arborist na terenu.',
    cavatUvf: '24,59 £ na cm² (CAVAT 2023/24), preračunano po tečaju 1,15 € za funt, to je 28,28 € na cm².',
    vVrednost: ['Viri', 'Arboricultural Association, CAVAT Full Method (2023). LTOA, CAVAT Unit Value Factor. Southampton City Council, CAVAT (2010) za razrede gostote prebivalstva.'],
    fNalozba: 'c × presek debla × 1,095 + (sajenje + zalivanje) × 1,22 + posek starega drevesa',
    fPosek: 'posek po ceniku (že z DDV) + (odvoz lesa + frezanje štora) × 1,22',
    cNalozba: (c, rod) => `${c} € brez DDV za vsak cm² preseka debla pri sadiki (${rod}). To je povprečje cenikov drevesnic MOGA in Urbano drevo, prebranih 12. 12. 2026. DDV za sadike je 9,5 %.`,
    oskrba: 'Sajenje 80 € (tržna cena). Zalivanje 7 € na obisk × 10 obiskov na leto × 5 let = 350 €. Skupaj 430 € brez DDV oziroma 524,60 € z DDV 22 %.',
    razredPoseka: (h, cena) => `višina ${h} m: ${cena} € z DDV. Upoštevamo sredino razreda iz cenika Les je zlato (do 8 m 80 do 200 €, 8 do 15 m 250 do 600 €, 15 do 25 m 600 do 1.500 €, nad 25 m 1.500 do 3.000 €).`,
    odvoz: (m3, eur) => `${m3} m³ lesa × 12 € na m³ = ${eur} € brez DDV. Prostornino dobimo tako, da suho maso nad tlemi (Chojnacky, iste enačbe kot pri ogljiku) delimo z gostoto lesa. Cena 120 € za 10 m³ je iz cenika ljubljanskih ponudnikov.`,
    panj: (cm, eur) => `premer štora 1,2 × prsni premer = ${cm} cm × 2 € na cm = ${eur} € brez DDV`,
    privzetoNalozba: 'Privzeli smo zdravo drevo (stanje 100 %). Pri premeru nad 75 cm uporabimo prilagojeni presek po metodi CTLA, da cena pri zelo debelih drevesih ne raste s kvadratom premera.',
    oNalozba: 'Tako velikega drevesa ne moremo kupiti, zato je to računska vrednost. Vrednost za skupnost (CAVAT) je prikazana posebej.',
    pravilo: 'Wiener Baumschutzgesetz § 6: za posekano drevo je treba posaditi eno nadomestno sadiko z obsegom 16 do 18 cm na vsakih začetih 15 cm obsega debla. Zakon varuje drevesa z obsegom od 40 cm naprej. Kdor ne posadi, plača nadomestno takso (Ausgleichsabgabe, § 9) 5.000 € na sadiko, kolikor znaša od novele leta 2024. Zakon meri obseg debla na višini 1 m, tu je izračunan iz prsnega premera d1,3. Okoli 30 % sadik se ne prime (Hilbert idr. 2019), zato jih posadimo več. V Sloveniji takega pravila ni.',
    prijem: (n, pos) => `V prvih 5 letih propade okoli 30 % sadik (srednja letna umrljivost 6,6 do 7 %). Zato posadimo ${n} / 0,70 sadik, zaokroženo navzgor ${pos}.`,
    fDunaj: 'število posajenih sadik × cena sadike z obsegom 16 do 18 cm (posajene in 5 let zalivane) + posek starega drevesa',
    // skupni viri pod obema zneskoma (Jan, 12. 12. 2026)
    vSkupaj: ['Viri', 'Ceniki drevesnic <a href="https://www.moga.eu/si/drevesa" rel="noopener" target="_blank">MOGA</a> in <a href="https://www.urbanodrevo.si/" rel="noopener" target="_blank">Urbano drevo</a>, prebrana 12. 12. 2026 (cena na cm² preseka, povprečje). Posek: cenik <a href="https://lesjezlato.si/podiranje-dreves/" rel="noopener" target="_blank">Les je zlato, podiranje dreves</a>. <a href="https://ris.bka.gv.at/Dokumente/Landesnormen/LWI40016881/LWI40016881.pdf" rel="noopener" target="_blank">RIS, Wiener Baumschutzgesetz § 6</a> (nadomestna zasaditev in taksa). <a href="https://www.fs.usda.gov/nrs/pubs/jrnl/2019/nrs_2019_hilbert_001.pdf" rel="noopener" target="_blank">Hilbert, Roman, Koeser, Vogt in van Doorn 2019, Urban tree mortality: a literature review, Arboriculture &amp; Urban Forestry 45(5)</a> za umrljivost sadik. Sajenje: tržna cena. Odvoz lesa: cenik ljubljanskih ponudnikov. Chojnacky idr. 2014 za suho maso. Council of Tree and Landscape Appraisers, Guide for Plant Appraisal, 9. izdaja (2000) za prilagojeni presek.'],
    oVrednost: 'Modelni izračun. Z metodo CAVAT ocenimo vrednost drevesa za skupnost, ki je pri velikih drevesih višja od cene enako velikega drevesa iz drevesnice. Cena enote je iz britanskih drevesnic in za Slovenijo ni umerjena. Tečaj in cena enote veljata na dan 12. 12. 2026.',
  },
  modelZda: 'model ZDA ',
  metoda: {
    visina: 'višina najvišje točke nad tlemi, osamljene točke so izločene',
    sirina: 'povprečje največje širine in širine pravokotno nanjo',
    dbh: 'krog na rezu debla 1,25 do 1,35 m nad tlemi',
    dbhOcena: 'na 1,3 m ni merljiv, vrednost je ocena',
    dbhBrez: 'na 1,3 m ni merljiv',
    krosnja: 'spodnja meja strnjene krošnje',
    projekcija: 'mreža 0,1 m, zapolnjen zunanji obris',
    ogljik: 'enačba biomase iz prsnega premera',
    co2: 'prirastek premera 0,5 do 1,0 cm na leto',
    kisik: (a, b) => `prirastek ogljika krat 32/12, to je ${a} do ${b} letne porabe enega človeka`,
    voda: 'projekcija krošnje krat 0,5 do 2 L na m²',
    pm10: 'hitrost usedanja krat koncentracija na Bežigradu, brez deževnih dni',
    pm25: (lai) => `hitrost usedanja pri vetru 1 m/s, ${lai} m² listov na 1 m² tal pod krošnjo (iz literature, posnetek je zimski)`,
    dez: 'delež dežja, ki ga krošnja zadrži, ko je olistana',
    prostornina: 'vsota 16 vodoravnih rezin krošnje',
    asimetrija: 'odmik težišča krošnje od vznožja debla',
    vitkost: 'višina drevesa, deljena s prsnim premerom. Nižja vrednost pomeni bolj čokato in stabilno drevo.',
    rpz: '12 premerov debla, največ 15 m (britanski standard za drevesa ob gradnji BS 5837)',
  },
  formula: {
    ogljik: 'spodnja meja: biomasa × 0,8 × (1 + R) × 0,47. R = exp(−1,4485 − 0,03476 · ln d1,3) je razmerje med maso korenin in nadzemnega dela. Zgornja meja: biomasa × 1,26 × 0,50.',
    co2: 'razlika ogljika pri prsnem premeru d1,3 in d1,3 + prirastek, krat 44/12. Prirastek premera 0,5 do 1,0 cm na leto.',
    kisik: 'letni prirastek ogljika × 32/12',
    pm10: 'zajem = Vd · C · A · t. Vd = 0,0064 m/s · (BAI + LAI) / (BAI + 6), na m² projekcije krošnje. Polovični ponovni dvig delcev je že vštet.',
    pm25: 'zajem = Vd · C · A · LAI · t · (1 − 0,015). Vd = 0,03 cm/s na m² listne površine pri vetru 1 m/s. Brez listov model drobnih delcev ne računa.',
    dez: 'izločeni so dnevi z vsaj 1 mm padavin: 58 od 184 dni od maja do oktobra in 52 od 181 dni od novembra do aprila',
    dezDelez: 'Delež iz meritev na javorju in lipi. Ni izračunan iz mer tega drevesa. V močnem nalivu je manjši.',
  },
  lai: 'vrednost iz literature za vrsto, olistanost je navidezna',
  staroDrevo: 'Premer debla je zunaj območja enačbe. Staro drevo lahko prirašča počasneje od predpostavke, zato je prava vrednost verjetneje v spodnjem delu razpona.',
  hlapne: 'Izopren in monoterpeni so hlapne organske spojine. Ob dušikovih oksidih iz prometa in močnem soncu prispevajo k nastanku prizemnega ozona.',
  metodeMere: 'Kako so izmerjene mere',
  metodeOcene: 'Kako so izračunane ekološke ocene',
  metodeDelci: (lai) => `Prašni delci: hitrost usedanja po modelu i-Tree (ameriški model za koristi mestnih dreves), koncentracije z merilnega mesta Ljubljana Bežigrad, dnevi s padavinami izločeni. Drevesa so posneta pozimi brez listja, zato je poletna olistanost modelirana. Indeks listne površine ${lai} je vrednost iz literature za to vrsto. Kontrola z enačbo Nowak 1996 (i-Tree) iz višine in širine krošnje da pri teh drevesih 1,3- do 2,7-krat višje vrednosti, zato uporabljamo vrednost iz literature. Poletni posnetek jo bo nadomestil z izmerjeno.`,
};

// Pot sence in koreninska cona na tlorisu (js/senca.js)
export const SENCA = {
  namig: 'Senca je izračunana za Ljubljano iz 16 vodoravnih rezin krošnje. Olistanost je navidezna, drevo je posneto pozimi.',
  datumi: { jun: '21. junij', mar: '21. marec', dec: '21. december' },
  datumiKratko: { jun: '21. 6.', mar: '21. 3.', dec: '21. 12.' },
  animiraj: 'Predvajaj dan',
  ustavi: 'Ustavi',
  izpis: (ura, datum, m2, dol, kot) => `Ob ${ura} (${datum}) · senca okoli ${m2} m² · dolžina ${dol} m · sonce ${kot}° nad obzorjem`,
  podObzorjem: (ura, datum) => `Ob ${ura} (${datum}) je sonce pod obzorjem.`,
  legenda: 'Celodnevna senca: svetlo 1 do 3 ure, srednje 4 do 7 ur, temno 8 ur ali več.',
  korenineOznaka: (r, a) => `polmer ${r} m · ${a} m²`,
};

export const VEJICA = {
  podpis: 'List in plod, botanična tabla 1:1',
  rod: 'ilustracija rodu, vrsto določimo na terenu',
  samoRod: ['t003', 't004'],
  // t005: na vejici je kostanj namesto bukovega žira (Janov pregled 13. 12. 2026), zato se ne kaže do nove risbe
  skrite: ['t005'],
  alt: (ime) => `${ime}: list, vejica in plod, botanična ilustracija`,
};

// Prerez po višini iz 3D oblaka (js/rezina.js)
export const REZINA = {
  naslov: 'Prerez po višini',
  oznaka: 'iz 3D oblaka točk',
  uvod: 'Prerez drevesa na izbrani višini. Pokaže preseke debla in vej, širino krošnje po višini in kam je krošnja pomaknjena.',
  odpri: (v) => `Odpri prerez (${v})`,
  nalagam: 'Nalagam oblak …',
  napaka: 'Oblaka ni bilo mogoče naložiti.',
  namig: 'Desno je prerez od zgoraj, sever je zgoraj. Rjavo so preseki debla in vej, zeleno drobne vejice, svetla ploskev je obris cele krošnje. Krogi so razdalje od debla. Rdeča puščica kaže, kam je krošnja na tej višini pomaknjena. Skener vidi samo površino, zato so preseki risani nekoliko poenostavljeno.',
  pot: 'pot težišča',
  sirina: 'širina krošnje',
  najvec: 'največ',
  premer: 'premer',
  legenda: [
    ['pot', 'Pot težišča.', 'Sredina vej na vsaki višini. Kjer zavije od osi debla, je krošnja tam pomaknjena v tisto stran.'],
    ['os', 'Os debla', 'iz vznožja navpično navzgor.'],
    ['sir', 'Širina krošnje', 'na vsaki višini. Temni stolpec je izbrana višina.'],
    ['rez', 'Rez.', 'Povleci po drevesu ali uporabi drsnik.'],
  ],
  mere: ['Višina reza', 'Najdaljša veja od osi debla', 'Krošnja je tu pomaknjena', 'Širina krošnje na tej višini', 'Premer debla'],
  pas: (d) => `pas ±${d} m`,
  krog: 'krog, prilagojen točkam lubja',
  brezSkrajnih: 'brez skrajnih 5 % točk',
  prazno: 'ni točk',
  vOsi: 'ni pomaknjena',
};

// Metode mer iz drevo.json so zapisane za skripte (angleške kratice, »minus«, podpičja). Na strani se pokaže slovenski zapis (pregled besedila 13. 12. 2026).
// Ključ je izvorni zapis v drevo.json. Če ga skripta spremeni, se pokaže izvorni zapis, očiščen s cisti().
const METODE_SL = {
  'najvišja točka oblaka po vokselu 1,5 cm in SOR filtru (k = 10, 2 sigma) minus tla (0,1. percentil z)':
    'Višina najvišje točke oblaka nad tlemi. Oblak je zredčen na 1,5 cm, osamljene točke so izločene s filtrom SOR (k = 10, 2 sigma). Tla so 0,1. percentil višin točk.',
  'povprečje največje širine in širine pravokotno nanjo (12 smeri po 15°, 0,5.-99,5. percentil)':
    'Povprečje največje širine krošnje in širine pravokotno nanjo. Širine so izmerjene v 12 smereh po 15°, brez skrajnih 0,5 % točk na obeh straneh.',
  'Kåsa krog na rezu 1,25-1,35 m oblaka _clean (iterativno obrezovanje); več debel: ekvivalentni premer':
    'Krog, prilagojen točkam lubja na rezu 1,25 do 1,35 m nad tlemi (metoda Kåsa) v očiščenem oblaku. Oddaljene točke so izločene v več korakih. Pri več deblih je to premer kroga z enakim skupnim presekom.',
  'ni merljiv — razvejitev/razrast pod 1,3 m: največja gruča v rezu 1,2-1,4 m [0.98, 0.92] m brez krožnega prereza (RANSAC delež inlierjev 0.19), ob njej tanjša debla':
    'Ni merljiv. Deblo se razrase pod 1,3 m. Največja skupina točk na rezu 1,2 do 1,4 m meri 0,98 × 0,92 m in nima okroglega prereza (krog po metodi RANSAC zajame samo 19 % točk). Ob njej so tanjša debla.',
  'ni merljiv — krošnja sega do tal: v rezu 1,2-1,4 m je 9 gruč (veje in listje), največja [2.0, 1.73] m brez krožnega prereza (RANSAC delež inlierjev 0.07)':
    'Ni merljiv. Krošnja sega do tal. Na rezu 1,2 do 1,4 m je 9 skupin točk (veje in listje). Največja meri 2,0 × 1,73 m in nima okroglega prereza (krog po metodi RANSAC zajame samo 7 % točk).',
  'deblo se razcepi med 1,1 in 1,5 m. Krog (Kåsa in RANSAC) na najožjem mestu pod razcepom, rezi 0,5 do 0,9 m oblaka _clean':
    'Deblo se razcepi med 1,1 in 1,5 m. Premer je krog (metodi Kåsa in RANSAC) na najožjem mestu pod razcepom, na rezih 0,5 do 0,9 m nad tlemi v očiščenem oblaku.',
  'debla v oblaku ni mogoče ločiti (veje do tal). Groba ocena iz širine krošnje 6 do 7 m, sredina razpona. Preveri s trakom':
    'Debla v oblaku ni mogoče ločiti, ker veje segajo do tal. Groba ocena iz širine krošnje 6 do 7 m, vzeta je sredina razpona. Preverimo jo z merilnim trakom.',
  'spodnja meja strnjene krošnje: prvi pas 0,25 m, kjer 95. percentil polmera preseže max(0,9 m, 3 × d1,3); konservativno':
    'Spodnja meja strnjene krošnje. To je prvi pas po 0,25 m od tal navzgor, v katerem polmer krošnje (95. percentil) preseže 0,9 m in trikratni prsni premer. Meja je ocenjena previdno.',
  'mreža 0,1 m, zaprtje 7 × 7, zapolnjen zunanji obris (blizu konkavne ovojnice)':
    'Točke krošnje na mreži 0,1 m. Vrzeli so zaprte z oknom 7 × 7 celic, zunanji obris je zapolnjen. Ploskev je blizu konkavne ovojnice.',
  'število točk v .laz; web = vokselsko redčenje':
    'Število točk v datoteki .laz. Za prikaz na spletu je oblak zredčen na mrežo kock.',
  'IoU silhuet (prag < 245, morfološko zapiranje); predloga je izpeljana iz istega oblaka, zato je visoka':
    'Prekrivanje obrisov risbe in oblaka (IoU). Predloga risbe je izpeljana iz istega oblaka, zato je ujemanje visoko.',
  'Predhodna določitev po spominu (GIS); natančna vrsta (lipa/lipovec oz. ostrolistni/gorski javor) bo potrjena na terenu.':
    'Vrsta je določena predhodno (GIS). Natančno vrsto potrdimo na terenu.',
  'Enačbe biomase so gozdne in severnoameriške; ob QSM obdelavi zimskega skena jih zamenja izmerjeni volumen lesa. Poletni LAI je modeliran (navidezno olistano za demo), dokler park ni ponovno poskeniran poleti z listi. Zdravje, poškodbe in obrezovanje niso upoštevani; nadomestna vrednost v EUR je orientacijska.':
    'Enačbe biomase so narejene za gozdna drevesa v Severni Ameriki. Ko zimski posnetek obdelamo z modelom QSM, jih nadomesti izmerjeni volumen lesa. Poletna olistanost je modelirana, dokler parka ne posnamemo poleti. Zdravje, poškodbe in obrezovanje niso upoštevani. Nadomestna vrednost v evrih je okvirna.',
};
const OCENE_SL = (lai) => `Nadzemna suha biomasa po Chojnacky idr. 2014. Pri zimskem posnetku jo lahko nadomesti volumen lesa iz modela QSM. Spodnja meja ogljika: biomasa × 0,8 × (1 + R) × 0,47, R = exp(−1,4485 − 0,03476 · ln d1,3) je razmerje med maso korenin in nadzemnega dela. Zgornja meja: biomasa × 1,26 × 0,50. CO₂ = ogljik × 44/12. Letna vezava iz prirastka premera 0,5 do 1,0 cm na leto, kisik = ogljik × 32/12, primerjava s porabo enega človeka 0,84 kg na dan (307 kg na leto). Izhlapevanje na vroč dan: projekcija krošnje × 0,5 do 2 L na m², energija 2,45 MJ na liter. Prestrezanje dežja: 25 do 40 % padavin na krošnjo od maja do oktobra (Ljubljana, ARSO, 780 mm) in 5 do 10 % od novembra do aprila (580 mm). Poletna olistanost je modelirana (indeks listne površine ${lai}), ker je oblak posnet pozimi, decembra 2026.`;
export function metodaSl(t) {
  const s = String(t ?? '');
  if (METODE_SL[s]) return METODE_SL[s];
  const m = s.match(/^Nadzemna suha biomasa po Chojnacky.*vrstni LAI = (\d+)[.,](\d)\)/s);
  if (m) return OCENE_SL(`${m[1]},${m[2]}`);
  return s;
}
