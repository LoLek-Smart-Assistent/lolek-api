# Testni plan za LoLek API

**Oznaka** TP-LOLEK-API-01 · **Različica** 1.0 · **Datum** 11. 12. 2026

Plan uporablja izbrane elemente ISO/IEC/IEEE 29119-3:2021, §7.2. Povezuje specifikacijo funkcionalnih primerov, analizo vhodov, avtomatizirane integracijske teste in GitHub Actions.

## 1. Kontekst testiranja

*Podlaga standarda: §7.2.2.*

Predmet je HTTP API LoLek, ki ga sestavljajo aplikacija Express, krmilniki in shramba MongoDB. Avtomatizirani testi pošiljajo zahteve po HTTP, pripravljajo sintetične podatke v izoliranih bazah in preverjajo statuse, telesa odgovorov ter prijavne piškotke. Redni regresijski zagon je predviden v GitHub Actions. Lokalni zagon omogoča ponovitev na isti kodi.

### 1.1 Povezava s prejšnjimi nalogami

Oznake funkcionalnosti, elementi testne pokritosti (TCI), vhodi in pričakovani rezultati so povzeti iz [specifikacije primerov](testni-primeri-lolek-api.md) in [analize vhodov](crna-skatla-vhodni-podatki.md).

| Funkcionalnost | Element pokritosti | Test in merljiv rezultat |
|---|---|---|
| F-01 – Prijava | TCI-01; E1–E3 in M1–M3 v analizi | [TC-001](test/tc-001-login.test.cjs) preveri HTTP 200 in dva piškotka `HttpOnly`, HTTP 400 za prazno ter HTTP 401 za napačno geslo. |
| F-02 – Zaščiten profil | TCI-02 | [TC-002](test/tc-002-profile-without-cookie.test.cjs) preveri HTTP 401 in `No token provided.` pri zahtevi brez piškotka. |
| F-03 – Različica predmetov | TCI-03a–TCI-03c | [TC-003](test/tc-003-items-version.test.cjs) preveri natančne pare ID-jev in različic za znano različico, prazno polje za neznano različico ter vse pripravljene predmete brez parametra. |
| F-04 – Priporočila Mayhem | TCI-04; E1–E4 in M1–M3 v analizi | [TC-004](test/tc-004-mayhem-recommendations.test.cjs) preveri HTTP 400 brez imen ter rezultate in `notFoundChampions` za znana, neznana in mešana imena. |
| F-05 – Prepis govora | TCI-05 | [TC-005](test/tc-005-voice-without-audio.test.cjs) preveri HTTP 400 in `No audio file was uploaded` pri zahtevi brez datoteke. |
| F-06 – Ročno dodajanje tekme | TCI-06; E1–E4 in M1–M3 v analizi | [TC-006](test/tc-006-custom-match-duration.test.cjs) preveri HTTP 201 in vrnjeno trajanje pri 0, 1 in 1.5 sekunde ter HTTP 400 pri negativnem, neštevilsko podanem ali izpuščenem trajanju. |

### 1.2 Dokazila in meje obsega

Lokalni `npm test` je 11. 12. 2026 v trenutni delovni kopiji na Windows z Node.js 22.23.2 in MongoDB 8 uspešno izvedel vseh 6 primerov in 16 podprimerov. Izhodna koda je bila 0. [Specifikacija primerov](testni-primeri-lolek-api.md) vsebuje rezultate po primerih. Za oceno izbrane revizije se uporabi njen CI zagon in njegov artefakt ali označen lokalni zapis. Lokalne spremembe se navedejo ob reviziji, kadar niso vključene v commit.

Produkcijska namestitev, odjemalec LoLek, Riot API, uspešen prepis z Whisperjem in WebSocket za povzetek igre so zunaj osnovnega CI obsega. TC-005 preverja samo zavrnitev zahteve pred klicem storitve. TC-006 preverja rezultat zapisovanja v odgovoru in ne ponovnega branja po ponovnem zagonu API-ja. Zmogljivost in obremenitev sta zunaj tega plana.

## 2. Deležniki

*Podlaga standarda: §7.2.4.*

| Vloga | Odgovornost |
|---|---|
| Nosilec zahtev oziroma avtor naloge | Potrdi pričakovane rezultate, obseg in kriterij zaključka. |
| Izvajalec testiranja | Izvede ali pregleda zagon za izbrano revizijo. Zabeleži okolje, rezultate po ID-jih, pokritost in odstopanja. |
| Razvijalec API-ja | Odpravi napake API-ja ali testne podpore ter pripravi revizijo za ponovitev. |
| Skrbnik repozitorija | Preveri delovanje opravila `test`, dostop do artefaktov in morebitno pravilo za obvezno preverjanje pred združitvijo. |

Vloge se dodelijo ob načrtovanju izvedbe. Če ista oseba vzdržuje API in teste, se neodvisnost pregleda zabeleži v poročilu.

## 3. Strategija testiranja

*Podlaga standarda: §§7.2.7.2–7.2.7.14.*

### 3.1 Ravni, orodja in avtomatizacija

| Aktivnost | Izvedba | Namen |
|---|---|---|
| Gradnja | `npm run build` prek `npm test` | Preveri, da se TypeScript prevede in so izhodne datoteke na voljo testom. |
| Funkcionalno integracijsko testiranje | Node.js 22, `node:test`, `node:assert/strict`, `fetch`, Express in MongoDB 8 | Izvede šest primerov v ločenih datotekah. [Skupna priprava](test/api-test-setup.cjs) za vsako datoteko zažene Express na prostih lokalnih vratih in ustvari bazo z enoličnim imenom. |
| Regresija | [GitHub Actions](.github/workflows/test.yml) ob dogodkih `push` in `pull_request` | Ponovi vseh šest primerov in 16 podprimerov za revizijo iz zagona. |
| Dopolnilni pregled namestitve | Ročne zahteve proti namenski testni namestitvi | Pred izdajo preveri delovanje prek nameščenega strežnika, testnega profila in njegove baze. Postopki so v §3.6. |

### 3.2 Tehnike načrtovanja

| Tehnika | Uporaba |
|---|---|
| Ekvivalenčni razredi | TC-001 loči prazno, pravilno in napačno geslo. TC-003 loči obstoječo različico, neznano različico in zahtevo brez filtra. TC-004 loči prazno izbiro ter znana, neznana in mešana imena. TC-006 loči negativne, nenegativne cele, nenegativne necele in nepretvorljive vrednosti. |
| Trivrednostna analiza mej | TC-001 preveri 0, 1 in 2 znaka, TC-004 preveri 0, 1 in 2 imeni, TC-006 pa −1, 0 in 1 sekundo. Mejna analiza trajanja uporablja korak ene sekunde, decimalni primer pa posebej preverja zaokroževanje navzdol. |
| Funkcionalni scenariji | TC-002 preveri zahtevo brez prijavnega piškotka, TC-005 pa zahtevo za prepis brez datoteke. |

Natančen seznam predstavnikov, mej, pričakovanih rezultatov in pripadajočih TCI je v [analizi vhodov](crna-skatla-vhodni-podatki.md). Model TM-01 za filter predmetov je v [specifikaciji testov](testni-primeri-lolek-api.md).

### 3.3 Ugotovitve in ponovna preverjanja

| Ugotovitev | Popravek ali odziv | Ponovno preverjanje |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:27018` med pripravo testov | Zažene se izolirana MongoDB na vratih 27018. Izpad baze blokira izvedbo pred HTTP preverjanjem. | Ko je baza dosegljiva, se ponovi celoten `npm test`. |
| Prvotni TC-003 je zajel le znano različico | Razširitev na neznano različico in zahtevo brez filtra. | TC-003a, TC-003b in TC-003c morajo vrniti vsak svoj natančen pričakovani seznam. |
| Prijava je povezovala mejne dolžine s spremembo pravilnosti gesla, Mayhem pa je izpustil mešani razred | TC-001 na sosednjih nepraznih dolžinah uporabi napačno geslo. TC-004d pošlje znano in neznano ime skupaj. Analiza poveže vsak TCI s pripadajočim testom. | Ponovi TC-001 in TC-004 ter preveri rezultat po pod-ID-jih in prikaz pokritosti. |

### 3.4 Cevovod, okolje in ukazi

Merodajna konfiguracija je [`test.yml`](.github/workflows/test.yml), opravilo `test` v workflowu **LoLek API tests**. Na `ubuntu-latest` zažene MongoDB 8 in preveri njeno pripravljenost z `mongosh`. Nato namesti Node.js 22, izvede `npm ci` in `npm test`. Testni korak ohrani izhodno kodo ukaza in poskusi naložiti nastala dokazila tudi ob neuspehu.

Artefakt `lolek-api-test-results-<poskus>` vsebuje `test.log` z izpisom testov in `run.txt` z revizijo, ID-jem ter poskusom zagona, različico Node.js, začetkom in koncem v UTC ter izhodno kodo. Če priprava odpove pred testnim korakom, uporabi dnevnik opravila in označi neizvedene primere.

Za lokalni zagon uporabi Node.js 22. Če testna MongoDB še ne teče, jo zaženi v prvem terminalu.

```powershell
docker run --rm --name lolek-api-test-mongo -p 127.0.0.1:27018:27017 mongo:8
```

V drugem terminalu iz korena projekta zaženi:

```powershell
npm ci
npm test
```

Po zagonu se začasne testne baze izbrišejo. Vsebnik lahko uporabiš za ponovitve in ga po končanem delu ustaviš. Uspeh na GitHub Actions se potrdi s povezavo na konkreten zagon.

### 3.5 Upravljanje izvedbe, metrike in poročanje

| Postavka | Izvedba za LoLek API |
|---|---|
| Vstop | Izbrana revizija je znana, Node.js 22 in odvisnosti so pripravljeni, testna MongoDB je dosegljiva in prevajanje uspe. |
| Prekinitev | Ob napaki priprave označi prizadete primere kot blokirane ali neizvedene. Ob neuspešni aserciji zabeleži TC-ID, vhod, pričakovani in dejanski rezultat, okolje ter povezavo do dnevnika. |
| Nadaljevanje in ponovna izvedba | Po odpravi vzroka ponovi prizadeti primer za diagnostiko in celoten nabor za regresijo. Rezultat poveži z revizijo in novim zagonom. |
| Izstop | Zabeleži rezultate, pokritost in odprta odstopanja. Za sprejem uporabi pogoje v §4. |

Za izbrano revizijo poročaj uspešne, neuspešne, blokirane in neizvedene primere. Osnovni imenovalec je 6 primerov. Dodatno poročaj 16 podprimerov po njihovih ID-jih. Števec Node.js zajema oboje in za celoten zagon prikaže 22. Delež izvedenosti je število primerov z izidom uspešno ali neuspešno, deljeno s 6. Delež uspešnosti je število uspešnih, deljeno s številom primerov z izidom uspešno ali neuspešno. Če ni izveden noben primer, delež uspešnosti ostane nedoločen.

Ob zaključku izvajalec preda revizijo, okolje, izpis po TC-ID, poročilo o pokritosti in odprta odstopanja. Za CI priloži povezavo na zagon in artefakt. Za ročni pregled navede dejanske rezultate po RP-ID.

### 3.6 Kratek dopolnilni pregled testne namestitve

Spodnji postopki so načrtovani za namensko okolje s sintetičnimi podatki in izbrano revizijo. Preskus poteka prek osnovnega URL-ja testne namestitve.

| ID | Postopek | Pričakovani rezultat |
|---|---|---|
| RP-01 – Zagon namestitve | Odpri `GET /api-docs/` na osnovnem URL-ju namestitve. | HTTP 200 in prikaže se dokumentacija API-ja. |
| RP-02 – Prijava in dostop | Prijavi testnega uporabnika prek `POST /authentication/log-in`, nato z istim odjemalcem in prijavnim piškotkom pokliči `GET /user/profile`. | Obe zahtevi vrneta HTTP 200. Profil pripada prijavljenemu testnemu uporabniku. |
| RP-03 – Ponovno branje tekme | Z računom iz RP-02 dodaj testno tekmo prek `POST /played-matches/custom`. Uporabi [podatke TC-006](crna-skatla-vhodni-podatki.md) z enoličnim `matchId` in trajanjem 60 sekund. Nato pošlji `GET /played-matches`. | Dodajanje vrne HTTP 201. Branje vrne HTTP 200 in vsebuje zapis z istim `matchId` ter trajanjem 60 sekund. |

Pri vsakem zabeleži revizijo, okolje, status in dejanski rezultat. V predano dokazilo ne vključi vrednosti prijavnih piškotkov. Zapise po izvedbi odstrani s ponastavitvijo namenske testne baze.

### 3.7 Pokritost funkcionalnega testiranja

*Podlaga standarda: §§7.2.7.7 in 7.2.7.9.*

Dogovorjeni avtomatizirani obseg zajema šest funkcionalnosti F-01–F-06 iz §1.1. Predizdajni obseg vključuje tudi RP-01–RP-03. Cilj 100 % je projektni kriterij za ta določeni obseg.

| Mera | Izračun oziroma cilj |
|---|---|
| Načrtovana funkcionalna pokritost | Elementi z določenim testom in pričakovanim rezultatom / vsi elementi v obsegu. CI 6/6, predizdajni pregled skupaj 9/9. |
| Izvedena funkcionalna pokritost | Elementi, pri katerih so izvedena vsa zahtevana preverjanja / vsi elementi v obsegu. Cilj CI 6/6, pred izdajo 9/9. |
| Uspešno preverjena funkcionalna pokritost | Elementi, pri katerih so uspešna vsa pripadajoča preverjanja / vsi elementi v obsegu. Cilj CI 6/6, pred izdajo 9/9. |
| Ekvivalenčni razredi in mejne vrednosti | V TC-001, TC-004 in TC-006 je cilj 11/11 identificiranih razredov in 9/9 izbranih mejnih vrednosti. TC-003 ločeno poroča 3/3 razrede modela TM-01. |

Pri izvedeni pokritosti se štejejo tudi izvedena preverjanja z neuspešnim izidom. Pri uspešno preverjeni pokritosti se štejejo le uspešna. Blokirani ali neizvedeni elementi ostanejo v imenovalcu. Navedeni deleži se nanašajo na matriko in dokumentirane vhode.

## 4. Kriterij zaključka testiranja

*Podlaga standarda: §§7.2.7.6–7.2.7.7.*

| Pogoj | Zahtevani rezultat in dokazilo |
|---|---|
| Uspeh avtomatiziranega cikla | Opravilo `test` uspe na izbrani reviziji. Uspešnih je 6/6 primerov in 16/16 podprimerov. |
| Pokritost | Izvedenih in uspešno preverjenih je 6/6 osnovnih funkcionalnosti. Doseženi so tudi dokumentirani cilji pokritosti ekvivalenčnih razredov in mej iz §3.7. |
| Napake in ponovitev | Prijavljene napake, ki preprečijo katero od zahtevanih preverjanj, so odpravljene in ponovno preverjene. Preostala odstopanja so zapisana skupaj z vplivom na obseg. |
| Dokazila | Na voljo so revizija, povezava do CI zagona, njegov artefakt in rezultati po ID-jih. |
| Predizdajni pregled | RP-01, RP-02 in RP-03 so izvedeni in uspešni v testni namestitvi iste revizije. Če pregled ni izvedljiv, lahko CI cikel zaključi, predizdajna ocena pa ostane odprta. |

Nosilec zahtev zaključi dogovorjeni obseg po pregledu dokazil. Rezultat predhodnega lokalnega zagona je referenca za primerjavo pri ponovitvi. Za zaključek CI je merodajen zagon izbrane revizije.
