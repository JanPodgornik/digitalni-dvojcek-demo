# Digitalni dvojček parka: spletni demo

Statičen spletni pregledovalnik digitalnega dvojčka dreves v parku: 3D oblak točk, risbe 1:100, prerez, mere in ekosistemske storitve. Brez strežniške logike in brez gradnje: datoteke se strežejo kot so.

## Zagon

Repozitorij vsebuje kodo in podatke vrst (`vrste/`, `podatki/`). Za delovanje potrebuje podatke dreves v mapi `drevesa/<id>/drevo.json` (z oblaki in risbami), ki niso del repozitorija. Lokalno: `python3 -m http.server` v korenski mapi.

Katalog `podatki/katalog.json` je prazen vzorec: v seznam `trees` dodaj svoja drevesa z enako zgradbo zapisa (`id`, `name`, `taxon`, `summary`), podatke vsakega pa v `drevesa/<id>/drevo.json`; brez vsaj enega drevesa glavna stran javi napako pri nalaganju, orodje `izmeri/` pa deluje.

## Licenca

Koda MIT, besedila CC BY 4.0. Podrobnosti in viri v `LICENSE-vsebina.md`.
