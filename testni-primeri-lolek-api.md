# Funkcionalni testi za LoLek API

## Integracijska izvedba šestih primerov

Vsak primer TC-001–TC-006 je v svoji datoteki v mapi `test/`. Vsaka datoteka zažene svoj strežnik Express in uporablja začasno bazo MongoDB z enoličnim imenom. Po izvedbi zapre strežnik in izbriše bazo. Za teh šest primerov ne potrebujemo storitev Riot ali Whisper.

Za lokalni zagon uporabi Node.js 22 in v prvem terminalu zaženi MongoDB. V drugem terminalu namesti odvisnosti in zaženi teste. Po preizkusu ustavi MongoDB s Ctrl+C v prvem terminalu.

```sh
docker run --rm -p 127.0.0.1:27018:27017 mongo:8
```

```sh
npm ci
npm test
```

[GitHub Actions](.github/workflows/test.yml) zažene celoten nabor ob vsakem potisku in odprtju ali posodobitvi zahtevka za združitev. Artefakt `lolek-api-test-results-<poskus>` vsebuje izpis `test.log` z rezultati po ID-jih in `run.txt` z revizijo kode, ID-jem ter poskusom zagona, različico Node.js, začetkom in koncem v UTC ter izhodno kodo.

## Ekvivalenčni razredi in analiza mejnih vrednosti

Pri TC-001, TC-004 in TC-006 sta uporabljeni obe tehniki. [Analiza vhodnih podatkov](crna-skatla-vhodni-podatki.md) za vsak primer navaja pravila, razrede, mejne vrednosti in pričakovane rezultate. TC-006 uporablja številski vnos `durationSeconds`.

Lokalni `npm test` je uspešno izvedel vseh 6 testnih primerov in 16 podprimerov.

## Testni načrt in postopek

- **Obseg:** šest funkcionalnih primerov TC-001–TC-006 za HTTP API. TC-003 vsebuje tri podprimere za filter `version`. Klici storitev Riot in Whisper so zunaj tega nabora.
- **Merilo uspeha:** vseh šest primerov in vsi podprimeri morajo prestati preverjanje. Za model TM-01 je cilj pokritost treh od treh identificiranih razredov vhodov.
- **TP-01 · Integracijski regresijski preizkus:** pripravi Node.js 22 in MongoDB 8 ter zaženi `npm test`. Skripta ustvari testno bazo z enoličnim imenom, zažene Express in izvede neodvisne primere TC-001–TC-006. Podatke pripravi v pripadajočih primerih. Po izvedbi zapre strežnik in izbriše testno bazo.
- **Obravnava odstopanj:** če CI odpove, uporabi artefakt in izpis koraka, da določiš neuspešen ali blokiran primer. Pri prijavi incidenta zabeleži ID primera, povezavo do zagona, revizijo, okolje, vhod, pričakovani in dejanski rezultat, oceno vpliva ter status. Po odpravi zabeleži rezultat ponovitve in povezavo do novega zagona.
- **Podlaga za pregled:** ISO/IEC/IEEE 29119-2:2021, §§7.2 in 8.2–8.5, ISO/IEC/IEEE 29119-3:2021, §§8.2–8.4 in 8.9–8.11 ter ISO/IEC/IEEE 29119-4:2021, §§5.2.1 in 6.2.1. Opis zajema uporabljene elemente za ta nabor. Formalni obseg prilagojene skladnosti ni določen.

## Opis projekta in izbrani vir zahtev

LoLek API je zaledje za aplikacijo LoLek. Za ročno ponovitev prikazane poti dodaj osnovnemu naslovu zagnanega API-ja. Za telesa JSON nastavi glavo `Content-Type: application/json`. Vire zahtev predstavljajo poti in njihova implementacija.

| ID funkcionalnosti | Naziv funkcionalnosti | Kratek opis | Vir zahteve |
| --- | --- | --- | --- |
| F-01 | Uspešna prijava | Izdaja prijavnih piškotkov za veljavne poverilnice | [authController.ts](src/controllers/authController.ts) |
| F-02 | Dostop do profila brez prijave | Zavrnitev dostopa brez prijavnega piškotka | [authMiddleware.ts](src/middleware/authMiddleware.ts) |
| F-03 | Filtriranje predmetov po različici igre | Vrnitev predmetov samo za zahtevano različico | [itemsController.ts](src/controllers/itemsController.ts) |
| F-04 | Priporočila Mayhem za dva prvaka | Združitev ponovljenih parametrov in iskanje ne glede na velikost črk | [itemsController.ts](src/controllers/itemsController.ts) |
| F-05 | Prepis govora brez zvočne datoteke | Zavrnitev zahteve za prepis brez datoteke | [voiceController.ts](src/controllers/voiceController.ts) |
| F-06 | Ročno dodajanje tekme | Validacija in shranjevanje trajanja | [playedMatchController.ts](src/controllers/playedMatchController.ts) |

## Testni model TM-01 – Filter predmetov po različici

Vir modela F-03 je [`getItems`](src/controllers/itemsController.ts). Neprazen parameter `version` sproži iskanje po natančni vrednosti. Če parameter manjka ali je prazen, se filter ne uporabi. Baza pri preizkusu vsebuje predmeta 101 in 102 za `16.10.1` ter predmet 103 za `16.11.1`.

| Razred | Pravilo | Predstavnik | Pričakovani rezultat | TCI | Podprimer |
| --- | --- | --- | --- | --- | --- |
| Različica obstaja | Neprazen `version` se ujema z zapisi v bazi | `GET /items?version=16.10.1` | HTTP 200, predmeta 101 in 102 z različico `16.10.1` | TCI-03a | TC-003a |
| Različica ne obstaja | Neprazen `version` se ne ujema z nobenim zapisom | `GET /items?version=99.99.99` | HTTP 200, `items: []` | TCI-03b | TC-003b |
| Brez filtra | Parameter je izpuščen ali prazen | `GET /items` | HTTP 200, predmeti 101, 102 in 103 z različicami iz pripravljene baze | TCI-03c | TC-003c |

Pokritost razredov je število razredov, ki jih pokrijejo izvedeni podprimeri, deljeno s tremi identificiranimi razredi. V tretjem razredu je izpuščeni parameter izbrani predstavnik.

## Elementi testne pokritosti

| ID TCI | ID funkcionalnosti | Opis elementa testne pokritosti | Tehnika načrtovanja | Prioriteta |
| --- | --- | --- | --- | --- |
| TCI-01 | F-01 | Uspešna prijava ter zavrnitev praznega in napačnega gesla | Ekvivalenčni razredi in mejne vrednosti | Visoka |
| TCI-02 | F-02 | Zavrnitev dostopa brez prijavnega piškotka | Negativni scenarij | Visoka |
| TCI-03a | F-03 | TM-01, različica obstaja | Ekvivalenčno razvrščanje | Srednja |
| TCI-03b | F-03 | TM-01, različica ne obstaja | Ekvivalenčno razvrščanje | Srednja |
| TCI-03c | F-03 | TM-01, zahteva brez filtra | Ekvivalenčno razvrščanje | Srednja |
| TCI-04 | F-04 | Zahteve z 0, 1 in 2 imenoma ter odzivi za znana, neznana in mešana imena | Ekvivalenčni razredi in mejne vrednosti | Srednja |
| TCI-05 | F-05 | Zavrnitev zahteve za prepis brez datoteke | Negativni scenarij | Srednja |
| TCI-06 | F-06 | Negativno, ničelno, pozitivno in neštevilsko trajanje | Ekvivalenčni razredi in mejne vrednosti | Srednja |

## Specifikacija šestih testnih primerov

### TC-001 – Uspešna prijava

| Atribut | Vsebina |
| --- | --- |
| Unique Identifier | TC-001 · [tc-001-login.test.cjs](test/tc-001-login.test.cjs) |
| Objective | Preveriti prijavo z veljavnimi in napačnimi poverilnicami ter praznim geslom. |
| Priority | Visoka |
| Traceability | F-01 → TCI-01 → TC-001 |
| Preconditions | V testni bazi obstaja uporabnik z navedenimi poverilnicami. |
| Test Data | `{"email":"tester@example.com","password":"a"}` |
| Inputs in Expected Results | 1) Pošlji `POST /authentication/log-in` z navedenim telesom JSON → HTTP 200 in objekt `user` za testnega uporabnika. 2) Preveri glavi `Set-Cookie` → vsebujeta `lolek-token` in `lolek-refresh-token`, oba z atributom `HttpOnly`. Za prazno in napačno geslo izvedi tudi TC-001a–TC-001c. |
| Postconditions | Zavrzi odjemalčeve piškotke in uporabi sveže pripravljene testne podatke ob naslednjem zagonu, saj prijava shrani žeton za osvežitev. |
| Actual Result / Status | HTTP 200, pričakovani uporabnik in dva piškotka HttpOnly / Uspešno pri lokalnem zagonu. |

> ISO/IEC/IEEE 29119-1:2022 opisuje splošne koncepte testiranja. Predloga je prilagojena projektu.

- **ID:** TC-001 · **Ime/cilj:** Izdaja prijavnih piškotkov za veljavne poverilnice.
- **Funkcionalnost:** Uspešna prijava. **Prioriteta:** visoka.
- **Vrsta/tehnika:** pozitivni scenarij.
- **Predpogoji/okolje:** V testni bazi obstaja uporabnik z navedenimi poverilnicami.
- **Testni podatki:** {"email":"tester@example.com","password":"testno-geslo"}

**Koraki**

1. Pošlji POST /authentication/log-in z navedenim telesom JSON → HTTP 200 in objekt user za testnega uporabnika.
2. Preveri glavi Set-Cookie → vsebujeta lolek-token in lolek-refresh-token, oba z atributom HttpOnly.

- **Končni rezultat:** Vsebujeta lolek-token in lolek-refresh-token, oba z atributom HttpOnly.
- **Sledljivost:** F-01 → TCI-01 → TC-001; authController.ts in authService.ts.
- **Predpostavka/omejitev:** Testni račun mora obstajati v testni bazi.
- **Postpogoji/čiščenje:** Zavrzi odjemalčeve piškotke in uporabi sveže pripravljene testne podatke ob naslednjem zagonu, saj prijava shrani žeton za osvežitev.

### TC-002 – Dostop do profila brez prijave

| Atribut | Vsebina |
| --- | --- |
| Unique Identifier | TC-002 · [tc-002-profile-without-cookie.test.cjs](test/tc-002-profile-without-cookie.test.cjs) |
| Objective | Zavrnitev dostopa brez prijavnega piškotka. |
| Priority | Visoka |
| Traceability | F-02 → TCI-02 → TC-002 |
| Preconditions | Uporabi svež HTTP odjemalec brez piškotkov. |
| Test Data | Zahteva brez glave `Cookie`. |
| Inputs in Expected Results | 1) Pošlji `GET /user/profile` → HTTP 401 in telo `{"error":"No token provided."}`. |
| Postconditions | Trajnih sprememb ni. |
| Actual Result / Status | HTTP 401 in pričakovano sporočilo / Uspešno pri lokalnem zagonu. |

> ISO/IEC/IEEE 29119-1:2022 opisuje splošne koncepte testiranja. Predloga je prilagojena projektu.

- **ID:** TC-002 · **Ime/cilj:** Zavrnitev dostopa brez prijavnega piškotka.
- **Funkcionalnost:** Dostop do profila brez prijave. **Prioriteta:** visoka.
- **Vrsta/tehnika:** negativni scenarij.
- **Predpogoji/okolje:** Uporabi svež HTTP odjemalec brez piškotkov.
- **Testni podatki:** Zahteva brez glave Cookie.

**Koraki**

1. Pošlji GET /user/profile → HTTP 401 in telo {"error":"No token provided."}.

- **Končni rezultat:** HTTP 401 in telo {"error":"No token provided."}.
- **Sledljivost:** F-02 → TCI-02 → TC-002; authMiddleware.ts in routes/index.ts.
- **Predpostavka/omejitev:** Primer preverja zahtevo brez piškotka. Pretečeni žetoni so zunaj obsega primera.
- **Postpogoji/čiščenje:** Trajnih sprememb ni.

### TC-003 – Filtriranje predmetov po različici igre

| Atribut | Vsebina |
| --- | --- |
| Unique Identifier | TC-003 · [tc-003-items-version.test.cjs](test/tc-003-items-version.test.cjs) |
| Objective | Preveriti izbiro predmetov za obstoječo ali neznano različico in za zahtevo brez filtra. |
| Priority | Srednja |
| Traceability | F-03 → TM-01 → TCI-03a–TCI-03c → TC-003a–TC-003c |
| Preconditions | Testna baza vsebuje predmete za `16.10.1` in vsaj eno drugo različico. |
| Test Data | Pripravljeni predmeti in trije predstavniki vhodnih razredov iz modela TM-01. |
| Inputs in Expected Results | Za vsak podprimer iz TM-01 pošlji navedeno zahtevo. Preveri HTTP 200 in natančen seznam parov `itemId` in `version`, neodvisno od vrstnega reda. |
| Postconditions | Trajnih sprememb ni. |
| Actual Result / Status | Trije predstavniki izvedeni / Uspešno pri lokalnem zagonu. |

> ISO/IEC/IEEE 29119-1:2022 opisuje splošne koncepte testiranja. Predloga je prilagojena projektu.

- **ID:** TC-003 · **Ime/cilj:** Preverjanje vseh treh razredov filtra različice.
- **Funkcionalnost:** Filtriranje predmetov po različici igre. **Prioriteta:** srednja.
- **Vrsta/tehnika:** ekvivalenčno razvrščanje po modelu TM-01.
- **Predpogoji/okolje:** Testna baza vsebuje predmete za 16.10.1 in vsaj eno drugo različico.
- **Testni podatki:** predmeti in predstavniki so navedeni v modelu TM-01.

**Koraki**

1. Pošlji `GET /items?version=16.10.1` → HTTP 200 s predmetoma 101 in 102.
2. Pošlji `GET /items?version=99.99.99` → HTTP 200 s praznim poljem `items`.
3. Pošlji `GET /items` → HTTP 200 s predmeti 101, 102 in 103.

- **Končni rezultat:** Vsaka zahteva vrne natančen seznam predmetov in različic iz TM-01.
- **Sledljivost:** F-03 → TM-01 → TCI-03a–TCI-03c → TC-003a–TC-003c; itemsController.ts (getItems).
- **Predpostavka/omejitev:** Za primerjavo uporabi pričakovane ID-je iz vnaprej pripravljenih podatkov.
- **Postpogoji/čiščenje:** Trajnih sprememb ni.

### TC-004 – Priporočila Mayhem za dva prvaka

| Atribut | Vsebina |
| --- | --- |
| Unique Identifier | TC-004 · [tc-004-mayhem-recommendations.test.cjs](test/tc-004-mayhem-recommendations.test.cjs) |
| Objective | Združitev ponovljenih parametrov in iskanje ne glede na velikost črk. |
| Priority | Srednja |
| Traceability | F-04 → TCI-04 → TC-004 in TC-004a–TC-004d |
| Preconditions | Testna baza vsebuje po en zapis s priporočili za Ahri in Jinx. |
| Test Data | `champion=ahri&champion=Jinx`. |
| Inputs in Expected Results | 1) Pošlji `GET /mayhem-suggested-items?champion=ahri&champion=Jinx` → HTTP 200. 2) Preveri odgovor → `requestedChampions` je `["ahri","Jinx"]`, `foundCount` je `2`, `notFoundChampions` je `[]`. 3) Preveri `results` → po en rezultat za Ahri in Jinx, vsak s poljema `coreItems` in `suggestedItems`. |
| Postconditions | Trajnih sprememb ni. |
| Actual Result / Status | HTTP 200, priporočila za Ahri in Jinx / Uspešno pri lokalnem zagonu. |

> ISO/IEC/IEEE 29119-1:2022 opisuje splošne koncepte testiranja. Predloga je prilagojena projektu.

- **ID:** TC-004 · **Ime/cilj:** Združitev ponovljenih parametrov in iskanje ne glede na velikost črk.
- **Funkcionalnost:** Priporočila Mayhem za dva prvaka. **Prioriteta:** srednja.
- **Vrsta/tehnika:** pozitivni scenarij.
- **Predpogoji/okolje:** Testna baza vsebuje po en zapis s priporočili za Ahri in Jinx.
- **Testni podatki:** champion=ahri&champion=Jinx.

**Koraki**

1. Pošlji GET /mayhem-suggested-items?champion=ahri&champion=Jinx → HTTP 200.
2. Preveri odgovor → requestedChampions je ["ahri","Jinx"], foundCount je 2, notFoundChampions je [].
3. Preveri results → po en rezultat za Ahri in Jinx, vsak s poljema coreItems in suggestedItems.

- **Končni rezultat:** Po en rezultat za Ahri in Jinx, vsak s poljema coreItems in suggestedItems.
- **Sledljivost:** F-04 → TCI-04 → TC-004; itemsController.ts (getMayhemSuggestedItems).
- **Predpostavka/omejitev:** Vrstni red zapisov v results je odvisen od baze. Primerjaj jih po imenu prvaka.
- **Postpogoji/čiščenje:** Trajnih sprememb ni.

### TC-005 – Prepis govora brez zvočne datoteke

| Atribut | Vsebina |
| --- | --- |
| Unique Identifier | TC-005 · [tc-005-voice-without-audio.test.cjs](test/tc-005-voice-without-audio.test.cjs) |
| Objective | Zavrnitev zahteve za prepis brez datoteke. |
| Priority | Srednja |
| Traceability | F-05 → TCI-05 → TC-005 |
| Preconditions | LoLek API je zagnan. |
| Test Data | Telo `{}` z glavo `Content-Type: application/json`. |
| Inputs in Expected Results | 1) Pošlji `POST /voice/transcribe` z navedenim telesom → HTTP 400 in telo `{"error":"No audio file was uploaded"}`. |
| Postconditions | Trajnih sprememb ni. |
| Actual Result / Status | HTTP 400 in pričakovano sporočilo / Uspešno pri lokalnem zagonu. |

> ISO/IEC/IEEE 29119-1:2022 opisuje splošne koncepte testiranja. Predloga je prilagojena projektu.

- **ID:** TC-005 · **Ime/cilj:** Zavrnitev zahteve za prepis brez datoteke.
- **Funkcionalnost:** Prepis govora brez zvočne datoteke. **Prioriteta:** srednja.
- **Vrsta/tehnika:** negativni scenarij.
- **Predpogoji/okolje:** LoLek API je zagnan.
- **Testni podatki:** Telo {} z glavo Content-Type: application/json.

**Koraki**

1. Pošlji POST /voice/transcribe z navedenim telesom → HTTP 400 in telo {"error":"No audio file was uploaded"}.

- **Končni rezultat:** HTTP 400 in telo {"error":"No audio file was uploaded"}.
- **Sledljivost:** F-05 → TCI-05 → TC-005; voiceController.ts (transcribeVoice).
- **Predpostavka/omejitev:** Ta primer preverja validacijo zahteve pred klicem storitve Whisper.
- **Postpogoji/čiščenje:** Trajnih sprememb ni.

**Odvisnosti:** Vsak primer uporabi svoje predpogoje in se lahko izvede samostojno.

### TC-006 – Trajanje ročno dodane tekme

| Atribut | Vsebina |
| --- | --- |
| Unique Identifier | TC-006 · [tc-006-custom-match-duration.test.cjs](test/tc-006-custom-match-duration.test.cjs) |
| Objective | Preveriti spodnjo mejo trajanja in pretvorbo trajanja v cele sekunde. |
| Priority | Srednja |
| Traceability | F-06 → TCI-06 → TC-006a–TC-006f |
| Preconditions | Prijavljen testni uporabnik in veljavni preostali podatki tekme. |
| Test Data | Vrednosti `-1`, `0`, `1`, `1.5`, `"abc"` in izpuščeno polje. |
| Inputs in Expected Results | Pošlji `POST /played-matches/custom` za vsak podprimer. Primerjaj HTTP status in shranjeno trajanje ali sporočilo o napaki po [analizi vhodov](crna-skatla-vhodni-podatki.md#tc-006--številski-vnos-trajanja-ročno-dodane-tekme). |
| Postconditions | Strežnik in začasna baza se po izvedbi odstranita iz testnega okolja. |
| Actual Result / Status | Vseh šest podprimerov je prestalo lokalni zagon. |

## Matrika sledljivosti

| ID funkcionalnosti | Naziv funkcionalnosti | ID TCI | Opis TCI | ID testnega primera |
| --- | --- | --- | --- | --- |
| F-01 | Uspešna prijava | TCI-01 | Izdaja prijavnih piškotkov za veljavne poverilnice | TC-001 |
| F-02 | Dostop do profila brez prijave | TCI-02 | Zavrnitev dostopa brez prijavnega piškotka | TC-002 |
| F-03 | Filtriranje predmetov po različici igre | TCI-03a | Obstoječa različica | TC-003a |
| F-03 | Filtriranje predmetov po različici igre | TCI-03b | Neznana različica | TC-003b |
| F-03 | Filtriranje predmetov po različici igre | TCI-03c | Zahteva brez filtra | TC-003c |
| F-04 | Priporočila Mayhem za dva prvaka | TCI-04 | Združitev ponovljenih parametrov in iskanje ne glede na velikost črk | TC-004 |
| F-05 | Prepis govora brez zvočne datoteke | TCI-05 | Zavrnitev zahteve za prepis brez datoteke | TC-005 |
| F-06 | Ročno dodajanje tekme | TCI-06 | Trajanje na meji in predstavniki ekvivalenčnih razredov | TC-006a–TC-006f |
