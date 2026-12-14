# Digitalni dvojček parka: spletni demo

Statičen spletni pregledovalnik digitalnega dvojčka dreves v parku: 3D oblak točk, risbe 1:100, prerez, mere in ekosistemske storitve. Brez strežniške logike in brez gradnje: datoteke se strežejo kot so.

## Zagon

Repozitorij vsebuje kodo in podatke vrst (`vrste/`, `podatki/`). Za delovanje potrebuje podatke dreves v mapi `drevesa/<id>/drevo.json` (z oblaki in risbami), ki niso del repozitorija. Lokalno: `python3 -m http.server` v korenski mapi.

Vključeno je eno **sintetično vzorčno drevo** (`drevesa/vzorec/`), da se demo zažene takoj. To ni meritev: oblak točk, mere, risbe in ocene ustvari skripta `vzorec/ustvari_vzorec.py` (Python 3 in Node.js), ki jih lahko kadarkoli ponoviš. Svoja drevesa dodaš v seznam `trees` v `podatki/katalog.json` z enako zgradbo zapisa, podatke vsakega pa v `drevesa/<id>/drevo.json`.

## Licenca

Koda MIT, besedila CC BY 4.0. Podrobnosti in viri v `LICENSE-vsebina.md`.
