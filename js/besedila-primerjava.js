// Besedila primerjave dreves (js/primerjava.js). Ločena datoteka, da se naložijo šele s primerjavo in ne štejejo v začetni prenos.

// Primerjava dveh dreves v istem merilu (js/primerjava.js)
export const PRIMERJAVA = {
  naslov: 'Primerjava v merilu 1:100',
  oznaka: 'štiri drevesa ob isti talni črti',
  izberi: 'Drugo parkovno drevo',
  pogled: 'Pogled',
  naris: 'Naris 1:100',
  tloris: 'Tloris 1:100',
  kolicina: 'Količina',
  brez: 'ni ocene',
  brezKratko: 'ni ocene',
  razmerje: 'Razmerje',
  enoteKratko: { o2: 'kg na leto', pm10: 'g na leto', dez: 'm³ na leto', eur: '€ na leto', co2: 't', nad: '€', aln: '€' },
  clovek: 'človek 1,75 m',
  // časovne oznake pod drevesi: a glavno drevo strani, b drugo parkovno drevo, c hrast 10 let, d sadika
  cas: { a: 'odraslo parkovno', b: 'v parku', c: '10 let po sajenju', d: 'pravkar posajeno' },
  zavihki: { b: '1. Izbrano drevo', c: '2. Hrast 10 let', d: '3. Sadika lipe' },
  zavihkiOpis: 'Primerjalno drevo',
  nazaj: 'Prejšnje drevo',
  naprej: 'Naslednje drevo',
  izbrano: 'Izberi za izračun nadomestitve',
  merilo: (n) => `Vse risbe so v istem merilu, na tem zaslonu približno 1:${n}. Risbe 1:100 so v prenosih kot PDF.`,
  opomba: 'Ekološke in ekonomske številke so sredine razponov in modelne ocene. Poletna olistanost je navidezna, drevesa so posneta pozimi. Hrast (10 let) in sadika lipe sta modelni drevesi. Pri sadiki je vrednost strošek sadike in sajenja.',
  dbhOcenjen: (ime) => `${ime}: premer debla je ocenjen, zato sta vrednost in ogljik oceni.`,
  sajenje: 'strošek sajenja in sadike',
  // rodilnik imena drevesa (krošnja rdečega hrasta)
  rodilnik: { 'rdeci-hrast': 'rdečega hrasta', breza: 'breze', lipa: 'lipe', javor: 'javorja', bukev: 'bukve', oreh: 'oreha' },
  ozKg: (kg) => `oziroma ${kg} kg`,
  vrstice: [['h', 'Višina', 'm', 1], ['k', 'Krošnja', 'm²', 0], ['dez', 'Zadržani dež', 'm³ na leto', 0], ['co2', 'Shranjeni CO₂', 't', 1], ['o2', 'Kisik', 'kg na leto', 0], ['pm10', 'Ujeti prašni delci', 'g na leto', 0], ['eur', 'Letne storitve', '€ na leto', 0], ['nad', 'Nadomestitev z mladimi drevesi', '€', 0], ['aln', 'Koliko je vredno to drevo', '€', 0]],
  // vrstica nadomestitve: število mladih dreves in koliko jih je treba posaditi (Jan, 12. 12. 2026). CAVAT ostane samo v pogledu »Podrobno«.
  nadSadik: (n, pos) => `${n} ${n === 1 ? 'mlado drevo' : n === 2 ? 'mladi drevesi' : n <= 4 ? 'mlada drevesa' : 'mladih dreves'}`,   // samo število dreves, ki na koncu zrastejo; število posajenih ostane v izračunu stroška (Jan, 13. 12. 2026)

  // pasica »Koliko dreves nadomesti to drevo?«
  pasica: 'Koliko dreves nadomesti to drevo?',
  merilaOpis: 'Merilo primerjave',
  // strokovni pogled: okno »Formula in viri« ob vsaki vrstici primerjave (Jan, 13. 12. 2026)
  fOpis: 'Formula in viri', fZapri: 'Zapri', fKaj: 'Kaj se primerja', fFormula: 'Formula', fVhod: 'Vhodne mere', fVrednosti: 'Vrednosti', fRazmerje: 'Razmerje', fViri: 'Viri',
  fPremer: 'prsni premer', fKrosnja: 'krošnja', fVisina: 'višina', fOcena: 'ocena', fModel: 'modelno drevo', fRazpon: 'razpon', fDo: 'do', fBrezRazpona: 'modelna vrednost, brez razpona',
  fPosajenih: (n) => `posajenih ${n}, ker se približno tretjina sadik ne prime`,
  fModelIme: 'Modelni drevesi', fModelOpis: 'Hrast (10 let) in sadika lipe nista posneti drevesi. Njune mere so privzete, vrednosti so izračunane z istimi enačbami kot za parkovna drevesa.',
  fIzracun: 'Izračun po korakih', fPostopek: 'Kako je nastal model', fKontrola: 'Kontrola.', fOdstopanje: 'odstopanje', fVelikoOdstopanje: 'Veliko odstopanje, vrednost je groba.',
  fObcutljivost: 'Občutljivost.', fIzmerjeno: 'Izmerjeno:', fLiteratura: 'Iz literature:', fIzModela: 'Iz modela:',
  fSkripte: [
    { id: 'ogrodje', vzorec: /gemini_drevo_v2(?:\.py)?(?: 2026)?/g, ime: 'skripta za botanično natančno drevo', naslov: 'Skripta za botanično natančno drevo',
      html: '<p>Skripta zgradi tridimenzionalno ogrodje vej, kot bi drevo zraslo samo. Veje ne nariše po predlogi, ampak jih pusti rasti po pravilih, ki veljajo za živo drevo.</p>'
    + '<h4>Kaj dobi</h4><ul><li>obris drevesa v merilu 1:100 (višina in širina krošnje)</li><li>premer debla</li><li>vrsto drevesa z njenimi koti vej, razvejanostjo in debelino konic</li></ul>'
    + '<h4>Kako raste</h4><ol>'
    + '<li><b>Deblo.</b> Zvezna os od tal do vrha krošnje.</li>'
    + '<li><b>Boj za svetlobo.</b> Vsak brst meri, koliko svetlobe dobi. Senca se širi navzdol po prostoru, razdeljenem na kocke. Veja, ki dobi premalo svetlobe za svojo velikost, odpade, zato je notranjost krošnje prazna kot pri pravem drevesu.</li>'
    + '<li><b>Delitev hrane.</b> Na vsakem razcepu dobi več tista veja, ki ima več svetlobe. Tako nastane nekaj debelih ogrodnih vej in ne šop enakih tankih.</li>'
    + '<li><b>Smer in koti.</b> Veja raste naprej, proti svetlobi in navzgor. Koti odganjanja so vzeti iz meritev pravih dreves, za vsako vrsto posebej.</li>'
    + '<li><b>Drobne vejice.</b> Zunanji plašč krošnje se zapolni s kratkimi poganjki.</li>'
    + '<li><b>Debelina.</b> Presek veje pod razcepom je približno vsota presekov vej nad njim (cevni model). Deblo se tako ujema s tisoči konic.</li>'
    + '<li><b>Listje.</b> Na olistane poganjke se namesti vsak list posebej: v pravi velikosti za vrsto, v pravem zaporedju ob poganjku in z upoštevanjem sence drugih listov. Listna površina je seštevek teh listov.</li></ol>'
    + '<h4>Na čem je umerjena</h4><p>Na izmerjenih 3D modelih pravih dreves iz laserskih skenov: 15 gozdnih in 9 mestnih bukev ter drevesih devetih mestnih vrst in na mestnih drevesih iz Münchna (zbirka TreeML).</p>'
    + '<h4>Česa ne zna</h4><p>Ogrodje je verjeten primerek vrste, ni posnetek določenega drevesa. Zato sta Hrast (10 let) in Sadika lipe označena kot modelni drevesi, njune vrednosti pa imajo kontrolo z drugo metodo.</p>'
    + '<h4>Viri</h4><p>Palubicki idr. 2009, samoorganizirajoča rast dreves. Runions idr. 2007. Borchert in Honda 1984, delitev virov. Shinozaki idr. 1964, cevni model. Mattheck 1991, mehanika dreves. Yazdi idr. 2024, TreeML.</p>' },
    { id: 'listje', vzorec: /modeliraj_mladi_drevesi_3d\.py|mladi_drevesi_3d\.json/g, ime: 'skripta za listje in mere modela', naslov: 'Skripta za listje in mere modela',
      html: '<p>Skripta iz risbe 1:100 naredi tridimenzionalen model mladega drevesa in ga izmeri. Uporablja se za Hrast (10 let) in Sadiko lipe.</p>'
        + '<h4>Kako dela</h4><ol>'
        + '<li><b>Obris.</b> Iz končne risbe 1:100 izlušči obris krošnje in debla v točnem merilu, da se model prostorsko ujema z risbo.</li>'
        + '<li><b>Ogrodje.</b> Skripta za botanično natančno drevo v ta obris zraste veje.</li>'
        + '<li><b>Mere lesa.</b> Sešteje valje ogrodja: volumen lesa, površino lubja in biomaso (volumen krat gostota lesa).</li>'
        + '<li><b>Listje.</b> Na olistane poganjke namesti posamezne liste v velikosti in zaporedju vrste. Listi v senci drugih so redkejši.</li>'
        + '<li><b>Listna površina.</b> Sešteje ploskve vseh listov in jih deli s projekcijo krošnje. To je indeks listne površine (LAI).</li>'
        + '<li><b>Kontrola.</b> Listno površino preveri z dvema neodvisnima ocenama: po preseku debla pod krošnjo (Huberjevo razmerje) in po enačbi za mestna drevesa (Nowak 1996).</li></ol>'
        + '<h4>Česa ne zna</h4><p>Model je verjeten primerek vrste pri danih merah. Mere (višina, krošnja, premer) so privzete, niso izmerjene na drevesu.</p>'
        + '<h4>Viri</h4><p>Shinozaki idr. 1964, cevni model. Nowak 1996, listna površina mestnih dreves. Chojnacky idr. 2014, biomasa.</p>' },
    { id: 'qsm', vzorec: /qsm_volumen_in_bai_gis\.py/g, ime: 'skripta za model lesa iz oblaka točk', naslov: 'Skripta za model lesa iz oblaka točk (QSM)',
      html: '<p>Skripta iz zimskega laserskega posnetka sestavi deblo in veje iz kratkih valjev. Tak model se imenuje QSM. Iz njega se izmeri volumen nadzemnega lesa (deblo in vse veje) brez enačb po premeru.</p>'
        + '<p><b>Izrazje.</b> To ni debeljad, ki v gozdarstvu šteje le les, debelejši od 7 cm, in ne lesna zaloga, ki je vsota volumnov dreves s prsnim premerom d1,3 vsaj 10 cm na hektar. Volumen nadzemnega lesa vključuje še tanke veje, zato je večji od debeljadi istega drevesa.</p>'
        + '<h4>Kako dela</h4><ol>'
        + '<li><b>Tla in redčenje.</b> Določi višino tal in oblak lesa zredči na eno točko na 1,5 cm.</li>'
        + '<li><b>Povezava točk.</b> Vsako točko poveže z najbližjimi sosedi, da nastane mreža po površini debla in vej.</li>'
        + '<li><b>Pot od tal.</b> Za vsako točko izmeri razdaljo po mreži od vznožja debla in drevo razreže na pasove po 10 cm te razdalje.</li>'
        + '<li><b>Odseki.</b> Skupina povezanih točk v pasu je en odsek veje. Odsek se pripne na odsek pod sabo, tako nastane razvejano drevo.</li>'
        + '<li><b>Polmer.</b> Točkam odseka prilagodi krog. To je zanesljivo samo pri deblu in debelih vejah, pri 1 do 4 % odsekov. Drugod polmer določi cevni model: presek veje je sorazmeren skupni dolžini vej nad njo, umerjeno na izmerjeni prsni premer.</li>'
        + '<li><b>Omejitev.</b> Veja ne sme biti debelejša od veje, iz katere raste. To prepreči, da bi šum napihnil drobne veje.</li>'
        + '<li><b>Seštevek.</b> Volumen in površina lubja sta vsoti valjev. Biomasa je volumen krat gostota lesa vrste.</li></ol>'
        + '<h4>Česa ne zna</h4><p>Posnetek je zimski, zato listja ne vidi. Drobne vejice, tanjše od nekaj centimetrov, so ocenjene. Trohnobe in duplin v deblu ne zazna, zato je volumen lesa zgornja meja. Ker polmere vej skoraj povsod določa cevni model in ne meritev, je volumen lesa ocena. Eksponent cevnega modela (0,5) je privzet iz teorije, ni umerjen na teh drevesih: pri 0,45 ima rdeči hrast 34 % več lesa, pri 0,55 pa 20 % manj. Debelina pasov (8 ali 12 cm) spremeni izid za manj kot 2 %.</p>'
        + '<h4>Viri</h4><p>Raumonen idr. 2013. Hackenberg idr. 2015. Xu idr. 2007. Primerjava z enačbo Chojnacky idr. 2014.</p>' },
    { id: 'razponi-park', vzorec: /razponi_parkovna_drevesa\.py/g, ime: 'skripta za razpone parkovnih dreves', naslov: 'Skripta za razpone parkovnih dreves',
      html: '<p>Skripta vsako mero parkovnega drevesa izračuna na več načinov. Razpon je od najmanjšega do največjega izida.</p>'
        + '<h4>Kaj primerja</h4><ul>'
        + '<li><b>Višina:</b> najvišja točka po filtru, 99,5. percentil in najvišja surova točka.</li>'
        + '<li><b>Projekcija krošnje:</b> mreže 5, 10 in 20 cm, z zapolnitvijo lukenj in brez nje.</li>'
        + '<li><b>Prsni premer:</b> odstopanje točk od prilagojenega kroga in premer iz modela lesa.</li>'
        + '<li><b>Prostornina krošnje:</b> 16 rezin, kocke 25 cm, alfa oblika in konveksna ovojnica.</li>'
        + '<li><b>Biomasa in CO₂:</b> volumen lesa iz oblaka krat gostota proti enačbi po premeru.</li>'
        + '<li><b>Listna površina:</b> razpon vrste iz literature, ker je posnetek zimski. Iz nje sledita razpona za prah in dež. Kontrola z enačbo Nowak 1996, ki jo uporablja i-Tree in računa iz višine in širine krošnje, da pri vseh šestih drevesih 1,3- do 2,7-krat višji LAI od literature. Zato velja razpon iz literature, enačba je zgornja meja.</li>'
        + '<li><b>Zaščitna cona korenin:</b> 12 prsnih premerov, največ 15 m, iz razpona premera.</li>'
        + '<li><b>Senca:</b> ure sence 21. junija v Ljubljani pri najredkejši in najgostejši krošnji.</li></ul>'
        + '<h4>Kaj razpon pomeni</h4><p>Razpon pokaže, koliko je izid odvisen od izbire metode. Ni statistični interval zaupanja.</p>'
        + '<p><b>Česa razpon ne zajema.</b> Hitrosti usedanja delcev (odvisna od vetra), nihanja koncentracij med leti, letnega prirastka debla in gostote lesa. Preizkusni izračun Monte Carlo, ki te vhode zajame, da pri PM10 nekajkrat širši razpon. Pri evrih je razpon odvisen skoraj samo od privzetega letnega prirastka, zato ga najbolj izboljšajo izvrtki ali ponovni posnetek.</p>' },
    { id: 'razponi-model', vzorec: /razponi_modelni_drevesi\.py/g, ime: 'skripta za razpone modelnih dreves', naslov: 'Skripta za razpone modelnih dreves',
      html: '<p>Skripta za Hrast (10 let) in Sadiko lipe izračuna razpone, izračun po korakih, kontrole in občutljivost, ki jih kaže to okno.</p>'
        + '<h4>Od kod razponi</h4><ul>'
        + '<li><b>Listna površina:</b> tri ocene: 3D model, presek debla pod krošnjo in enačba Nowak 1996. Iz nje sledita prah in dež.</li>'
        + '<li><b>CO₂:</b> spodnja in zgornja meja enačbe po premeru ter biomasa iz volumna 3D ogrodja.</li>'
        + '<li><b>Kisik:</b> počasnejši in hitrejši letni prirastek premera iz literature za mlada mestna drevesa.</li>'
        + '<li><b>Letne storitve:</b> razpona vezave CO₂ in zajema drobnih delcev krat ceni.</li>'
        + '<li><b>Prepustnost svetlobe:</b> žarki skozi 3D krošnjo pri višinah sonca od 20° do 68°.</li></ul>'
        + '<h4>Kaj ostane nespremenjeno</h4><p>Zneski nadomestitve in vrednosti so določeni ročno in jih skripta ne prepisuje.</p>' },
  ],
  fRazmerjeOpomba: 'Razpon razmerja je največji možni: spodnja meja enega drevesa proti zgornji meji drugega. Ker oceni uporabljata iste enačbe, se napaki delno izničita in je dejanski razpon ožji.',
  natIzmerjeno: 'izmerjeno iz oblaka točk', natRazpon: (p) => `razpon ±${p} % okoli vrednosti`,
  natL3: 'izmerjeno ali do ±10 %', natL2: 'do ±30 %', natL1: 'več kot ±30 %',
  animPokazi: 'Pokaži animacijo', animSkrij: 'Skrij animacijo',
  csvGumb: 'Izvozi primerjavo (CSV)', pdfGumb: 'Presoja poseka (PDF)',
  tisk: { naslov: 'Presoja poseka in nadomestitve', pod: (id, datum) => `Drevo ${id}. Popis iz 3D laserskega skena. Izpis ${datum}.`, risba: 'Risba v merilu 1:100 na zaslonu, tu pomanjšana.',
    mere: 'Mere iz skena', visina: 'Višina', sirina: 'Širina krošnje', projekcija: 'Tla pod krošnjo', premer: 'Prsni premer', prostornina: 'Prostornina krošnje',
    daje: 'Kaj drevo daje', o2: 'Kisik na leto', prah: 'Ujeti prašni delci na leto', dez: 'Zadržani dež na leto', eur: 'Letne storitve', co2: 'Shranjeni CO₂ (zaloga)',
    koliko: 'Koliko mladih dreves danes da toliko kot to drevo', poMerilu: 'Po merilu', cOpis: (h) => `${h} m, 10 let po sajenju`, dOpis: (h) => `${h} m, ob sajenju`, brez: 'ni podatka',
    merila: { krosnja: 'Senca krošnje', kisik: 'Kisik na leto', prah: 'Ujeti drobni delci na leto', co2: 'Shranjeni CO₂' },
    kolikoOpomba: 'Toliko mladih dreves bi potrebovali danes. Posajena drevesa rastejo, vendar enako senco in hlad dajo šele čez nekaj desetletij.',
    nadomestitev: 'Nadomestitev po dunajskem pravilu', nadN: 'Nadomestna drevesa', nadPos: 'Posaditi je treba', posajenih: (n) => `${n} sadik, ker se približno tretjina ne prime`,
    nadEur: 'Strošek poseka in zasaditve', vrednost: 'Cena enako debelega drevesa po ceniku drevesnic', okoli: 'okoli',
    nadOpomba: 'Dunajski zakon o varstvu dreves zahteva eno sadiko z obsegom 16 do 18 cm na vsakih začetih 15 cm obsega debla. V Sloveniji takega pravila ni, tu je uporabljeno kot primer dobre prakse. Zneski vključujejo DDV.',
    okvir: 'Za izračune je privzeto zdravo drevo. V oklepajih so razponi ocen.',
    viri: 'Viri: Chojnacky idr. 2014 (biomasa), i-Tree (kisik, prašni delci), ARSO (padavine, zrak), UBA 2025 in Defra 2025 (cene), Wiener Baumschutzgesetz § 6, ceniki drevesnic 12. 12. 2026. Formule in viri za vsako številko so v pogledu Podrobno.' },
  csv: { kolicina: 'Količina', enota: 'Enota', vrsta: 'Vrsta podatka', min: 'najmanj', max: 'največ', razmerje: 'Razmerje', formula: 'Formula', viri: 'Viri', datum: 'Izvoženo',
    opomba: 'Hrast (10 let) in sadika lipe sta modelni drevesi.',
    vrste: { h: 'mera', k: 'mera', dez: 'letna količina', co2: 'zaloga', o2: 'letna količina', pm10: 'letna količina', eur: 'letna količina', nad: 'enkratni znesek', aln: 'enkratni znesek' } },
  formule: {
    h: { kaj: 'Višina drevesa od tal do najvišje točke.', formula: 'Parkovna drevesa: višina najvišje točke oblaka nad tlemi, osamljene točke so izločene. Modelni drevesi: privzeta višina.' },
    k: { kaj: 'Površina tal pod krošnjo (projekcija krošnje).', formula: 'Parkovna drevesa: mreža 0,1 m, zapolnjen zunanji obris oblaka. Modelni drevesi: krog s privzetim premerom krošnje, π · d² / 4.' },
    dez: { kaj: 'Letna količina padavin, ki ostane na krošnji in ne pride do tal.', formula: 'projekcija krošnje × (poletne padavine 780 mm × prestrezanje 25 do 40 % + zimske padavine 580 mm × prestrezanje 5 do 10 %) × (LAI / 5,0)^0,35. Deleža sta iz meritev na javorju in lipi in nista izračunana iz mer tega drevesa.', viri: ['HESS19'] },
    co2: { kaj: 'Zaloga: ogljik, ki ga drevo danes hrani v lesu in koreninah, izražen kot CO₂. Ni letna količina.', formula: 'Enačba po premeru: ln(biomasa kg) = b0 + b1 · ln(d1,3 v cm). Parkovna drevesa še neodvisno iz zimskega skena: volumen nadzemnega lesa iz modela QSM × gostota lesa (hrast in bukev 560, oreh 530, javor 520, breza 510, lipa 420 kg/m³). Razpon sega od nižje do višje od obeh ocen. Ogljik: biomasa × 0,8 × (1 + R) × 0,47 do biomasa × 1,26 × 0,50, R je razmerje med maso korenin in nadzemnega dela. CO₂ = ogljik × 44/12.', viri: ['CHJ14', 'ITREE'] },
    o2: { kaj: 'Letna količina: kisik, ki ga drevo neto sprosti v enem letu rasti.', formula: 'letni prirastek ogljika × 32/12. Prirastek ogljika je razlika pri prsnem premeru d1,3 in d1,3 + 0,5 do 1,0 cm. Človek porabi 0,84 kg kisika na dan.', viri: ['CHJ14', 'NOW07', 'NASA23'] },
    pm10: { kaj: 'Letna količina: prašni delci PM10, ki se v enem letu usedejo na liste in veje. Merilo »Prah« v pasici šteje samo drobne delce PM2,5.', formula: 'zajem = Vd · C · A · t. Vd = 0,0064 m/s · (BAI + LAI) / (BAI + 6) na m² projekcije krošnje, C je koncentracija na merilnem mestu Ljubljana Bežigrad, dnevi z vsaj 1 mm padavin so izločeni. PM2,5: Vd = 0,03 cm/s na m² listne površine, kar velja za veter okoli 1 m/s. Bežigrad na odprtem meri povprečno 1,3 m/s, v krošnji parka piha šibkeje, zato je uporabljen previdnejši 1 m/s. Pri 1,3 m/s bi bil zajem PM2,5 okoli 60 % večji. Avto: 15,7 mg PM2,5 na km.', viri: ['HIR22', 'ARSO24', 'NOW06', 'NOW13', 'EMEP23'] },
    eur: { kaj: 'Letna količina: vrednost čistejšega zraka in letne vezave CO₂ v evrih. Vrednost drevesa ni všteta.', formula: 'zajeti PM2,5 × cena zdravstvene škode (Defra 2025, okoli 131 € na kg) + letna vezava CO₂ × 345 € na tono (UBA 2025, Konvencija 4.0, 1 % čiste časovne preference). Padavinska voda in hlajenje stavb nista všteta.', viri: ['UBA25', 'DEFRA25'] },
    nad: { kaj: 'Strošek zamenjave drevesa z mladimi drevesi, ki skupaj nadomestijo njegov obseg debla.', formula: 'število sadik = obseg debla / 15 cm, navzgor (pod 40 cm obsega pravilo ne velja). Posajenih = število / 0,70. Strošek = posajene × cena sadike (posajene in 5 let zalivane) + posek starega drevesa. Hrast (10 let): posek z odvozom 100 €. Sadika lipe: ena sadika in sajenje, brez zalivanja in poseka.', viriHtml: 'Ceniki drevesnic <a href="https://www.moga.eu/si/drevesa" rel="noopener" target="_blank">MOGA</a> in <a href="https://www.urbanodrevo.si/" rel="noopener" target="_blank">Urbano drevo</a>, prebrana 12. 12. 2026.' },
    aln: { kaj: 'Cena enako debelega drevesa po ceni, ki jo drevesnice zaračunajo za mlada drevesa. Ni tržna vrednost.', formula: 'cena na cm² × presek debla × 1,095 + (sajenje + zalivanje) × 1,22 + posek starega drevesa. Nad 75 cm premera prilagojeni presek po metodi CTLA. Sadika lipe: strošek sadike in sajenja. Hrast (10 let): privzeta modelna vrednost.', viriHtml: 'Ceniki drevesnic <a href="https://www.moga.eu/si/drevesa" rel="noopener" target="_blank">MOGA</a> in <a href="https://www.urbanodrevo.si/" rel="noopener" target="_blank">Urbano drevo</a>, prebrana 12. 12. 2026.' },
  },
  dihNaslov: 'Kisika je enemu človeku dovolj za',
  prahNaslov: 'Toliko drobnih delcev spusti avto na',
  prahZdravje: 'Drobni delci (PM2,5) pridejo globoko v pljuča.',
  dihLjudi: (n) => (n === '1,0' ? '1 leto' : `${n} leta`),
  dihMesecev: (n) => `${n} ${n === 1 ? 'mesec' : n === 2 ? 'meseca' : n <= 4 ? 'mesece' : 'mesecev'}`,
  dihDni: (n) => `${n} ${n === 1 ? 'dan' : n === 2 ? 'dneva' : n <= 4 ? 'dni' : 'dni'}`,
  merila: {
    krosnja: { gumb: 'Krošnja (senca)', za: 'enako senco krošnje', po: 'senci krošnje' },
    kisik: { gumb: 'Kisik', za: 'enako količino kisika na leto', po: 'kisiku na leto' },
    prah: { gumb: 'Prah', za: 'enako količino ujetih drobnih delcev', po: 'ujetih drobnih delcih' },
    co2: { gumb: 'CO₂', za: 'enako zalogo CO₂', po: 'zalogi CO₂' },
  },
  povedNaprej: (merilo, glavno, n, primerjanih) => `Za ${merilo} kot ta ${glavno} potrebuješ približno ${n} ${primerjanih}.`,
  povedNazaj: (primerjano, merilo, n, glavnim) => `1 ${primerjano} po ${merilo} ustreza približno ${n} ${glavnim}.`,
  niOcene: 'Za to merilo ni ocene.',
  ponovi: 'Ponovi',
  animOpis: 'Animacija: drevesa, ki nadomestijo izbrano drevo',
  dopisObris: (ime, m2) => `Črtkani krog je krošnja ${ime} (${m2} m²).`,
  dopisKrosnja: (krat, enot) => `Narisana je ena polna krošnja: ${enot}. Vseh je približno ${krat}-krat toliko.`,
  dopisBlok: (krat) => `Narisanih je 100 dreves. Vseh je približno ${krat}-krat toliko.`,
  // sklanjatve: im imenovalnik, toz za štetje [1, 2, 3 in 4, 5 in več], daj dajalnik s »tak« [1, 2, 3 in več]
  oblike: {
    'rdeci-hrast': { im: 'rdeči hrast', toz: ['rdeči hrast', 'rdeča hrasta', 'rdeče hraste', 'rdečih hrastov'], daj: ['takemu rdečemu hrastu', 'takima rdečima hrastoma', 'takim rdečim hrastom'] },
    breza: { im: 'breza', toz: ['brezo', 'brezi', 'breze', 'brez'], daj: ['taki brezi', 'takima brezama', 'takim brezam'] },
    lipa: { im: 'lipa', toz: ['lipo', 'lipi', 'lipe', 'lip'], daj: ['taki lipi', 'takima lipama', 'takim lipam'] },
    javor: { im: 'javor', toz: ['javor', 'javorja', 'javorje', 'javorjev'], daj: ['takemu javorju', 'takima javorjema', 'takim javorjem'] },
    bukev: { im: 'bukev', toz: ['bukev', 'bukvi', 'bukve', 'bukev'], daj: ['taki bukvi', 'takima bukvama', 'takim bukvam'] },
    oreh: { im: 'oreh', toz: ['oreh', 'oreha', 'orehe', 'orehov'], daj: ['takemu orehu', 'takima orehoma', 'takim orehom'] },
    'hrast-10let': { im: 'desetletni hrast', toz: ['desetletni hrast', 'desetletna hrasta', 'desetletne hraste', 'desetletnih hrastov'], daj: ['takemu desetletnemu hrastu', 'takima desetletnima hrastoma', 'takim desetletnim hrastom'] },
    sadika: { im: 'sadika lipe', toz: ['sadiko lipe', 'sadiki lipe', 'sadike lipe', 'sadik lipe'], daj: ['taki sadiki lipe', 'takima sadikama lipe', 'takim sadikam lipe'] },
  },
};

// botanična tabla vejice v kartici »O vrsti« (podatki/referenca/vejice/<id>-vejica.webp)
